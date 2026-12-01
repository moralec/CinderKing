# Step 935: core/schema-check.js: the schema check stops the load ('error')

Change `core/schema-check.js` only: the value of `SCHEMA_CONFIG.SCHEMA_CHECK` and its comment.

**Why:** Card V2SC made the engine check every pack against `core/schema.json` at load, in `'warn'` mode. Both games load with no
warning. The design's rule (D9) is Solarus's: an entity that breaks the table does not load. From this step a pack that breaks the
schema stops the load with a `ContentError` naming the file and the path, as the loader's other errors do.

**What to do:**

1.  In `SCHEMA_CONFIG` at the top of `core/schema-check.js`: `SCHEMA_CHECK: 'error'`.
2.  Add to its comment: `'error'` from step 935 (D9, Solarus's rule: an entity that breaks the table does not load).

**Not changed:** `SCHEMA_WARN_SHOW` and the rest of the file. The loader, `main.js`, the hook and the data checker are as V2SC left them; `config.js` is not touched.

Test: `node plans/v2-schema-strict/tests/step-935.mjs`

Reference:

```diff
--- a/core/schema-check.js
+++ b/core/schema-check.js
@@ -10,9 +10,10 @@ import { parse } from './cond.js';
 
 // The check's settings (design D3-D4; kept here, not in config.js, which card V2BA's step 480 holds to its first names):
 // SCHEMA_CHECK 'warn' lists what the packs hold that core/schema.json does not, on the console and the hook (hook.js, warnings);
-// 'error' stops the load with a ContentError. SCHEMA_WARN_SHOW: how many warnings the console prints; the hook holds all of them.
+// 'error' stops the load with a ContentError, from step 935 (D9, Solarus's rule: an entity that breaks the table does not load).
+// SCHEMA_WARN_SHOW: how many warnings the console prints; the hook holds all of them.
 export const SCHEMA_CONFIG = Object.freeze({
-  SCHEMA_CHECK: 'warn',
+  SCHEMA_CHECK: 'error',
   SCHEMA_WARN_SHOW: 10,
 });
 
```
