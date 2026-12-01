# Step 923: core/store.js: the save under the game's own name

Change `core/store.js` only.

**Why:** the engine rework (docs/designs/engine-rework/design.md, "The save's name", approved 30 Nov): two games served from one address must not share a save. The save was always stored under `SAVE_KEY = 'cinderking.save'`; each game now names its own in `data/game.json` `save_key` (CinderKing's is `cinderking.save`, so no save moves; the sample game's is `sample.save`).

**What to do:**

- Remove `export const SAVE_KEY = 'cinderking.save';` and its comment.
- Add a small function `keyOf(content)` that returns `content.game.save_key`.
- `hasSave(storage)` becomes `hasSave(storage, content)` and reads `storage.getItem(keyOf(content))`.
- `writeSave(state, storage, when)` becomes `writeSave(state, storage, when, content)`; after the `when` check it works out
  `const key = keyOf(content);` (before the `try`, so a missing content is an error, not a quiet `false`) and stores with
  `storage.setItem(key, ...)`.
- `readSave(storage, content)` keeps its arguments and reads `storage.getItem(keyOf(content))`.

The save's contents do not change. The callers change in steps 925 and 926.

Test: `node plans/v2-save-key/tests/step-923.mjs`

Reference:

```diff
--- a/core/store.js
+++ b/core/store.js
@@ -1,8 +1,5 @@
 /** core/store.js – the save store (part 1 of 2) */
 
-/** The storage key used for the game's save data. */
-export const SAVE_KEY = 'cinderking.save';
-
 /** The current save version number (matches data/game.json save). */
 export const SAVE_VERSION = 2;
 
@@ -12,9 +9,14 @@
   'flags', 'quests', 'notes', 'used', 'asked', 'seen', 'chapter', 'rng',
 ];
 
-/** Returns true when storage has a save this game can read. */
-export function hasSave(storage) {
-  return parse(storage.getItem(SAVE_KEY)) !== null;
+/** The name the game's save is stored under (step 923): the game's own, data/game.json save_key (core/content.js requires it). */
+function keyOf(content) {
+  return content.game.save_key;
+}
+
+/** Returns true when storage has a save this game can read, under the game's save name. */
+export function hasSave(storage, content) {
+  return parse(storage.getItem(keyOf(content))) !== null;
 }
 
 // The save under the key as an object of SAVE_VERSION, or null when there is none this game can read: no text, broken JSON, not a
@@ -64,9 +66,10 @@
   return '';
 }
 
-/** Writes a save to storage. Returns true on success, false on failure. */
-export function writeSave(state, storage, when) {
+/** Writes a save to storage, under the game's save name. Returns true on success, false on failure. */
+export function writeSave(state, storage, when, content) {
   if (typeof when !== 'string') throw new Error(`when must be a string, got ${when}`);
+  const key = keyOf(content);
   state.saved = when;
   const record = {};
   for (const k of SAVE_KEYS) {
@@ -75,7 +78,7 @@
   record.save = SAVE_VERSION;
   record.saved = when;
   try {
-    storage.setItem(SAVE_KEY, JSON.stringify(record));
+    storage.setItem(key, JSON.stringify(record));
     return true;
   } catch {
     return false;
@@ -102,7 +105,7 @@
   }
 
   // 2-3. Read the text, upgraded step by step and checked; no save this game can read -> null (exactly when hasSave is false).
-  const state = parse(storage.getItem(SAVE_KEY));
+  const state = parse(storage.getItem(keyOf(content)));
   if (state === null) return null;
 
   const dropped = [];
```
