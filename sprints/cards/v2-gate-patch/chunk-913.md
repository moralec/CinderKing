# Step 913: core/story.js patchesOn and systems/map.js setPatches: map patches

Change `core/story.js`, `systems/map.js` only.

**Why:** the author approved the east gate shown open once the road is (30 Nov). A *patch* is a small picture drawn over a map's
ground at a map pixel while its condition holds.

**What to do:**
1. `core/story.js`: export `patchesOn(pack, mapId, state)`, next to `lightFor`: every entry of `pack.patches` (none: `[]`) whose
   `map` is *mapId* and whose `when` holds (`cond(p.when, state, pack.quests)`; no `when` is always true), in order, as
   `{id: p.id || p.image, image: p.image, at: p.at}`.
2. `systems/map.js`: add `setPatches(list)` (async). Keep a list of drawn patches `{id, key, at, handle}`. A patch already drawn
   and still listed stays; one not listed is destroyed and its image freed; a new one is loaded (`engine.screen.loadImage(key,
   image)`, key `'patch:' + mapId + ':' + id`) and drawn on `'ground'` at `at - camera` (after the map's picture, so over it).
   `lookAt` moves them with the camera; `load()` of a map takes the old ones away.

Test: `node plans/v2-gate-patch/tests/step-913.mjs`

Reference:

```diff
--- a/core/story.js	2026-11-30 15:35:19.492496669 +0100
+++ b/core/story.js	2026-11-30 15:37:07.357044933 +0100
@@ -254,6 +254,21 @@
 }
 
 /**
+ * The map patches showing now on *mapId* (step 913; the open east gate, approved 30 Nov): each patch of `pack.patches` on that map
+ * whose `when` is true, as {id, image, at}, in the pack's order. A patch is a small picture drawn over the map's ground at map pixel
+ * `at` ([x, y]): the gate gone once the road is open. `id` is the patch's own id, or its image when it has none.
+ */
+export function patchesOn(pack, mapId, state) {
+  const patches = pack.patches;
+  if (!patches) return [];
+  const out = [];
+  for (const p of patches) {
+    if (p.map === mapId && cond(p.when, state, pack.quests)) out.push({ id: p.id || p.image, image: p.image, at: p.at });
+  }
+  return out;
+}
+
+/**
  * Return {now, quests} for the current state.
  * now: the text of the first journal entry whose when is true
  *   (entries with or without quest), or null.
--- a/systems/map.js	2026-11-30 15:35:19.493885891 +0100
+++ b/systems/map.js	2026-11-30 15:37:07.358307329 +0100
@@ -6,12 +6,13 @@
 /**
  * Create a map controller.
  * @param {{screen:{loadImage:function,loadSheet:function,free:function,getJson:function},draw:{image:function,sprite:function,box:function,rect:function},config:Object}} engine
- * @returns {{load:function, current:function, setBlocks:function, solid:function}}
+ * @returns {{load:function, current:function, setBlocks:function, setPatches:function, solid:function}}
  */
 export function createMap(engine) {
   let current = null;
   let handles = {}; // { ground, over } – current map's draw handles
   let closed = new Set(); // names of closed blocks
+  let patches = []; // the patches drawn now: {id, key, at, handle} (step 913)
   let cameraX = 0;
   let cameraY = 0;
 
@@ -36,6 +37,8 @@
       }
       handles = {};
       closed = new Set();
+      for (const p of patches) { p.handle.destroy(); engine.screen.free(p.key); }
+      patches = [];
 
       // Load and draw the ground picture
       await engine.screen.loadImage('map:' + id, map.ground);
@@ -85,6 +88,7 @@
       cameraY = cy;
       if (handles.ground) handles.ground.move(-cx, -cy);
       if (handles.over) handles.over.move(-cx, -cy);
+      for (const p of patches) p.handle.move(p.at[0] - cx, p.at[1] - cy);
     },
 
     /**
@@ -120,6 +124,30 @@
     },
 
     /**
+     * Show exactly these patches (step 913): pictures over the ground at map pixels, e.g. the east gate open. A patch already shown
+     * stays; one not in the list is taken away; a new one is loaded and drawn on 'ground', over the map's picture.
+     * @param {{id:string, image:string, at:number[]}[]} list
+     * @returns {Promise<void>}
+     */
+    async setPatches(list) {
+      if (!current) throw new Error('no map loaded');
+      const want = new Map(list.map((p) => [p.id, p]));
+      patches = patches.filter((p) => {
+        if (want.has(p.id)) return true;
+        p.handle.destroy();
+        engine.screen.free(p.key);
+        return false;
+      });
+      for (const p of list) {
+        if (patches.some((q) => q.id === p.id)) continue;
+        const key = 'patch:' + current.id + ':' + p.id;
+        await engine.screen.loadImage(key, p.image);
+        const handle = engine.draw.image('ground', key, p.at[0] - cameraX, p.at[1] - cameraY);
+        patches.push({ id: p.id, key, at: p.at, handle });
+      }
+    },
+
+    /**
      * Is the cell solid?
      * @param {number} x
      * @param {number} y
```
