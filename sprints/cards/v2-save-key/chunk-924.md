# Step 924: core/content.js: save_key is required

Change `core/content.js` only, on top of step 923.

**Why:** the save functions now read `content.game.save_key`; a game without one must stop at load with a line that names the file and the field, not later with a broken save.

**What to do:** in `loadContent`, right after the `start.at` check, add one check: when `game.save_key` is not a non-empty string,
throw ``ContentError(`${GAME}: save_key is missing or empty (the name the save is stored under)`, GAME, 'save_key')``. Nothing else
changes.

Test: `node plans/v2-save-key/tests/step-924.mjs`

Reference:

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -55,6 +55,8 @@
   if (!Array.isArray(game.maps)) throw ContentError(`${GAME}: maps is missing`, GAME, 'maps');
   const at = game.start && game.start.at;
   if (typeof at !== 'string' || !at.includes('#')) throw ContentError(`${GAME}: start.at is ${JSON.stringify(at)}, not "map#place"`, GAME, 'start.at');
+  // the name the save is stored under (step 924): each game its own, so two games never share a save
+  if (typeof game.save_key !== 'string' || !game.save_key) throw ContentError(`${GAME}: save_key is missing or empty (the name the save is stored under)`, GAME, 'save_key');
 
   // 3. Read the files, the SRD's three, and every pack
   const got = {};
```
