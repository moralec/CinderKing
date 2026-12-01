# Step 939: systems/walk.js: doors, exits and blocks answer through core/passage.js

Change `systems/walk.js` only: its imports, the comment and helpers above `createWalk`, `throughDoor`, step 1 of `refresh`, and the
door, exit and block paths of `press`.

**Why:** design door-conditions D2, D3 (approved 1 Dec): from step 937 `core/passage.js` holds the one rule for whether a way lets the
hero through (the story's lock or gate first, then the map object's `until`), and what is said when it does not. The walk asks it
everywhere a way is met: walking into a door, A on a door (`throughDoor`, line 237), walking into the wall beside a door (step 892's
rule, `throughDoor`), walking into an exit or a block, and the blocks set when the map is worked out. The exit's destination comes
from `exitTo`: the story gate's `to`, else the exit's own.

**What to do:**

1.  The import from `../core/story.js` loses `gateAt`, `lockFor` and `closedBlocks`. Add, after the import from `../core/content.js`:
    `import { shutBy, closedOn, exitTo } from '../core/passage.js';`.
2.  Replace the comment and the two helpers `gateDoes` and `gateSteps` above `createWalk` (lines 10-16; they moved to
    `core/passage.js` in step 937) with a comment saying that `core/passage.js` decides (step 939, design door-conditions D3).
3.  `throughDoor`: in place of the lock lookup, `const shut = shutBy(m, 'door', doorName, engine.state, engine.content);` and when it is
    set, run its steps if there are any (`shut.steps.length > 0`), then return. Update its comment.
4.  `refresh`, step 1: `engine.map.setBlocks(closedOn(map, state, engine.content));`, with the comment saying the story's closed gates
    and the map's blocks whose `until` is false.
5.  `press`, "2. Door on the next cell?": the same as 3, with `state`.
6.  `press`, "3. Exit on the next cell?": `const closed = shutBy(m, 'exit', exitName, state, engine.content);` when set: run its steps
    if any, `await refresh()` when `closed.refresh`, return. Else `const to = exitTo(m, exitName, engine.content);`, step, and
    `enter(to, m.id)`.
7.  `press`, "4. Solid cell?", the block loop: `shutBy(m, 'block', bname, state, engine.content)`; when set, run its steps if any and
    refresh when `closed.refresh`; return as before.

**Not changed:** a door's `dir` rule; the beside-a-door search; stepping onto a door before going in; talk, things, counters, the
menu, running, encounters, triggers and `afterScript`; `enter`; the order of the press paths. With no map `until` anywhere (every
CinderKing map today), each way answers exactly as before: same line, same `do` and refresh, same destination, same error when an
exit leads nowhere.

Test: `node plans/v2-door-until/tests/step-936.mjs && node plans/v2-door-until/tests/step-937.mjs && node plans/v2-door-until/tests/step-938.mjs && node plans/v2-door-until/tests/step-939.mjs`

Reference:

```diff
--- a/systems/walk.js
+++ b/systems/walk.js
@@ -1,19 +1,16 @@
 /** systems/walk.js – the walking mode (step 540: enter, refresh, busy, mode). */
 
-import { placesOn, thingsOn, gateAt, lockFor, closedBlocks, patchesOn, lightFor, entryFor, talkFor, lineFor, repliesFor, encounterFor } from '../core/story.js';
+import { placesOn, thingsOn, patchesOn, lightFor, entryFor, talkFor, lineFor, repliesFor, encounterFor } from '../core/story.js';
 import { derive } from '../core/hero.js';
 import { doorAt, exitAt, zonesAt, counterAt } from '../core/tiled.js';
 import { resolve } from '../core/content.js';
+import { shutBy, closedOn, exitTo } from '../core/passage.js';
 import { reachTarget, facingToward } from './reach.js';
 import { setAt, markUsed, turn, setTurn, markAsked } from '../core/state.js';
 
-// What a closed gate does when Rowan steps at it (card V2GD, the author 30 Nov: the chapter's cover waits until Rowan leaves for the
-// graveyard): its `do` (script commands) when it has some, else its line, said by its `who` when it names one. A closed gate with
-// neither answers nothing (as before: the exit is then travelled).
-const gateDoes = (g) => !!g && ((Array.isArray(g.do) && g.do.length > 0) || !!g.line);
-const gateSteps = (g) => (Array.isArray(g.do) && g.do.length > 0)
-  ? g.do
-  : [g.who ? { say: [g.line], who: g.who, mood: g.mood ?? null } : { say: [g.line] }];
+// Whether a door, an exit or a block lets the hero through, and what is said when it does not, is core/passage.js's (step 939, design
+// door-conditions D3): the story's locks and gates first (a closed gate's `do`, else its line, said by its `who`), then the map
+// object's own `until` and `shut`. A shut way with no line is solid and silent; a closed gate with neither line nor `do` lets him by.
 
 /**
  * Create the walking mode object.
@@ -41,13 +38,14 @@
     try { await engine.actors.step(heroId(), dir, t); return true; } finally { stepping = false; }
   };
 
-  // Through a door (steps 891, 892): its lock line, or, when it leads somewhere, a step onto it (`stepDir`, when he stands next to it
-  // in a straight line) and in. Walking into a door, A on a door and walking into the wall beside one all come here.
+  // Through a door (steps 891, 892): when it is shut (step 939: its lock line, or its own `until`, with its `shut` line if any)
+  // nothing more; or, when it leads somewhere, a step onto it (`stepDir`, when he stands next to it in a straight line) and in.
+  // Walking into a door, A on a door and walking into the wall beside one all come here.
   const throughDoor = async (m, doorName, stepDir) => {
     const d = m.doors[doorName];
-    const line = lockFor(engine.content.pack, m.id + '#' + doorName, engine.state, !d.to);
-    if (line) {
-      await engine.runner.run([{ say: [line] }]);
+    const shut = shutBy(m, 'door', doorName, engine.state, engine.content);
+    if (shut) {
+      if (shut.steps.length > 0) await engine.runner.run(shut.steps);
       return;
     }
     if (d.to) {
@@ -63,8 +61,8 @@
     const map = engine.map.current();
     if (!map) return;
 
-    // 1. Set the solid blocks from closed gates.
-    engine.map.setBlocks(closedBlocks(pack, map.id, state));
+    // 1. Set the solid blocks: the story's closed gates, and the map's blocks whose `until` is false (step 939).
+    engine.map.setBlocks(closedOn(map, state, engine.content));
     // 1b. The map patches showing now (step 914: the east gate open once the road is)
     // (step 916) only where the map has patches: a test's stand-in map without setPatches walks on as before
     if (typeof engine.map.setPatches === 'function') await engine.map.setPatches(patchesOn(pack, map.id, state));
@@ -430,10 +428,10 @@
         const d = m.doors[doorName];
         // If door has a dir and it is not this arrow: nothing more.
         if (d.dir && d.dir !== dir) return;
-        // Ask the pack for a lock line (noRoom = !d.to).
-        const line = lockFor(pack, m.id + '#' + doorName, state, !d.to);
-        if (line) {
-          await engine.runner.run([{ say: [line] }]);
+        // Shut (step 939): the pack's lock line (noRoom = !d.to), or the door's own `until`, with its `shut` line if any.
+        const shut = shutBy(m, 'door', doorName, state, engine.content);
+        if (shut) {
+          if (shut.steps.length > 0) await engine.runner.run(shut.steps);
           return;
         }
         // Door has a to: step onto it, then travel.
@@ -448,20 +446,18 @@
       // 3. Exit on the next cell?
       const exitName = exitAt(m, tx, ty);
       if (exitName) {
-        const closed = gateAt(pack, m.id, exitName, state);
-        if (gateDoes(closed)) {
-          await engine.runner.run(gateSteps(closed));
+        // Shut (step 939): the story's gate, then the exit's own `until`.
+        const closed = shutBy(m, 'exit', exitName, state, engine.content);
+        if (closed) {
+          if (closed.steps.length > 0) await engine.runner.run(closed.steps);
           // a gate's `do` may set flags that open or close gates: work the blocks and people out again
-          if (Array.isArray(closed.do) && closed.do.length > 0) await refresh();
+          if (closed.refresh) await refresh();
           return;
         }
-        // Look up the gate to find the to target.
-        const gate = (pack.gates || []).find((g) => g.map === m.id && g.exit === exitName);
-        if (!gate || !gate.to) {
-          throw new Error('exit leads nowhere: "' + m.id + '#' + exitName + '"');
-        }
+        // Where it leads: the story's gate's `to`, else the exit's own (step 939); neither: "exit leads nowhere".
+        const to = exitTo(m, exitName, engine.content);
         await stepHero(dir);
-        await enter(gate.to, m.id);
+        await enter(to, m.id);
         return;
       }
 
@@ -482,10 +478,10 @@
         for (const bname of Object.keys(m.blocks)) {
           const cells = m.blocks[bname].cells;
           if (cells.some((c) => c.x === tx && c.y === ty)) {
-            const closed = gateAt(pack, m.id, bname, state);
-            if (gateDoes(closed)) {
-              await engine.runner.run(gateSteps(closed));
-              if (Array.isArray(closed.do) && closed.do.length > 0) await refresh();
+            const closed = shutBy(m, 'block', bname, state, engine.content);
+            if (closed) {
+              if (closed.steps.length > 0) await engine.runner.run(closed.steps);
+              if (closed.refresh) await refresh();
             }
             return;
           }
```
