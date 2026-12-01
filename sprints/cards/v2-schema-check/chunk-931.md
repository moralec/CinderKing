# Step 931: core/content.js: loadContent checks each pack against the schema when it is given one

Change `core/content.js` only: `loadContent`, its comment, and one import at the bottom of the file.

**Why:** The loader is where Solarus checks entities against its table, at load. With the schema given, `loadContent` checks every
pack before the merge, so a warning names the pack file it is in. Without it, nothing changes for anyone who calls `loadContent`
today: no check, and no new key on the content (design D1).

**What to do:**

1.  `loadContent(getJson, opts)`. Update its comment: with `opts.schema` each pack is checked (core/schema-check.js) before
    the merge, the warnings are `content.warnings`, and with `opts.check === 'error'` the first is thrown; without `opts` nothing is
    checked and the content has no `warnings` key. Add `@param {{schema: Object, check: ('warn'|'error')}} [opts]`.
2.  After the version checks (step 4) and before the merge (step 5), a step 4b: when `opts && opts.schema`, `warnings` is the
    list of `checkPack(packs[i], opts.schema, game.packs[i].file)` for every pack, in order. If `opts.check === 'error'` and there is
    at least one, throw a `ContentError` for the first, `w`: its message is `<w.file>: <w.path>: <w.what> (<count> problem(s)
    against core/schema.json)`, its file `w.file` and its field `w.path`.
3.  Build the returned object as `const content = { ... }` (the same keys in the same order), add `content.warnings = warnings` only
    when the check ran, and return it.
4.  Add `import { checkPack } from './schema-check.js';` next to the import of `./tiled.js`.

**Not changed:** Everything else: the manifest checks and their errors, the reads, `_mergePacks`, `_addItems`, `loadMap`, `resolve`.

Test: `node plans/v2-schema-check/tests/step-931.mjs`

Reference:

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -30,10 +30,14 @@ const GAME = 'data/game.json';
 /**
  * Load the game's content. getJson(path) returns a promise of the parsed JSON.
  * Every error is a ContentError whose message names the file and the field, so the author can find it.
+ * With opts.schema (step 931, design schema-check D1), each pack is checked against the schema file before the merge
+ * (core/schema-check.js): the warnings are content.warnings, and with opts.check 'error' the first one is thrown as a ContentError.
+ * Without opts nothing is checked and content has no `warnings` key.
  * @param {function(string): Promise<*>} getJson
+ * @param {{schema: Object, check: ('warn'|'error')}} [opts]
  * @returns {Promise<Object>}
  */
-async function loadContent(getJson) {
+async function loadContent(getJson, opts) {
   // 1. Read the manifest
   const game = await _load(getJson, GAME);
   if (!game || game.game !== 1) {
@@ -74,6 +78,17 @@ async function loadContent(getJson) {
     _checkVersion(packs[i], game.packs[i].file, 'pack');
   }
 
+  // 4b. The schema check (step 931): each pack before the merge, so a warning names its pack file
+  let warnings = null;
+  if (opts && opts.schema) {
+    warnings = [];
+    for (let i = 0; i < packs.length; i++) warnings.push(...checkPack(packs[i], opts.schema, game.packs[i].file));
+    if (opts.check === 'error' && warnings.length > 0) {
+      const w = warnings[0];
+      throw ContentError(`${w.file}: ${w.path}: ${w.what} (${warnings.length} problem(s) against core/schema.json)`, w.file, w.path);
+    }
+  }
+
   // 5. Merge every pack into one
   const pack = _mergePacks(packs, game.packs);
   const chapters = game.packs.map((p) => p.chapter);
@@ -89,7 +104,7 @@ async function loadContent(getJson) {
   _addItems(items, srd.items && srd.items.items, f.srd.items, 'items');
   _addItems(items, got.items.list, f.items, 'list');
 
-  return {
+  const content = {
     game,
     cast: got.cast,
     items,
@@ -107,6 +122,8 @@ async function loadContent(getJson) {
     chapters,
     maps: {},
   };
+  if (warnings) content.warnings = warnings;
+  return content;
 }
 
 // The lists the engine reads first-true (core/story.js takes the first entry whose condition holds). In these, and in a person's
@@ -246,6 +263,7 @@ function _checkVersion(data, path, key) {
 }
 
 import { parseMap, placeOf } from './tiled.js';
+import { checkPack } from './schema-check.js';
 
 /**
  * Resolve a path relative to the map file's folder (data/maps/).
```
