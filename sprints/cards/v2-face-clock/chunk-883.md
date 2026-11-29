# chunk-883: systems/talk.js — sticks() needs a clock too

Change only systems/talk.js: `sticks()` is true only when `measure.stick_ms` is set AND `engine.clock` exists. With no clock
the box behaves as with no stick_ms (no clock read anywhere). Keep the words Phaser, window and document out of the file.

Test: `node plans/v2-face-clock/tests/step-883.mjs`.

Reference:

```diff
--- a/systems/talk.js
+++ b/systems/talk.js
@@ -18,7 +18,8 @@
   // (null: none yet) while each new say or choose opens within stick_ms of the last box closing; it may grow taller, never shorter.
   let stickTop = null;
   let closedAt = -Infinity;
-  const sticks = () => measure.stick_ms != null;
+  // the face holds only with stick_ms and a clock to time it (an engine without a clock, as in the older tests, never sticks)
+  const sticks = () => measure.stick_ms != null && !!engine.clock;
 
   function destroyAll() {
     for (const h of handles) h.destroy();
```
