# Step 925: pages/title.js, pages/menu.js: the save under the game's own name

Change `pages/title.js` and `pages/menu.js` only, on top of step 924.

**Why:** the title asks whether there is a save (Continue) and the Save page writes one; both must use the game's own save name (step 923's new arguments).

**What to do:** in `pages/title.js` `openTitle`, `hasSave(engine.storage)` becomes `hasSave(engine.storage, engine.content)`. In
`pages/menu.js` `openSave`, `writeSave(engine.state, engine.storage, when)` becomes `writeSave(engine.state, engine.storage, when,
engine.content)`. Nothing else changes.

Test: `node plans/v2-save-key/tests/step-925.mjs`

Reference:

```diff
--- a/pages/title.js
+++ b/pages/title.js
@@ -163,7 +163,7 @@
   }
 
   // 6. Draw the entries
-  const entries = hasSave(engine.storage)
+  const entries = hasSave(engine.storage, engine.content)
     ? ['continue', 'new', 'controls', 'credits']
     : ['new', 'controls', 'credits'];
   let cursor = 0;
--- a/pages/menu.js
+++ b/pages/menu.js
@@ -316,7 +316,7 @@
 
   // 2. Write the save.
   const when = args && args.when ? args.when : new Date().toISOString();
-  const ok = writeSave(engine.state, engine.storage, when);
+  const ok = writeSave(engine.state, engine.storage, when, engine.content);
 
   // 3. Push the mode and hide the HUD.
   const mode = {
```
