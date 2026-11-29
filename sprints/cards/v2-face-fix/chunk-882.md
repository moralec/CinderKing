# chunk-882: systems/talk.js — read the clock only when stick_ms is set

Change only systems/talk.js.

1. In `claim()`: when `sticks()` is false, set `stickTop = null` and read no clock. Only when `sticks()` is true compare
   `engine.clock.now() - closedAt` with `measure.stick_ms`.
2. In `closed()`: set `closedAt = engine.clock.now()` only when `sticks()` is true.
3. The comment above `closed()` must not contain the words Phaser, window or document (step 802/830 scan the whole file).

Test: `node plans/v2-face-fix/tests/step-882.mjs` (an engine with no clock: say, a second say and an unknown speaker all behave;
with stick_ms 400 and a clock the clock is read).

Reference:

```diff
--- a/systems/talk.js
+++ b/systems/talk.js
@@ -28,12 +28,13 @@
   // One box at a time: a second say/choose would draw over the first and steal its keys.
   function claim() {
     if (openFlag) throw new Error('the talk box is already open');
-    if (!sticks() || engine.clock.now() - closedAt > measure.stick_ms) stickTop = null;
+    if (!sticks()) stickTop = null;
+    else if (engine.clock.now() - closedAt > measure.stick_ms) stickTop = null;
   }
 
-  /** Mark the box closed (the start of the stick_ms window). */
+  /** Mark the box closed (the start of the stick_ms time). No clock is read without stick_ms. */
   function closed() {
-    closedAt = engine.clock.now();
+    if (sticks()) closedAt = engine.clock.now();
   }
 
   /** The speaker's name and whether a face is drawn, for a page said by `who`. */
```
