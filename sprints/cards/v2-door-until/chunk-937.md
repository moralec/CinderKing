# Step 937: core/passage.js (new): one answer from the story pack and the map for a door, an exit or a block

Create `core/passage.js`. No other file changes.

**Why:** from step 936 two sources can shut one way: the story pack (`locks` for doors, `gates` for exits and blocks, read by
`core/story.js`) and the map object's own `until` and `shut`. Design door-conditions D3, D4 and D12 (approved 1 Dec) give one rule,
in one place: the pack answers first, then the map, and the way opens only when both let it. A map way that is shut with no `shut`
line is solid and silent (Solarus's door with no `cannot_open_dialog`); a closed pack gate with neither `line` nor `do` keeps
letting the hero through, as today. The walk calls this file from step 939.

**What to do:**

1.  The file starts with a comment: what it is (step 937), the design's D3, D4, D12, what it copies (Solarus's door
    `opening_condition` and `cannot_open_dialog`, Tuxemon's map-object conditions checked again every time), and that it is pure.
    It imports `cond` from `./cond.js` and `lockFor`, `gateAt`, `closedBlocks` from `./story.js`.
2.  Move here, unchanged, the two helpers `gateDoes` and `gateSteps` of `systems/walk.js` (lines 10-16 there, with their comment);
    step 939 deletes them from the walk.
3.  `wayOf(map, kind, name)` (not exported): `kind` is `door`, `exit` or `block` (`map.doors`, `map.exits`, `map.blocks`); an unknown
    kind or a missing object throws, naming the map, the kind and the name.
4.  `shutSteps(content, id)` (not exported): `[]` when `id` is null; else `[{ say: [content.texts.shut[id]] }]`; an id with no line
    there throws `data/texts.json: shut has no line "<id>"`.
5.  `export function shutBy(map, kind, name, state, content)`: `null` when the way lets the hero through, else `{ steps, refresh }`.
    -   door: `lockFor(content.pack, map.id + '#' + name, state, !obj.to)`; a line is `{ steps: [{ say: [line] }], refresh: false }`.
    -   exit, block: `gateAt(content.pack, map.id, name, state)`; when `gateDoes(g)`, `{ steps: gateSteps(g), refresh: <g has a do> }`.
    -   then, for all three: `obj.until` set and `cond(obj.until, state, pack.quests)` false is `{ steps: shutSteps(content, obj.shut),
        refresh: false }`.
    -   else `null`.
6.  `export function closedOn(map, state, content)`: `closedBlocks(content.pack, map.id, state)`, then each block of `map.blocks`, in
    map order, not already listed, whose `until` is set and false.
7.  `export function exitTo(map, name, content)`: the `to` of the pack's first gate with `map === map.id` and `exit === name` when it
    has one, else the exit's own `to`; neither is `throw new Error('exit leads nowhere: "' + map.id + '#' + name + '"')` (the walk's
    words today).
8.  `content.pack` may be missing (`|| {}`). Named exports only; no drawing, no `window`, no game name.

**Not changed:** `core/story.js` (its locks, gates and their tests stay as they are); `core/cond.js`.

Test: `node plans/v2-door-until/tests/step-936.mjs && node plans/v2-door-until/tests/step-937.mjs`

Reference:

```diff
--- /dev/null
+++ b/core/passage.js
@@ -0,0 +1,90 @@
+/** core/passage.js – whether a door, an exit or a block lets the hero through, and what is said when it does not (step 937). */
+
+// Design door-conditions D3, D4, D12. Two sources answer for one way: the story pack first (its locks and gates, core/story.js,
+// unchanged), then the map object's own `until` and `shut` (core/tiled.js, step 936; after Solarus's door `opening_condition` and
+// `cannot_open_dialog`, and Tuxemon's map-object conditions, checked again every time). The way opens only when both let it.
+// Pure: it reads only what it is given, and the walk (systems/walk.js) runs the steps it gives back.
+
+import { cond } from './cond.js';
+import { lockFor, gateAt, closedBlocks } from './story.js';
+
+// A closed gate answers with its `do` when it has some, else its line, said by its `who` when it names one (card V2GD). A closed
+// gate with neither answers nothing, and the hero goes through, as before (design door-conditions D12).
+const gateDoes = (g) => !!g && ((Array.isArray(g.do) && g.do.length > 0) || !!g.line);
+const gateSteps = (g) => (Array.isArray(g.do) && g.do.length > 0)
+  ? g.do
+  : [g.who ? { say: [g.line], who: g.who, mood: g.mood ?? null } : { say: [g.line] }];
+
+const KINDS = { door: 'doors', exit: 'exits', block: 'blocks' };
+
+/** The map object of that kind and name; throws naming both when the map has none. */
+function wayOf(map, kind, name) {
+  const key = KINDS[kind];
+  if (!key) throw new Error('unknown way kind "' + kind + '" (door, exit or block)');
+  const obj = (map[key] || {})[name];
+  if (!obj) throw new Error('map "' + map.id + '" has no ' + kind + ' "' + name + '"');
+  return obj;
+}
+
+/**
+ * The steps that say a map way's `shut` line: [] when it has none (shut and silent, as Solarus's door with no
+ * `cannot_open_dialog`). The line comes from data/texts.json `shut`; a missing id throws, naming it.
+ */
+function shutSteps(content, id) {
+  if (!id) return [];
+  const lines = (content.texts && content.texts.shut) || {};
+  const line = lines[id];
+  if (typeof line !== 'string') throw new Error('data/texts.json: shut has no line "' + id + '"');
+  return [{ say: [line] }];
+}
+
+/**
+ * Whether the way `name` of `kind` ('door', 'exit' or 'block') on `map` is shut now.
+ * Returns null when it lets the hero through, else {steps, refresh}: the script steps to run (possibly []) and whether the blocks
+ * and people must be worked out again afterwards (a gate's `do` may set flags).
+ * The pack answers first: a door's lock line (core/story.js lockFor, with "no room" when the door has no `to`); an exit's or a
+ * block's first closed gate that has a line or a `do` (gateAt). Then the map object's `until`: false means shut, with its `shut`
+ * line when it has one.
+ */
+export function shutBy(map, kind, name, state, content) {
+  const obj = wayOf(map, kind, name);
+  const pack = content.pack || {};
+  if (kind === 'door') {
+    const line = lockFor(pack, map.id + '#' + name, state, !obj.to);
+    if (line) return { steps: [{ say: [line] }], refresh: false };
+  } else {
+    const g = gateAt(pack, map.id, name, state);
+    if (gateDoes(g)) {
+      const hasDo = Array.isArray(g.do) && g.do.length > 0;
+      return { steps: gateSteps(g), refresh: hasDo };
+    }
+  }
+  if (obj.until && !cond(obj.until, state, pack.quests)) return { steps: shutSteps(content, obj.shut), refresh: false };
+  return null;
+}
+
+/**
+ * The names of the map's blocks that are closed now, each once: the pack's closed gates' blocks first (closedBlocks, in pack
+ * order), then the map's blocks whose `until` is false, in map order.
+ */
+export function closedOn(map, state, content) {
+  const pack = content.pack || {};
+  const out = closedBlocks(pack, map.id, state);
+  for (const [name, b] of Object.entries(map.blocks || {})) {
+    if (out.includes(name)) continue;
+    if (b.until && !cond(b.until, state, pack.quests)) out.push(name);
+  }
+  return out;
+}
+
+/**
+ * Where the exit `name` leads: the `to` of the pack's first gate of that exit when it has one, else the exit's own `to`.
+ * Throws "exit leads nowhere" when neither gives one.
+ */
+export function exitTo(map, name, content) {
+  const exit = wayOf(map, 'exit', name);
+  const gate = ((content.pack || {}).gates || []).find((g) => g.map === map.id && g.exit === name);
+  const to = (gate && gate.to) || exit.to;
+  if (!to) throw new Error('exit leads nowhere: "' + map.id + '#' + name + '"');
+  return to;
+}
```
