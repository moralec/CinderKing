# Step 949: core/battle-rules.js: strike(attacker, defender, dice), one attack as data; act() goes through it

Change `core/battle-rules.js` only.

**Why:** the arena (design action-battle, approved cards C1 and on) settles each attack on its own, when it reaches, not two at
a time in a round. Today the d20 against AC is written out twice inside `doAttack` (Rowan's swing, then the foe's) and once more in
`foeAnswer`. One pure function takes its place, used by the menu battle now and by the arena later. **Nothing the player sees
changes:** the same dice are drawn in the same order, so every fight comes out exactly as before.

**What to do:**

1.  Add, before `newFight`, an exported `strike(attacker, defender, dice)`, with a comment saying what it is (step 949, design
    action-battle: the one rule every attack goes through) and that it is pure.
    -   `attacker` is `{bonus, damage}` (a foe's `attacks[0]` already has this shape); `defender` is anything with `ac`; `dice`
        has `int` and `roll` (core/rng.js).
    -   A `bonus` that is not a finite number throws `bad attack bonus: <value as JSON>`; a `damage` that is not a string throws
        `bad attack damage: <value as JSON>`; an `ac` that is not a finite number throws `bad ac: <value as JSON>`.
    -   `d20 = dice.int(20) + 1`; `checkHit(d20, attacker.bonus, defender.ac)`; on a critical, damage is
        `Math.max(1, damageWithCrit(damage, dice))`; on a plain hit `Math.max(1, damageOnce(damage, dice))`; on a miss 0 and no
        roll.
    -   Returns `{ d20, hit, crit, dmg }`. It changes neither argument and never calls `dice.next`.
2.  In `doAttack`, Rowan's attack becomes `strike({ bonus: hero.attack, damage: hero.damage }, foe, rng)`, and the kind is
    `hero_crit`, `hero_hit` or `hero_miss` from its `crit` and `hit`; the foe's answer becomes `strike(foe.attacks[0], hero, rng)`
    with `foe_crit`, `foe_hit` or `foe_miss`. The events (`{kind, roll, dmg, hp}`), the HP sums and the ends stay as they are.
3.  The same in `foeAnswer`. Neither function calls `checkHit` itself any more.

**Not changed:** `newFight`, `doItem`, `doRun`, `spoils`, `simulate`, `checkHit`, `damageOnce`, `damageWithCrit`.

Test: `node plans/v2-fight-dice/tests/step-949.mjs` (also replays 200 seeded fights recorded before this step,
`assets/golden-act.json`, and wants them event for event).

Reference:

```diff
--- a/core/battle-rules.js
+++ b/core/battle-rules.js
@@ -78,6 +78,29 @@
 }
 
 /**
+ * One attack, d20 against AC (step 949, design action-battle): the one rule every attack goes through, the menu battle's and the
+ * arena's. Pure: it reads the attacker and the defender, and draws from the dice it is given (int(20), then the damage on a hit).
+ * @param {{bonus: number, damage: string}} attacker
+ * @param {{ac: number}} defender
+ * @param {{int: (n: number) => number, roll: (d: string) => number}} dice
+ * @returns {{d20: number, hit: boolean, crit: boolean, dmg: number}}
+ */
+export function strike(attacker, defender, dice) {
+  if (!Number.isFinite(attacker.bonus)) throw new Error('bad attack bonus: ' + JSON.stringify(attacker.bonus));
+  if (typeof attacker.damage !== 'string') throw new Error('bad attack damage: ' + JSON.stringify(attacker.damage));
+  if (!Number.isFinite(defender.ac)) throw new Error('bad ac: ' + JSON.stringify(defender.ac));
+  var d20 = dice.int(20) + 1;
+  var r = checkHit(d20, attacker.bonus, defender.ac);
+  var dmg = 0;
+  if (r.crit) {
+    dmg = Math.max(1, damageWithCrit(attacker.damage, dice));
+  } else if (r.hit) {
+    dmg = Math.max(1, damageOnce(attacker.damage, dice));
+  }
+  return { d20: d20, hit: r.hit, crit: r.crit, dmg: dmg };
+}
+
+/**
  * Start a new fight.
  * @param {{hp: number, maxHp: number, ac: number, attack: number, damage: string}} heroNow
  * @param {{hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>}} foe
@@ -164,20 +187,10 @@
   var rng = fight._rng;
 
   // Hero attacks
-  var d20h = rng.int(20) + 1;
-  var hResult = checkHit(d20h, hero.attack, foe.ac);
-
-  var hKind, hDmg;
-  if (hResult.crit) {
-    hKind = 'hero_crit';
-    hDmg = Math.max(1, damageWithCrit(hero.damage, rng));
-  } else if (hResult.hit) {
-    hKind = 'hero_hit';
-    hDmg = Math.max(1, damageOnce(hero.damage, rng));
-  } else {
-    hKind = 'hero_miss';
-    hDmg = 0;
-  }
+  var h = strike({ bonus: hero.attack, damage: hero.damage }, foe, rng);
+  var d20h = h.d20;
+  var hKind = h.crit ? 'hero_crit' : h.hit ? 'hero_hit' : 'hero_miss';
+  var hDmg = h.dmg;
 
   fight.foeHp = Math.max(0, fight.foeHp - hDmg);
   var hEvent = { kind: hKind, roll: d20h, dmg: hDmg, hp: fight.foeHp };
@@ -191,21 +204,10 @@
   }
 
   // Foe attacks back
-  var foeAtk = foe.attacks[0];
-  var d20f = rng.int(20) + 1;
-  var fResult = checkHit(d20f, foeAtk.bonus, hero.ac);
-
-  var fKind, fDmg;
-  if (fResult.crit) {
-    fKind = 'foe_crit';
-    fDmg = Math.max(1, damageWithCrit(foeAtk.damage, rng));
-  } else if (fResult.hit) {
-    fKind = 'foe_hit';
-    fDmg = Math.max(1, damageOnce(foeAtk.damage, rng));
-  } else {
-    fKind = 'foe_miss';
-    fDmg = 0;
-  }
+  var f = strike(foe.attacks[0], hero, rng);
+  var d20f = f.d20;
+  var fKind = f.crit ? 'foe_crit' : f.hit ? 'foe_hit' : 'foe_miss';
+  var fDmg = f.dmg;
 
   fight.heroHp = Math.max(0, fight.heroHp - fDmg);
   var fEvent = { kind: fKind, roll: d20f, dmg: fDmg, hp: fight.heroHp };
@@ -279,21 +281,10 @@
   var foe = fight._foe;
   var hero = fight._hero;
   var rng = fight._rng;
-  var foeAtk = foe.attacks[0];
-  var d20f = rng.int(20) + 1;
-  var fResult = checkHit(d20f, foeAtk.bonus, hero.ac);
-
-  var fKind, fDmg;
-  if (fResult.crit) {
-    fKind = 'foe_crit';
-    fDmg = Math.max(1, damageWithCrit(foeAtk.damage, rng));
-  } else if (fResult.hit) {
-    fKind = 'foe_hit';
-    fDmg = Math.max(1, damageOnce(foeAtk.damage, rng));
-  } else {
-    fKind = 'foe_miss';
-    fDmg = 0;
-  }
+  var f = strike(foe.attacks[0], hero, rng);
+  var d20f = f.d20;
+  var fKind = f.crit ? 'foe_crit' : f.hit ? 'foe_hit' : 'foe_miss';
+  var fDmg = f.dmg;
 
   fight.heroHp = Math.max(0, fight.heroHp - fDmg);
   var fEvent = { kind: fKind, roll: d20f, dmg: fDmg, hp: fight.heroHp };
```
