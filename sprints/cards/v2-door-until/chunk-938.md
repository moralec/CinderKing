# Step 938: core/content.js: loadMap checks the map's shut ids and an exit's to against its gate

Change `core/content.js` only: the function `loadMap`, after the check that the map's id is the one asked for.

**Why:** design door-conditions D5 (approved 1 Dec): a broken way must stop the game when its map is added, not the first time the
hero walks into it. `loadMap` has the content (`content.texts`, `content.pack`), which `parseMap` (step 936) does not.

**What to do:** after `// Validate id matches` and its `if`, before `// Resolve image paths relative to data/maps/`, add, with a comment
(step 938, design door-conditions D5):

1.  For each door, exit and block of the map: a `shut` that is not a string key of `content.texts.shut` (no `shut` at all counts as
    none) is `throw ContentError(`${path}: ${kind} "${name}" has shut "${obj.shut}", not a line of data/texts.json shut`, path,
    'shut')`.
2.  For each exit with its own `to`: the pack's first gate with `map === id` and `exit === name`; when that gate has a `to` and it is
    not the exit's, `throw ContentError(`${path}: exit "${name}" has to "${exit.to}", but the story's gate sends it to
    "${gate.to}"`, path, 'to')`.

**Not changed:** the rest of `loadMap` (the cache, the `game.maps` check, the read, the parse, the id check, the picture paths);
`loadContent`, `_mergePacks` and card V2SC's schema check; `resolve`. A map with no `shut` and no exit `to` loads exactly as before.

Test: `node plans/v2-door-until/tests/step-936.mjs && node plans/v2-door-until/tests/step-937.mjs && node plans/v2-door-until/tests/step-938.mjs`

Reference:

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -323,6 +323,25 @@
     throw ContentError(`${path}: id is "${map.id}", not "${id}"`, path, 'id');
   }
 
+  // The map's ways (step 938, design door-conditions D5): every `shut` id is a line of data/texts.json `shut`, and an exit's own
+  // `to` agrees with the pack gate's `to` for that exit when both give one; so a broken way stops here, not at the first walk.
+  const shutLines = (content.texts && content.texts.shut) || {};
+  for (const [kind, key] of [['door', 'doors'], ['exit', 'exits'], ['block', 'blocks']]) {
+    for (const [name, obj] of Object.entries(map[key] || {})) {
+      if (obj.shut && typeof shutLines[obj.shut] !== 'string') {
+        throw ContentError(`${path}: ${kind} "${name}" has shut "${obj.shut}", not a line of data/texts.json shut`, path, 'shut');
+      }
+    }
+  }
+  const gates = (content.pack && content.pack.gates) || [];
+  for (const [name, exit] of Object.entries(map.exits || {})) {
+    if (!exit.to) continue;
+    const gate = gates.find((g) => g.map === id && g.exit === name);
+    if (gate && gate.to && gate.to !== exit.to) {
+      throw ContentError(`${path}: exit "${name}" has to "${exit.to}", but the story's gate sends it to "${gate.to}"`, path, 'to');
+    }
+  }
+
   // Resolve image paths relative to data/maps/
   if (map.ground) {
     map.ground = resolvePath(map.ground);
```
