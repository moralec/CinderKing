# Step 989: hold Y to run; B is only back

Change `config.js`, `input.js` and `systems/walk.js`.

**Why:** the author, 8 Dec, on the handheld's four buttons: "Y run to hold, X map, A act, B back and start options". Today B held
runs on the map (step 806). The map cards (V2M1/V2M2) put the map on X; this step gives Y its job and leaves B only for back.

**What to do:**

1.  `config.js`: in `KEYS`, `ShiftLeft: 'y'` and `ShiftRight: 'y'` after the `KeyC` line (Shift on the keyboard is Y); in
    `PAD.buttons`, `3: 'y'` (the standard pad's top button).
2.  `input.js`: add `'y'` to `ACTIONS` (and its comment) and to `NO_REPEAT` (Y is held, never repeated).
3.  `systems/walk.js`: the two `held('b')` become `held('y')` (the step's time and the chained running step); update the comment.

Nothing else changes: B pressed on the map still does nothing, Y pressed does nothing (it only counts while held).

**Test:** `node plans/v2-run-y/tests/step-989.mjs`

## Reference diff

```diff
--- a/config.js
+++ b/config.js
@@ -27,12 +27,14 @@
   KeyX: 'b',
   Escape: 'b',
   KeyC: 'map',     // the map on X (design map-screen): C on the keyboard, where X is already B
+  ShiftLeft: 'y',  // Y held: run (the author, 8 Dec: "Y run to hold, X map, A act, B back and start options")
+  ShiftRight: 'y',
   Enter: 'start',
 });
 
 // Game pad: the browser's standard button numbers to actions, and how far the stick must be pushed to count.
 export const PAD = Object.freeze({
-  buttons: Object.freeze({0: 'a', 1: 'b', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right'}),
+  buttons: Object.freeze({0: 'a', 1: 'b', 3: 'y', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right'}),
   stick: 0.5,
 });
 
--- a/input.js
+++ b/input.js
@@ -1,11 +1,11 @@
 // input.js part 1+2: the stack of modes, keys, and held-arrow repeat (page D35).
 // No imports; config is passed in. Works in Node with no window.
 
-/** The action names the game recognises: the seven of D35 and `map` (design map-screen: the map on X). */
-const ACTIONS = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'map'];
+/** The action names the game recognises: the seven of D35, `map` (design map-screen: the map on X) and `y` (held: run). */
+const ACTIONS = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'map', 'y'];
 
 /** Non-direction actions that never repeat when held. */
-const NO_REPEAT = new Set(['a', 'b', 'start', 'map']);
+const NO_REPEAT = new Set(['a', 'b', 'start', 'map', 'y']);
 
 /**
  * createInput(config) — returns the input API object.
--- a/systems/walk.js
+++ b/systems/walk.js
@@ -27,13 +27,13 @@
   // enter forgets it, so Rowan never walks straight back out of a door he has just come through.
   let stepping = false;
   let pending = null;
-  // B held on the map: run (twice the walking speed, WALK_MS / 2). No input or no down(): walking pace. engine.input is optional
+  // Y held on the map: run (twice the walking speed, WALK_MS / 2; B was the run key until 8 Dec, now only back). No input or no down(): walking pace. engine.input is optional
   // here: the walk's own engine contract (map, actors, fx, content, state, runner) does not include it (the step and review fixtures).
   const held = (k) => !!(engine.input && engine.input.down && engine.input.down(k));
   // The hero's id (step 918): the cast's, read when it is used, never a game's name
   const heroId = () => engine.content.cast.hero.id;
   const stepHero = async (dir) => {
-    const isRun = held('b');
+    const isRun = held('y');
     const t = isRun ? engine.config.WALK_MS / 2 : undefined;
     stepping = true;
     try { await engine.actors.step(heroId(), dir, t); return true; } finally { stepping = false; }
@@ -540,7 +540,7 @@
       _busy = false;
     }
     // Running on: chain the next step when on a free cell, still running, direction still held, no fight.
-    if (!pending && onFreeCell && !fought && held('b') && held(dir)) {
+    if (!pending && onFreeCell && !fought && held('y') && held(dir)) {
       await press(dir);
     }
     if (pending) {
```
