# Step 916: systems/walk.js, patches only where the map has them

Change `systems/walk.js` only, on top of step 915.

**Why:** card V2MP's refresh calls `engine.map.setPatches` on every map. The real map has it, but the tests' stand-in maps do not,
and ten older tests stopped with "engine.map.setPatches is not a function" (30 Nov). The mistake was in V2MP's reference, not
in its landing.

**What to do:** in refresh, call `engine.map.setPatches(...)` only when `typeof engine.map.setPatches === 'function'`.

Test: `node plans/v2-walk-b/tests/step-540.mjs` (an older test: it fails on the tree and passes with the guard)

Reference:

```diff
--- a/systems/walk.js	2026-11-30 16:49:35.017227152 +0100
+++ b/systems/walk.js	2026-11-30 16:49:35.030482518 +0100
@@ -64,7 +64,8 @@
     // 1. Set the solid blocks from closed gates.
     engine.map.setBlocks(closedBlocks(pack, map.id, state));
     // 1b. The map patches showing now (step 914: the east gate open once the road is)
-    await engine.map.setPatches(patchesOn(pack, map.id, state));
+    // (step 916) only where the map has patches: a test's stand-in map without setPatches walks on as before
+    if (typeof engine.map.setPatches === 'function') await engine.map.setPatches(patchesOn(pack, map.id, state));
 
     // 2. Place people from the story.
     const places = placesOn(pack, map.id, state);
```
