# Step 951: systems/battle.js: a fight rolls only its own dice

Change `systems/battle.js` only.

**Why:** step 950 made the fight's own dice; this step uses them. Today the battle screen draws from `engine.rng` five times: the
fight itself, the opening line's wording, each event's wording, a potion's heal, and the spoils. After this step it draws once.

**What to do:**

1.  Import `fightDice` with `newFight, act, spoils` from `../core/battle-rules.js`.
2.  Add `let dice = null;` beside `winNow` in `createBattle`, with a comment (the open fight's own dice, step 951).
3.  In `fight()`, just before `newFight(...)`, set `dice = fightDice(engine.rng)` with a comment saying why (design action-battle:
    however long the fight, the world's dice move by one), and pass `dice` to `newFight` in place of `engine.rng`.
4.  Every other use of `engine.rng` in the file becomes `dice`: the two `wording(...)` calls, the potion's
    `roll(content.items[id].effect.heal)`, and `spoils(foe, ...)`. After the step, `engine.rng` appears in the file exactly once.

**Not changed:** anything drawn, any key, `active()`, `view()`, `win()`, `systems/defeat.js` (which still draws from the world's
dice after a lost fight).

Test: `node plans/v2-fight-dice/tests/step-949.mjs && node plans/v2-fight-dice/tests/step-950.mjs && node plans/v2-fight-dice/tests/step-951.mjs`

Reference:

```diff
--- a/systems/battle.js
+++ b/systems/battle.js
@@ -10,7 +10,7 @@
   if (!state.seen.ids.includes(id)) state.seen.ids.push(id);
 }
 
-import { newFight, act, spoils } from '../core/battle-rules.js';
+import { newFight, act, spoils, fightDice } from '../core/battle-rules.js';
 import { derive, grantXp, outfit } from '../core/hero.js';
 import { add, remove, addGold } from '../core/bag.js';
 
@@ -75,7 +75,8 @@
   let backdropHandles = [];
   let foeSpriteHandle = null;
   let heroSpriteHandle = null;
   let winNow = null;     // the open fight's set-up win (win() below); null between fights
+  let dice = null;       // the open fight's own dice (fightDice, step 951); null between fights
 
   async function fight(foeId, opts) {
     opts = opts || {};
@@ -105,10 +106,13 @@
     const hero = engine.state.hero;
     const d = derive(hero, content.items, content.srd.rules);
     const hp = hero.hp !== null ? hero.hp : d.maxHp;
+    // The fight rolls only its own dice, seeded by one draw from the world's (design action-battle, step 951): however long the
+    // fight, the world's dice move by one, so what follows it repeats.
+    dice = fightDice(engine.rng);
     const f = newFight(
       { hp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage },
       foe,
-      engine.rng,
+      dice,
       { boss: !!opts.boss, as: opts.as }
     );
     const heroName = hero.name || content.cast.hero.name;
@@ -219,7 +223,7 @@
     }
 
     // 5. Tell the start.
-    const startLine = wording(engine.rng, battle.lines.start, 'start',
+    const startLine = wording(dice, battle.lines.start, 'start',
       { heroName, foeName: f.as, FoeName: f.as.charAt(0).toUpperCase() + f.as.slice(1) });
     toldLines.push(startLine);
     shownLines = [startLine];
@@ -243,7 +247,7 @@
           .replace('{ac}', String(isHero ? foe.ac : d.ac)));
         lastRoll = evt.roll;
       }
-      lines.push(wording(engine.rng, battle.lines[evt.kind], evt.kind, Object.assign({ max: d.maxHp }, foeNames, evt)));
+      lines.push(wording(dice, battle.lines[evt.kind], evt.kind, Object.assign({ max: d.maxHp }, foeNames, evt)));
       return lines;
     }
 
@@ -337,7 +341,7 @@
           } else if (action === 'a') {
             const id = potions[listHandle.index()];
             closeList();
-            const heal = engine.rng.roll(content.items[id].effect.heal);
+            const heal = dice.roll(content.items[id].effect.heal);
             remove(engine.state, id, 1);
             turn(act(f, { type: 'item', heal }));
           }
@@ -380,7 +384,7 @@
     function resultLines() {
       const lines = [];
       if (resultValue === 'won') {
-        const sp = spoils(foe, engine.rng);
+        const sp = spoils(foe, dice);
         const levels = grantXp(hero, sp.xp, content.srd.rules);
         addGold(engine.state, sp.gold);
         for (const id of sp.items) {
```
