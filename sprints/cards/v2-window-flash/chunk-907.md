# Step 907: gfx/fx.js, the storm's flash only at the windows

Change `gfx/fx.js` only. Change nothing else.

**Why:** the author, 30 Nov: the storm night's lightning lights the whole screen; it should be "a flash at the window now and then".

**What to do:**
1. `flash(ms = 90)` becomes `flash(ms = 90, areas, alpha = 1)`. When `areas` is an array of screen boxes `[x, y, w, h]`, draw one
   white (`0xffffff`) rect on `'light'` per box with `alpha` (an empty array draws none). When `areas` is not an array, draw one rect over
   the whole screen as today. After `ms` (with `clock.after`) destroy every rect it drew and resolve.
2. In `overlay(def)`'s flash loop, where it calls `await flash(def.flash.ms)`: when `typeof def.flash.at === 'string'` and
   `extras.flashAreas` is a function, call `await flash(def.flash.ms, extras.flashAreas(def.flash) || [], def.flash.alpha ?? 1)`;
   otherwise `await flash(def.flash.ms)` as today. Ask `flashAreas` again at every flash.

Keep everything else (fades, the tint, the rain, the sound before the flash). Time only with the clock (no setTimeout,
setInterval or requestAnimationFrame); named exports only; import no system into gfx/.

Test: `node plans/v2-window-flash/tests/step-907.mjs`

Reference:

```diff
--- gfx/fx.js.orig	2026-11-30 13:55:29.981507716 +0100
+++ gfx/fx.js	2026-11-30 13:55:29.994329428 +0100
@@ -63,12 +63,15 @@
   let overlayId = -1;
   let rainDrops = null;
 
-  function flash(ms = 90) {
-    const rect = draw.rect('light', 0, 0, screen.w, screen.h, 0xffffff, 1);
+  // flash(ms, areas, alpha): white over the whole screen, or (areas: a list of screen boxes [x, y, w, h]) only over those boxes; an
+  // empty list draws nothing (no window in sight) but still takes its time (step 907: "a flash at the window now and then").
+  function flash(ms = 90, areas, alpha = 1) {
+    const boxes = Array.isArray(areas) ? areas : [[0, 0, screen.w, screen.h]];
+    const rects = boxes.map(([x, y, w, h]) => draw.rect('light', x, y, w, h, 0xffffff, alpha));
     return new Promise((resolve) => {
       (async () => {
         await clock.after(ms);
-        rect.destroy();
+        for (const r of rects) r.destroy();
         resolve();
       })();
     });
@@ -145,7 +148,13 @@
           if (def.flash.sound && sound) {
             sound(def.flash.sound);
           }
-          await flash(def.flash.ms);
+          // a flash `at` something (the indoor storm: "window"): only where the map has it, asked each time (the camera moves)
+          const areaFn = extras && extras.flashAreas;
+          if (typeof def.flash.at === 'string' && typeof areaFn === 'function') {
+            await flash(def.flash.ms, areaFn(def.flash) || [], def.flash.alpha ?? 1);
+          } else {
+            await flash(def.flash.ms);
+          }
         }
       })();
     }
```
