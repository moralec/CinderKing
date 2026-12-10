# Step 950: core/battle-rules.js: fightDice(world), a fight's own dice from one draw of the world's

Change `core/battle-rules.js` only.

**Why:** the arena will roll a different number of dice depending on what the player does and when. If those came from the world's
dice (`engine.rng`), every encounter and defeat after a fight would change between runs, and the play-through tests could not
repeat. A fight gets its own dice instead, seeded by exactly one draw from the world's: the pattern of `core/wander.js`, whose
wanderers keep their own seeds so the battle rolls do not move.

**What to do:**

1.  Add, after `strike`, an exported `fightDice(world)` with a comment (step 950, design action-battle; after core/wander.js).
2.  `world` missing, or without an `int` function, throws `no world dice for the fight`.
3.  Return `makeRng(world.int(2147483647))` (`makeRng` is already imported from `./rng.js`). Call nothing else on `world`.

Test: `node plans/v2-fight-dice/tests/step-949.mjs && node plans/v2-fight-dice/tests/step-950.mjs`

Reference:

```diff
--- a/core/battle-rules.js
+++ b/core/battle-rules.js
@@ -101,6 +101,17 @@
 }
 
 /**
+ * A fight's own dice (step 950, design action-battle): seeded by exactly one draw from the world's dice, so a fight of any
+ * length moves the world's dice by one and what follows it repeats. After core/wander.js, whose wanderers keep their own seeds.
+ * @param {{int: (n: number) => number}} world
+ * @returns {{next:()=>number, int:(n:number)=>number, roll:(dice:string)=>number, chance:(p:number)=>boolean, seed:()=>number}}
+ */
+export function fightDice(world) {
+  if (!world || typeof world.int !== 'function') throw new Error('no world dice for the fight');
+  return makeRng(world.int(2147483647));
+}
+
+/**
  * Start a new fight.
  * @param {{hp: number, maxHp: number, ac: number, attack: number, damage: string}} heroNow
  * @param {{hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>}} foe
```
