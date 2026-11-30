# Step 914: systems/walk.js: the map shows its patches

Change `systems/walk.js` only.

**Why:** the open gate must appear the moment the road opens and stay so on the next visit.

**What to do:** in walk's refresh, right after `engine.map.setBlocks(closedBlocks(...))`, call
`await engine.map.setPatches(patchesOn(pack, map.id, state))` (import `patchesOn` from core/story.js).

Test: `node plans/v2-gate-patch/tests/step-914.mjs`

Reference:

```diff
--- a/systems/walk.js	2026-11-30 15:35:19.495114130 +0100
+++ b/systems/walk.js	2026-11-30 15:37:07.359360425 +0100
@@ -1,6 +1,6 @@
 /** systems/walk.js – the walking mode (step 540: enter, refresh, busy, mode). */
 
-import { placesOn, thingsOn, gateAt, lockFor, closedBlocks, lightFor, entryFor, talkFor, lineFor, repliesFor, encounterFor } from '../core/story.js';
+import { placesOn, thingsOn, gateAt, lockFor, closedBlocks, patchesOn, lightFor, entryFor, talkFor, lineFor, repliesFor, encounterFor } from '../core/story.js';
 import { derive } from '../core/hero.js';
 import { doorAt, exitAt, zonesAt, counterAt } from '../core/tiled.js';
 import { resolve } from '../core/content.js';
@@ -63,6 +63,8 @@
 
     // 1. Set the solid blocks from closed gates.
     engine.map.setBlocks(closedBlocks(pack, map.id, state));
+    // 1b. The map patches showing now (step 914: the east gate open once the road is)
+    await engine.map.setPatches(patchesOn(pack, map.id, state));
 
     // 2. Place people from the story.
     const places = placesOn(pack, map.id, state);
```
