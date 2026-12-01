# Step 947: core/schema.json: a place's face and walk, the cast's wander

Change `core/schema.json` only: its `note`, and two new parts at the end.

**Why:** design behaviour-pieces D9 (approved 1 Dec): the schema file says, once, what the engine understands; the data checker
(step 948) and the story compiler (after landing) read the new place fields and the cast's `wander` from it. `face` and `walk` hold no
script, so `core/schema-check.js` needs no step. This card's diff is made on the tree **after card V2SC's step 930** (the `note` names
the loader); the line numbers below are those.

**What to do:**

1.  In the `note`, after "the map object kinds", say: "the pages a script may open, and (step 947, design
    docs/designs/behaviour-pieces/DESIGN.md D9) the fields a place entry may add, `face` with its values (the first is the default)
    and `walk` with its keys (`wander`: a zone of the place's map that no encounter reads), and the cast's `wander` with its keys
    (`pause_ms`: [min, max], the pause between a wanderer's steps)." The rest of the note stays.
2.  After `"pages"`, add `"places": { "face": ["hero", "keep"], "walk": ["wander"] }` and `"cast": { "wander": ["pause_ms"] }`.

**Not changed:** `schema`, `commands`, `conditions`, `triggers`, `objects`, `pages`.

Test: `node plans/v2-people/tests/step-940.mjs && node plans/v2-people/tests/step-941.mjs && node plans/v2-people/tests/step-942.mjs && node plans/v2-people/tests/step-943.mjs && node plans/v2-people/tests/step-944.mjs && node plans/v2-people/tests/step-945.mjs && node plans/v2-people/tests/step-946.mjs && node plans/v2-people/tests/step-947.mjs`

Reference:

```diff
--- a/core/schema.json
+++ b/core/schema.json
@@ -1,6 +1,6 @@
 {
  "schema": 1,
- "note": "What the engine understands, written once (design docs/designs/compiler-any-game/design.md, \"The schema file\"): the commands of a script with their needed and optional fields, the condition forms (named as core/cond.js parse names them: `chapter:<id>` is in-chapter), the trigger kinds, the map object kinds and the pages a script may open. The story compiler (tools/story/emit_engine.py, load_schema), the data checker (test/data-check.mjs) and the engine's loader (core/content.js through core/schema-check.js, step 929-931, design docs/designs/schema-check/DESIGN.md) read it. The engine still keeps its own lists (core/effects.js, main.js, core/story.js, core/tiled.js, core/cond.js): a card that adds a verb adds its line here by hand.",
+ "note": "What the engine understands, written once (design docs/designs/compiler-any-game/design.md, \"The schema file\"): the commands of a script with their needed and optional fields, the condition forms (named as core/cond.js parse names them: `chapter:<id>` is in-chapter), the trigger kinds, the map object kinds, the pages a script may open, and (step 947, design docs/designs/behaviour-pieces/DESIGN.md D9) the fields a place entry may add, `face` with its values (the first is the default) and `walk` with its keys (`wander`: a zone of the place's map that no encounter reads), and the cast's `wander` with its keys (`pause_ms`: [min, max], the pause between a wanderer's steps). The story compiler (tools/story/emit_engine.py, load_schema), the data checker (test/data-check.mjs) and the engine's loader (core/content.js through core/schema-check.js, step 929-931, design docs/designs/schema-check/DESIGN.md) read it. The engine still keeps its own lists (core/effects.js, main.js, core/story.js, core/tiled.js, core/cond.js): a card that adds a verb adds its line here by hand.",
  "commands": {
   "say":       { "needs": ["say"], "may": ["who", "mood"] },
   "choice":    { "needs": ["choice"], "may": ["ask", "who", "mood"] },
@@ -30,5 +30,7 @@
  "conditions": ["flag", "done", "active", "stage", "chapter", "in-chapter", "not", "has", "used", "armed", "gold", "hurt"],
  "triggers": ["enter", "wear", "win", "level", "hurt"],
  "objects": ["door", "exit", "block", "zone", "spot", "counter"],
- "pages": ["shop", "book", "loot"]
+ "pages": ["shop", "book", "loot"],
+ "places": { "face": ["hero", "keep"], "walk": ["wander"] },
+ "cast": { "wander": ["pause_ms"] }
 }
```
