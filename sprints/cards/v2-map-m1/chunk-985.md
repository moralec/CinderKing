# Step 985: the world file: read, checked, and X opens the map page

Change `core/content.js`, `main.js`, `systems/walk.js` and `test/data-check.mjs` only.

**Why:** design map-screen (`docs/designs/map-screen/design.md`, approved 8 Dec 2026: "approved"), "The world file": `game.json files.world` (optional) names `data/world.json`: the grid of areas, their names, each area's outdoor map and its rooms (a door or spot name on the area's map, or "self"). A broken file must stop the start naming the field, as a broken game.json does. X opens the page only when there is a world and `engine.pages.openWorldMap` (step 986-987); otherwise nothing.

**What to do:**

1.  `core/content.js`: a new exported `checkWorld(world, game, layouts, file)` before the last export line. It throws a `ContentError`
    `"<file>: <field> is <value>: <why>"` naming the field: `world` 1; `name` words; `grid` [w, h] whole 1-16; `picture`, `grey` words;
    `cell` [w, h] whole 1-320; `areas` an object; each id `^[a-z0-9][a-z0-9-]*$`; each area an object, `at` [x, y] inside the grid and
    not another area's cell, `name` words, `map` (when there) in `game.maps` and in no other area; `rooms` (when there) an object of
    map id -> words, a name other than "self" needs the area's `map`, each map in `game.maps` and in no other area; every cell of the
    grid held (`areas`); then `layouts.worldmap` must be an object (`data/layouts.json: worldmap is missing ...`).
2.  `main.js`: import `checkWorld`; before the vistas' block: when `game.files.world` is there, `getJson` it, `checkWorld(world,
    engine.content.game, engine.content.layouts, worldFile)`, then `engine.content.world = world`.
3.  `systems/walk.js` `press`, before the arrows: on `'map'`: return when there is no `engine.content.world` or no
    `engine.pages.openWorldMap` function; else `_busy = true`, `await engine.pages.openWorldMap(engine)`, `_busy = false` in `finally`.
4.  `test/data-check.mjs`: import `checkWorld`; `OPTIONAL_FILES` gains `'world'`; after the maps are loaded, when files.world is there:
    `checkWorld` (a failure is one check, on `ROW.files`); then the two pictures exist; then each room not "self" is a door or spot of
    its area's map.

**Test:** `node plans/v2-map-m1/tests/step-985.mjs` (checkWorld's faults; data-check on a copy of the sample game with a world; main.js reads it; the walk opens a stand-in page; a broken world stops the start).

## Reference diff

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -654,4 +654,55 @@
   return { map: mapName, x, y, facing };
 }
 
+/**
+ * checkWorld(world, game, layouts, file): the world file of the map on X (design map-screen), named in game.json files.world.
+ * Throws a ContentError naming the field. world 1; name; grid [w, h] whole numbers 1-16; picture, grey (paths); cell [w, h] whole
+ * numbers 1-320; areas: every cell of the grid exactly once, each id lower case with hyphens, `at` [x, y] inside the grid, a name;
+ * `map` (optional) a map of game.json maps; `rooms` (optional) map id -> a door or spot name on `map`, or "self"; a name other
+ * than "self" needs the area's `map`; no map in two areas. layouts.worldmap must be there with it.
+ * Whether each door or spot is on its map is for test/data-check.mjs, which reads the maps (no map is read here).
+ */
+export function checkWorld(world, game, layouts, file = 'data/world.json') {
+  const bad = (field, v, why) => ContentError(`${file}: ${field} is ${JSON.stringify(v)}: ${why}`, file, field);
+  const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
+  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
+  const pair = (v, lo, hi) => Array.isArray(v) && v.length === 2 && whole(v[0], lo, hi) && whole(v[1], lo, hi);
+  const words = (v) => typeof v === 'string' && v.trim().length > 0;
+  if (!isObj(world) || world.world !== 1) throw bad('world', isObj(world) ? world.world : world, 'must be 1');
+  if (!words(world.name)) throw bad('name', world.name, 'must be words');
+  if (!pair(world.grid, 1, 16)) throw bad('grid', world.grid, 'must be [w, h], whole numbers 1-16');
+  for (const k of ['picture', 'grey']) if (!words(world[k])) throw bad(k, world[k], 'must be a picture path');
+  if (!pair(world.cell, 1, 320)) throw bad('cell', world.cell, 'must be [w, h], whole numbers 1-320');
+  if (!isObj(world.areas)) throw bad('areas', world.areas, 'must be an object of areas by id');
+  const [W, H] = world.grid, cells = new Map(), owner = new Map(), maps = Array.isArray(game.maps) ? game.maps : [];
+  const own = (id, m, field) => {
+    if (!maps.includes(m)) throw bad(field, m, 'is not a map of data/game.json maps');
+    if (owner.has(m)) throw bad(field, m, `is already in the area "${owner.get(m)}"`);
+    owner.set(m, id);
+  };
+  for (const [id, a] of Object.entries(world.areas)) {
+    const f = 'areas.' + id;
+    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw bad(f, id, 'an area id is lower case letters, digits and hyphens');
+    if (!isObj(a)) throw bad(f, a, 'must be an object');
+    if (!pair(a.at, 0, 15) || a.at[0] >= W || a.at[1] >= H) throw bad(f + '.at', a.at, `must be [x, y] inside the ${W} x ${H} grid`);
+    const key = a.at.join(',');
+    if (cells.has(key)) throw bad(f + '.at', a.at, `is the cell of "${cells.get(key)}" too`);
+    cells.set(key, id);
+    if (!words(a.name)) throw bad(f + '.name', a.name, 'must be words');
+    if (a.map !== undefined) own(id, a.map, f + '.map');
+    if (a.rooms !== undefined) {
+      if (!isObj(a.rooms)) throw bad(f + '.rooms', a.rooms, 'must be an object: map id -> a door or spot name, or "self"');
+      for (const [m, where] of Object.entries(a.rooms)) {
+        if (!words(where)) throw bad(`${f}.rooms.${m}`, where, 'must be a door or spot name, or "self"');
+        if (where !== 'self' && a.map === undefined) throw bad(`${f}.rooms.${m}`, where, 'is shown on the area\'s map, but the area has no map');
+        own(id, m, `${f}.rooms.${m}`);
+      }
+    }
+  }
+  if (cells.size !== W * H) throw bad('areas', cells.size, `holds ${cells.size} cells; the ${W} x ${H} grid needs every one of its ${W * H}`);
+  if (!isObj(layouts) || !isObj(layouts.worldmap)) {
+    throw ContentError(`data/layouts.json: worldmap is missing: a game with a world file (${file}) needs the map page's look`, 'data/layouts.json', 'worldmap');
+  }
+}
+
 export { ContentError, loadContent };
--- a/main.js
+++ b/main.js
@@ -7,7 +7,7 @@
 import { createFx } from './gfx/fx.js';
 import { createInput } from './input.js';
 import { installHook } from './hook.js';
-import { loadContent, resolve } from './core/content.js';
+import { loadContent, resolve, checkWorld } from './core/content.js';
 import { newState, setAt } from './core/state.js';
 import { makeRng } from './core/rng.js';
 import { readSave } from './core/store.js';
@@ -346,6 +346,14 @@
     engine.hint = createHint(engine);
     everyFrame.push(() => engine.hint.update());
   }
+  // the world of the map on X (design map-screen): game.json files.world, optional; checked here, as it is read (a broken one stops
+  // the start with the field named, as a broken game.json does)
+  const worldFile = ((engine.content.game || {}).files || {}).world;   // game.json files.world
+  if (worldFile) {
+    const world = await screen.getJson(worldFile);
+    checkWorld(world, engine.content.game, engine.content.layouts, worldFile);
+    engine.content.world = world;
+  }
   // the vistas (card V2VS; the author, 30 Nov: "This is awesome and approved"): wordless full-screen pictures at key moments
   const vistaFile = ((engine.content.game || {}).files || {}).vistas;   // game.json files.vistas
   if (vistaFile) { engine.content.vistas = await screen.getJson(vistaFile); engine.vista = createVista(engine); }
--- a/systems/walk.js
+++ b/systems/walk.js
@@ -394,6 +394,18 @@
       return;
     }
 
+    // MAP (design map-screen): the map on X, when the game has a world file and the map page; else nothing
+    if (action === 'map') {
+      if (!engine.content.world || !engine.pages || typeof engine.pages.openWorldMap !== 'function') return;
+      _busy = true;
+      try {
+        await engine.pages.openWorldMap(engine);
+      } finally {
+        _busy = false;
+      }
+      return;
+    }
+
     const dir = ['up', 'down', 'left', 'right'].includes(action) ? action : null;
     if (!dir) return;
 
--- a/test/data-check.mjs
+++ b/test/data-check.mjs
@@ -13,7 +13,7 @@
 import fs from 'node:fs';
 import path from 'node:path';
 import { fileURLToPath } from 'node:url';
-import { loadContent, loadMap, resolve } from '../core/content.js';
+import { loadContent, loadMap, resolve, checkWorld } from '../core/content.js';
 import { SAVE_VERSION } from '../core/store.js';
 import { SCHEMA_CONFIG } from '../core/schema-check.js';
 
@@ -36,7 +36,7 @@
 // and the SRD's three.
 const FILES = ['cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays', 'covers', 'backdrops', 'battle', 'defeat'];
 const VERSIONED = ['cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays'];
-const OPTIONAL_FILES = ['animals', 'vistas'];
+const OPTIONAL_FILES = ['animals', 'vistas', 'world'];
 const SRD = ['rules', 'items', 'monsters'];
 // The keys of a pack, as the compiler writes them (tools/story/emit_engine.py:32-33, PACK_KEYS).
 const PACK_KEYS = ['pack', 'chapter', 'title', 'from', 'flags', 'start', 'places', 'talks', 'things', 'scenes', 'triggers',
@@ -197,6 +197,22 @@
   }
 }
 console.log('loadMap: ' + content.game.maps.join(', ') + ': done');
+
+// the world of the map on X (design map-screen): its shape (core/content.js checkWorld, as main.js reads it), its two pictures, and
+// each room's door or spot on its area's map (the loader reads no map, so that part is checked here)
+if (F.world !== undefined && inContent(F.world)) {
+  const world = readRaw(F.world);
+  let ok = true;
+  try { checkWorld(world, content.game, content.layouts, F.world); } catch (e) { ok = check(false, `checkWorld: ${e.message}`, ROW.files); }
+  if (ok) {
+    for (const k of ['picture', 'grey']) check(exists(world[k]), `${F.world}: ${k} ${world[k]} missing`, P);
+    for (const [id, a] of Object.entries(world.areas)) for (const [room, where] of Object.entries(a.rooms || {})) {
+      if (where === 'self') continue;
+      const m = content.maps[a.map];
+      check(m && (m.doors[where] || m.spots[where]), `${F.world}: areas.${id}.rooms.${room} is "${where}", not a door or spot of ${a.map}`, ROW.files);
+    }
+  }
+}
 if (mapsMissing()) finish();   // the places below need every map
 function mapsMissing() { return content.game.maps.some((id) => !content.maps[id]); }
 
```
