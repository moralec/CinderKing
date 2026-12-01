# Step 926: hook.js: the hook's save under the game's own name

Change `hook.js` only, on top of step 925.

**Why:** the tests' hook saves with `writeSave` too (`actions.save`); it must store under the game's own save name.

**What to do:** in `actions.save`, `writeSave(engine.state, engine.storage, new Date().toISOString())` becomes
`writeSave(engine.state, engine.storage, new Date().toISOString(), engine.content)`. `actions.load` already passes the content to
`readSave`. Nothing else changes.

Test: `node plans/v2-save-key/tests/step-926.mjs`

Reference:

```diff
--- a/hook.js
+++ b/hook.js
@@ -388,7 +388,7 @@
     // Save the game.
     save: function () {
       engine.state.rng = engine.rng.seed();
-      return writeSave(engine.state, engine.storage, new Date().toISOString());
+      return writeSave(engine.state, engine.storage, new Date().toISOString(), engine.content);
     },
 
     // Load the game.
```
