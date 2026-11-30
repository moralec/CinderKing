# Step 906: core/story.js gateAt, and systems/walk.js: a closed gate runs its `do`

Change `core/story.js` and `systems/walk.js` only. Change nothing else.

**Why:** the author, 30 Nov: "The game still has the chapter 1 after receiving the mission, it should wait until he leaves the area to
the graveyard area. That is the milestone." Today the Chapter 1 cover plays at the end of Elder Maren's hand-over talk. The story will
move it onto Brindlemere's east exit: a gate there, closed until Rowan has left once, whose answer is the cover. Today a closed gate can
only say a line (`gateFor` returns the line; walk.js looks the gate up again by matching that line, to find its `who`).

**What to do:**
1. `core/story.js`: a new named export `gateAt(pack, mapId, exitOrBlock, state)`: the first gate on that map matching the exit or the
   block (by `exit` or `block`) whose `until` is false now (closed), as the gate object itself; `null` when none (or no `pack.gates`).
   An open gate lets the next gate of the same exit answer, exactly as `gateFor` does today. `gateFor` keeps its job (the first closed
   gate's line) through `gateAt`, and returns `null` for a closed gate with no line. `closedBlocks` is unchanged.
2. `systems/walk.js`: import `gateAt` in place of `gateFor`. Two small module-level helpers before `createWalk`'s comment:
   `gateDoes(g)`: true when `g` has a non-empty `do` list, or a `line`; `gateSteps(g)`: the `do` list when it has one, else
   `[{say: [g.line], who: g.who, mood: g.mood ?? null}]` when the gate names a `who`, else `[{say: [g.line]}]` (today's two forms).
3. The exit path (3. Exit on the next cell?) and the block path (inside 4. Solid cell?): take `const closed = gateAt(...)`; when
   `gateDoes(closed)`, run `engine.runner.run(gateSteps(closed))`, then, if the gate had a `do`, `await refresh()` (a `do` may set flags
   that open or close gates, or move people); then return as today. A closed gate with neither `do` nor `line` answers nothing, as
   today (the exit path then travels, the block path returns).

Nothing else changes: the line gates say exactly what they say today; `closedBlocks` (and so which cells are solid) is unchanged; a
gate with `do` and no `line` is valid. A gate's `do` is any list the runner already runs (say, cover, set-flag, ...).

Rules: named exports only; no Phaser, window or document in core/story.js or systems/walk.js.

Test: `node plans/v2-gate-do/tests/step-906.mjs`

Reference:

```diff
--- a/core/story.js
+++ b/core/story.js
@@ -150,26 +150,36 @@
 }
 
 /**
- * Return the line of the first gate on *mapId* matching *exitOrBlock*
- * (by `exit` or `block`) that is closed now.
- * A gate is closed while its `until` condition is false.
- * Returns `null` when there is no such gate, or when it is open.
+ * Return the first gate on *mapId* matching *exitOrBlock* (by `exit` or
+ * `block`) that is closed now, or `null`. A gate is closed while its
+ * `until` condition is false; an open gate lets the next gate of the same
+ * exit answer. A closed gate answers with its `do` (a list of script
+ * commands, e.g. a chapter's cover) when it has one, else with its `line`.
  */
-export function gateFor(pack, mapId, exitOrBlock, state) {
+export function gateAt(pack, mapId, exitOrBlock, state) {
   const gates = pack.gates;
   if (!gates) return null;
   for (const g of gates) {
     if (g.map !== mapId) continue;
     if (g.exit !== exitOrBlock && g.block !== exitOrBlock) continue;
-    // Gate found – check if it is closed (until condition is false)
-    if (!cond(g.until, state, pack.quests)) return g.line;
-    // An open gate lets the next gate of the same exit answer
-    continue;
+    if (!cond(g.until, state, pack.quests)) return g;
   }
   return null;
 }
 
 /**
+ * Return the line of the first gate on *mapId* matching *exitOrBlock*
+ * (by `exit` or `block`) that is closed now.
+ * A gate is closed while its `until` condition is false.
+ * Returns `null` when there is no such gate, when it is open, or when it
+ * has no line (a gate with only `do`).
+ */
+export function gateFor(pack, mapId, exitOrBlock, state) {
+  const g = gateAt(pack, mapId, exitOrBlock, state);
+  return g ? (g.line ?? null) : null;
+}
+
+/**
  * Return the block names of this map's gates that are closed now,
  * in pack order, each once. Gates with no `block` add nothing.
  */
--- a/systems/walk.js
+++ b/systems/walk.js
@@ -1,12 +1,20 @@
 /** systems/walk.js – the walking mode (step 540: enter, refresh, busy, mode). */
 
-import { placesOn, thingsOn, gateFor, lockFor, closedBlocks, lightFor, entryFor, talkFor, lineFor, repliesFor, encounterFor } from '../core/story.js';
+import { placesOn, thingsOn, gateAt, lockFor, closedBlocks, lightFor, entryFor, talkFor, lineFor, repliesFor, encounterFor } from '../core/story.js';
 import { derive } from '../core/hero.js';
 import { doorAt, exitAt, zonesAt, counterAt } from '../core/tiled.js';
 import { resolve } from '../core/content.js';
 import { reachTarget, facingToward } from './reach.js';
 import { setAt, markUsed, turn, setTurn, markAsked } from '../core/state.js';
 
+// What a closed gate does when Rowan steps at it (card V2GD, the author 30 Nov: the chapter's cover waits until Rowan leaves for the
+// graveyard): its `do` (script commands) when it has some, else its line, said by its `who` when it names one. A closed gate with
+// neither answers nothing (as before: the exit is then travelled).
+const gateDoes = (g) => !!g && ((Array.isArray(g.do) && g.do.length > 0) || !!g.line);
+const gateSteps = (g) => (Array.isArray(g.do) && g.do.length > 0)
+  ? g.do
+  : [g.who ? { say: [g.line], who: g.who, mood: g.mood ?? null } : { say: [g.line] }];
+
 /**
  * Create the walking mode object.
  * @param {object} engine – the engine object with map, actors, fx, content, state, runner.
@@ -415,10 +423,11 @@
       // 3. Exit on the next cell?
       const exitName = exitAt(m, tx, ty);
       if (exitName) {
-        const line = gateFor(pack, m.id, exitName, state);
-        if (line) {
-          const g = (pack.gates || []).find((x) => x.map === m.id && x.exit === exitName && x.line === line);
-          await engine.runner.run([g && g.who ? { say: [line], who: g.who, mood: g.mood ?? null } : { say: [line] }]);
+        const closed = gateAt(pack, m.id, exitName, state);
+        if (gateDoes(closed)) {
+          await engine.runner.run(gateSteps(closed));
+          // a gate's `do` may set flags that open or close gates: work the blocks and people out again
+          if (Array.isArray(closed.do) && closed.do.length > 0) await refresh();
           return;
         }
         // Look up the gate to find the to target.
@@ -448,10 +457,10 @@
         for (const bname of Object.keys(m.blocks)) {
           const cells = m.blocks[bname].cells;
           if (cells.some((c) => c.x === tx && c.y === ty)) {
-            const line = gateFor(pack, m.id, bname, state);
-            if (line) {
-              const g = (pack.gates || []).find((x) => x.map === m.id && x.block === bname && x.line === line);
-              await engine.runner.run([g && g.who ? { say: [line], who: g.who, mood: g.mood ?? null } : { say: [line] }]);
+            const closed = gateAt(pack, m.id, bname, state);
+            if (gateDoes(closed)) {
+              await engine.runner.run(gateSteps(closed));
+              if (Array.isArray(closed.do) && closed.do.length > 0) await refresh();
             }
             return;
           }
```
