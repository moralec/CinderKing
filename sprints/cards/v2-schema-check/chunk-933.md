# Step 933: hook.js: window.__game.warnings

Change `hook.js` only: one property after `screen`.

**Why:** The suite reads the game only through `window.__game` (rule A10). The schema check's warnings are given there, so a test can
say "no warnings" on a game without reading the console (design D3).

**What to do:**

After the `screen` property, with a comment (step 933, design schema-check D3), a property `warnings` defined like the others
(`Object.defineProperty`, a `get`, `configurable: true`). The getter returns a fresh copy of `engine.content.warnings`, each entry
copied as `{ file, path, what }`, and `[]` when the content has no `warnings`.

**Not changed:** Every other part of the hook.

Test: `node plans/v2-schema-check/tests/step-933.mjs`

Reference:

```diff
--- a/hook.js
+++ b/hook.js
@@ -57,6 +57,16 @@ export function installHook(engine) {
     configurable: true,
   });
 
+  // `warnings` (step 933, design schema-check D3) — a fresh copy of what the schema check found in the game's packs at load
+  // (content.warnings), each {file, path, what}; [] when there is none.
+  Object.defineProperty(window.__game, 'warnings', {
+    get: function () {
+      var list = (engine.content && engine.content.warnings) || [];
+      return list.map(function (w) { return { file: w.file, path: w.path, what: w.what }; });
+    },
+    configurable: true,
+  });
+
   // `drawn()` — every text on screen, then every picture part.
   window.__game.drawn = function () {
     var texts = engine.text.drawn();
```
