# Step 930: core/schema.json: the condition form in-chapter, and the note names the loader

Change `core/schema.json` only: one word in `conditions`, and the `note`.

**Why:** `core/cond.js` parses `chapter:<id>` to the form `in-chapter`, which the schema does not list, so the check of step 929 would
warn on a correct pack that uses it. The schema names each form as the engine names it, as Solarus's table names each kind as its
engine does (design D8). The story compiler is not affected: its own parser (`tools/story/conds.py`) has no `chapter:<id>`.

**What to do:**

1.  In `"conditions"`, add `"in-chapter"` right after `"chapter"`.
2.  In `"note"`: say the condition forms are named as `core/cond.js parse` names them (`chapter:<id>` is in-chapter), and that the
    engine's loader reads the file too (`core/content.js` through `core/schema-check.js`, steps 929-931, design
    `docs/designs/schema-check/DESIGN.md`). Keep the rest of the note.

**Not changed:** `"schema": 1`, the commands, triggers, objects and pages, and the layout of the file.

Test: `node plans/v2-schema-check/tests/step-930.mjs`

Reference:

```diff
--- a/core/schema.json
+++ b/core/schema.json
@@ -1,6 +1,6 @@
 {
  "schema": 1,
- "note": "What the engine understands, written once (design docs/designs/compiler-any-game/design.md, \"The schema file\"): the commands of a script with their needed and optional fields, the condition forms, the trigger kinds, the map object kinds and the pages a script may open. The story compiler (tools/story/emit_engine.py, load_schema) and the data checker (test/data-check.mjs, `objects`) read it. The engine itself still keeps its own lists (core/effects.js, main.js, core/story.js, core/tiled.js, core/cond.js): a card that adds a verb adds its line here by hand.",
+ "note": "What the engine understands, written once (design docs/designs/compiler-any-game/design.md, \"The schema file\"): the commands of a script with their needed and optional fields, the condition forms (named as core/cond.js parse names them: `chapter:<id>` is in-chapter), the trigger kinds, the map object kinds and the pages a script may open. The story compiler (tools/story/emit_engine.py, load_schema), the data checker (test/data-check.mjs) and the engine's loader (core/content.js through core/schema-check.js, step 929-931, design docs/designs/schema-check/DESIGN.md) read it. The engine still keeps its own lists (core/effects.js, main.js, core/story.js, core/tiled.js, core/cond.js): a card that adds a verb adds its line here by hand.",
  "commands": {
   "say":       { "needs": ["say"], "may": ["who", "mood"] },
   "choice":    { "needs": ["choice"], "may": ["ask", "who", "mood"] },
@@ -27,7 +27,7 @@
   "run":       { "needs": ["run"], "may": [] },
   "vista":     { "needs": ["vista"], "may": [] }
  },
- "conditions": ["flag", "done", "active", "stage", "chapter", "not", "has", "used", "armed", "gold", "hurt"],
+ "conditions": ["flag", "done", "active", "stage", "chapter", "in-chapter", "not", "has", "used", "armed", "gold", "hurt"],
  "triggers": ["enter", "wear", "win", "level", "hurt"],
  "objects": ["door", "exit", "block", "zone", "spot", "counter"],
  "pages": ["shop", "book", "loot"]
```
