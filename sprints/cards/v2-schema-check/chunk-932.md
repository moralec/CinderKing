# Step 932: main.js: the schema goes to the loader, the warnings to the console

Change `main.js` only: two imports, a new exported function, and the line that loads the content in `start()`.

**Why:** `start()` loads the content. It now gives the loader the schema and the mode, and prints what the check found on the console,
never on the screen (design D3). The schema is imported, not fetched: esbuild puts it into the bundle, so the handheld makes no
extra request and the build copies nothing new (D6).

**What to do:**

1.  After the import of `./core/effects.js`: `import { reportWarnings, SCHEMA_CONFIG } from './core/schema-check.js';` and, with a
    one-line comment, `import schema from './core/schema.json' with { type: 'json' };`.
2.  Above `start()`, with a comment: `export function contentOptions(cfg = SCHEMA_CONFIG) { return { schema, check: cfg.SCHEMA_CHECK }; }`.
3.  In `start()`, step 6: `content = await loadContent((p) => screen.getJson(p), contentOptions(SCHEMA_CONFIG));`, then, with a
    comment (console only, never the screen), `reportWarnings(content.warnings, (m) => console.warn(m), SCHEMA_CONFIG.SCHEMA_WARN_SHOW);`.

**Not changed:** `buildHandlers`, `newGame`, `continueGame` and the rest of `start()`.

Test: `node plans/v2-schema-check/tests/step-932.mjs`

Reference:

```diff
--- a/main.js
+++ b/main.js
@@ -39,6 +39,9 @@ import { openCover, openBook } from './pages/reader.js';
 import { createHint } from './systems/hint.js';
 import { createAnimals } from './systems/animals.js';
 import { applyEffect, EFFECTS } from './core/effects.js';
+import { reportWarnings, SCHEMA_CONFIG } from './core/schema-check.js';
+// The engine's schema file (step 932, design schema-check D6): imported, so the bundle holds it and the game fetches nothing more.
+import schema from './core/schema.json' with { type: 'json' };
 
 // onFrame: called every frame by the screen; ticks the clock and polls input.
 function onFrame() {
@@ -208,6 +211,16 @@ export function buildHandlers(engine) {
   return handlers;
 }
 
+/**
+ * What loadContent is given (step 932, design schema-check D1, D4): the schema file and the check mode of the settings given
+ * (by default core/schema-check.js SCHEMA_CONFIG).
+ * @param {{SCHEMA_CHECK: string}} [cfg]
+ * @returns {{schema: Object, check: string}}
+ */
+export function contentOptions(cfg = SCHEMA_CONFIG) {
+  return { schema, check: cfg.SCHEMA_CHECK };
+}
+
 /**
  * Start the engine: boot the screen, create subsystems, open the title,
  * and return a ready engine object. Nothing runs when the file is imported —
@@ -240,7 +253,9 @@ export async function start() {
     } });
 
   // 6. Load content, create state, create RNG.
-  content = await loadContent((p) => screen.getJson(p));
+  content = await loadContent((p) => screen.getJson(p), contentOptions(SCHEMA_CONFIG));
+  // what the schema check found: on the console only, never on the screen (design schema-check D3)
+  reportWarnings(content.warnings, (m) => console.warn(m), SCHEMA_CONFIG.SCHEMA_WARN_SHOW);
   state = newState(content.game, content.srd.rules);
 
   // 7. Assemble the full engine (D0).
```
