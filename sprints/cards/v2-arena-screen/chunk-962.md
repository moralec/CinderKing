# Step 962: main.js: the arena in the frame list

Change `main.js` only.

**Why:** the arena steps from the frames' time, so its `update` must run every frame, with the time since the last frame.

**What to do:**

1.  Import `createArena` from `./systems/arena.js` after the gains import.
2.  After the gains block (after `engine.battle` is made), when `engine.content.layouts && engine.content.layouts.arena`: set
    `engine.arena = createArena(engine)` and push onto `everyFrame` a function that reads `clock.now()`, gives
    `engine.arena.update(ms)` the time since the last frame (0 the first time) and keeps `now` for the next frame. Comment it
    (design action-battle, step 962).

**Not changed:** a game without `layouts.arena` (as CinderKing is until its arena data is added) gets no `engine.arena`.

Test: `node plans/v2-arena-screen/tests/step-962.mjs`

Reference:

```diff
--- a/main.js
+++ b/main.js
@@ -25,6 +25,7 @@
 import { createRunner } from './systems/runner.js';
 import { createHud } from './pages/hud.js';
 import { createGains } from './systems/gains.js';
+import { createArena } from './systems/arena.js';
 import { createEmote } from './systems/emote.js';
 import { createVista } from './systems/vista.js';
 import * as parts from './pages/parts.js';
@@ -327,6 +328,18 @@
     engine.gains = createGains(engine);
     everyFrame.push(() => engine.gains.update());
   }
+  // the arena's screen (design action-battle, step 962): when the game has its look (layouts.json arena), made here and stepped
+  // every frame with the frame's time from the clock; it steps only while a fight is open (systems/battle.js opens it, card V2AM)
+  if (engine.content.layouts && engine.content.layouts.arena) {
+    engine.arena = createArena(engine);
+    let lastFrame = null;
+    everyFrame.push(() => {
+      const now = clock.now();
+      const ms = lastFrame === null ? 0 : now - lastFrame;
+      lastFrame = now;
+      engine.arena.update(ms);
+    });
+  }
   // the gold arrow over what A would use (author 28 Nov, mockup B; card V2HA)
   // (a build without the hint's look or without animals, e.g. an older test stage, simply has none)
   if (engine.content.layouts && engine.content.layouts.hint) {
```
