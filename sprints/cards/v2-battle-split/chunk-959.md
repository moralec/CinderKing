# Step 959: systems/battle.js: the end of a fight, shared

Change `systems/battle.js` only.

**Why:** both battles end a fight the same way: Rowan's HP written back, the fight marked seen, the spoils on a win (XP, a level,
gold, things), then the HUD back, the gains shown over Rowan, and a lost fight handed to the defeat. Today all of it lives inside the
menu battle's `turn()`, `resultLines()` and `close()`. This step pulls it out into two exported functions that the menu battle calls
now and the arena (card V2AM) will call too, so it exists once. Nothing the player sees changes.

**What to do:**

1.  Above `createBattle`, add `export function settle(engine, { foe, result, hp, dice, seen })`: sets `engine.state.hero.hp = hp`,
    `markSeen(engine.state, seen)`; when `result` is not `'won'` returns `{ gains: null, levels: 0 }`; on `'won'` takes
    `spoils(foe, dice)`, `grantXp`, `addGold` and `add` for each thing (as `resultLines` does today) and returns
    `{ gains: [xp, whole gold, each thing], levels }`.
2.  Add `export function finish(engine, result, gains)`: the HUD shown when `walk` is on top of the input, `engine.gains.show(gains)`
    when there are gains, and for `'lost'` `engine.defeat.fall().then(() => result)`; otherwise `Promise.resolve(result)`.
3.  In `turn()`, when `f.over`: call `settle(engine, { foe, result: f.over, hp: f.heroHp, dice, seen: 'fight:' + (opts.id || foeId) })`,
    keep its `gains` in `spoilGains`, and pass its `levels` to `resultLines(levels)`.
4.  `resultLines(levels)` only makes the lines (won and the level-up line, fled); it no longer gives spoils.
5.  `close()` no longer calls `markSeen` and no longer shows the HUD, the gains or the defeat itself: after taking the screen down,
    popping the mode and clearing `activeFlag` and `winNow`, it returns `finish(engine, resultValue, gains).then((r) => fight._resolve(r))`.
6.  After the step `spoils(`, `grantXp(`, `addGold(` and `markSeen(` are called only inside `settle`.

**Not changed:** the order of draws on the fight's dice, the lines, `view()`, `win()`; the test replays the 240 recorded fights field
for field (result, every line, last roll, HP, XP, level, gold, bag, seen ids, gains shown, defeats, the world's next draw).

Test: `node plans/v2-battle-split/tests/step-958.mjs && node plans/v2-battle-split/tests/step-959.mjs`

Reference:

```diff
--- a/systems/battle.js
+++ b/systems/battle.js
@@ -47,6 +47,36 @@
 }
 
 /**
+ * The end of a fight, shared by the menu battle and the arena (design action-battle, step 959): Rowan's HP written back, the fight
+ * marked seen, and on a win the spoils given (XP, gold, things) from the fight's own dice.
+ * @returns {{gains: Array|null, levels: number}} gains: the pop-ups to show once the screen is closed (null unless won); levels:
+ *   how many levels the XP gave
+ */
+export function settle(engine, { foe, result, hp, dice, seen }) {
+  const state = engine.state, hero = state.hero;
+  hero.hp = hp;
+  markSeen(state, seen);
+  if (result !== 'won') return { gains: null, levels: 0 };
+  const sp = spoils(foe, dice);
+  const levels = grantXp(hero, sp.xp, engine.content.srd.rules);
+  addGold(state, sp.gold);
+  for (const id of sp.items) add(state, id, 1);
+  // the spoils as pop-ups next to Rowan once the fight's screen is closed (step 909), not as lines
+  return { gains: [{ kind: 'xp', n: sp.xp }, { kind: 'gold', n: Math.floor(sp.gold) }, ...sp.items.map((id) => ({ kind: 'item', id }))], levels };
+}
+
+/**
+ * After a fight's screen is taken down (step 959, shared): the HUD back when the map is on top, the gains shown, and a lost fight
+ * handed to the defeat. Resolves with the result once all that is done.
+ */
+export function finish(engine, result, gains) {
+  if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
+  if (gains && engine.gains) engine.gains.show(gains);
+  if (result === 'lost') return engine.defeat.fall().then(() => result);
+  return Promise.resolve(result);
+}
+
+/**
  * Create a battle controller.
  * @param {object} engine – the engine object.
  * @returns {{fight: Function, active: Function, view: Function, win: Function}}
@@ -295,7 +325,9 @@
       for (const evt of events) lines.push(...tellEvent(evt));
       if (f.over) {
         resultValue = f.over;
-        lines.push(...resultLines());
+        const end = settle(engine, { foe, result: f.over, hp: f.heroHp, dice, seen: 'fight:' + (opts.id || foeId) });
+        spoilGains = end.gains;
+        lines.push(...resultLines(end.levels));
         // The fight is over: the command menu (panel and Attack / Item / Run) is taken down while the end lines show; only A,
         // which closes the screen, is left. close() destroys the group after, which is safe on handles already destroyed.
         menuList.destroy();
@@ -386,20 +418,12 @@
       return true;
     };
 
-    /** The ending lines for the fight's result; on 'won' the spoils are given here, once. */
-    let spoilGains = null;   // set by resultLines on a win, shown by close (step 909)
-    function resultLines() {
+    /** The ending lines for the fight's result (the spoils are given by settle(), step 959). */
+    let spoilGains = null;   // settle()'s gains on a win, shown by close (step 909)
+    function resultLines(levels) {
       const lines = [];
       if (resultValue === 'won') {
-        const sp = spoils(foe, dice);
-        const levels = grantXp(hero, sp.xp, content.srd.rules);
-        addGold(engine.state, sp.gold);
-        for (const id of sp.items) {
-          add(engine.state, id, 1);
-        }
         lines.push(fill(content.texts.battle.won, foeNames));
-        // the spoils as pop-ups next to Rowan once the fight's screen is closed (step 909), not as lines
-        spoilGains = [{kind: 'xp', n: sp.xp}, {kind: 'gold', n: Math.floor(sp.gold)}, ...sp.items.map((id) => ({kind: 'item', id}))];
         if (levels > 0) {
           lines.push(content.texts.level_up.replace('{level}', String(hero.level)));
         }
@@ -412,9 +436,7 @@
 
     /** Close the battle: destroy group, pop mode, maybe call defeat.fall(), resolve. */
     function close() {
-      // Record the fight as seen.
-      markSeen(engine.state, 'fight:' + (opts.id || foeId));
-      // Destroy backdrop rectangles.
+      // (the fight was marked seen by settle(), step 959) Destroy backdrop rectangles.
       for (const h of backdropHandles) { if (h.destroy) h.destroy(); }
       backdropHandles = [];
       // Destroy foe portrait and hero sprite.
@@ -424,19 +446,12 @@
       heroSpriteHandle = null;
       groupHandle.destroy();
       engine.input.pop(mode);
-      if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
-        engine.hud.show(true);
-      }
       activeFlag = false;
       winNow = null;
-      if (spoilGains && engine.gains) engine.gains.show(spoilGains);
+      const gains = spoilGains;
       spoilGains = null;
-      if (resultValue === 'lost') {
-        return engine.defeat.fall().then(() => {
-          fight._resolve(resultValue);
-        });
-      }
-      fight._resolve(resultValue);
+      // the HUD, the gains and a defeat: the shared end (step 959)
+      return finish(engine, resultValue, gains).then((r) => fight._resolve(r));
     }
 
     // Return a promise that stays pending until the fight ends (part 4 resolves it).
```
