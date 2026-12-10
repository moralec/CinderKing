# Step 991: the map page can leave out the road names

Change `pages/worldmap.js` only.

**The test's set-up (not to change):** it opens CinderKing's own folder as the game over this build's engine, and reads V2M1's helper
from the card folder when `plans/v2-map-m1` is absent (the build has no `data/`). Both are there and work; a failure is in
`pages/worldmap.js`. Do not create `data/` and do not write files under `plans/`.

**Why:** play notes 8 Dec, the author: the neighbours' names on the area page "take too much space".

**What to do:** in the area page, the block that writes the neighbours' names at the roads runs only when
`layouts.worldmap.area.roads` (the `A` object there) is not `false`. Nothing else changes: the title, the ground, the over picture and
Rowan's mark stay; no key, or `true`, keeps the names.

**Test:** `node plans/v2-map-roads/tests/step-991.mjs`

## Reference diff

```diff
--- i/pages/worldmap.js
+++ w/pages/worldmap.js
@@ -88,8 +88,9 @@
       const m = A.mark, cx = x0 + Math.round((cell.x * T + T / 2) * k), cy = y0 + Math.round((cell.y * T + T / 2) * k);
       blink([rect(cx - Math.floor(m / 2), cy - Math.floor(m / 2), m, m, A.mark_ink)]);
     }
-    // the roads: each side an exit touches, once, named after the grid's neighbour on that side (none at the grid's edge)
-    if (shown === mine.map) {
+    // the roads: each side an exit touches, once, named after the grid's neighbour on that side (none at the grid's edge);
+    // layouts.worldmap.area.roads false: none (play notes 8 Dec: the names take too much space)
+    if (shown === mine.map && A.roads !== false) {
       const sides = new Map();
       for (const ex of Object.values(map.exits || {})) {
         const cs = ex.cells || [];
```
