# Step 891: systems/walk.js, A acts on what the arrow points at (doors too)

Change `systems/walk.js` only.

**Why:** the author, 29 Nov: "if the yellow arrow appears you should be able to interact with things from that location. Entering a
house should also be acceptable with A".

**What changes in the A branch of `press`:**
- The target is `reachTarget(engine)` (step 890, imported with `facingToward` from `./reach.js`). Null: nothing happens.
- A door (`kind: 'door'`): Rowan faces it (`facingToward`), then `throughDoor(map, name, stepDir)` (below): `stepDir` is that facing
  when the door is next to him in a straight line (|dx| + |dy| === 1), else null (he goes in without a step).
- Anything else: Rowan turns toward it when he is not already facing that way (`engine.actors.face('rowan', way)`), then:
  - a counter: the keeper is found exactly as today (the counter run holding the faced cell);
  - a person or a thing: `engine.actors.at(target.x, target.y)`, then the person's talk or the thing's entry exactly as today.
  The old "nothing faced: a person or a thing beside him" search (step 865) goes: reachTarget covers it.
- A new helper inside `createWalk`, `throughDoor(m, doorName, stepDir)`: the door's lock line (`lockFor(pack, map#door, state,
  !d.to)`) said as today; else, when the door has a `to`, a step in `stepDir` (when given) and `enter(d.to, m.id)`. Walking into a
  door keeps its own code as it is.

Keep the uncommitted `resumed` hook on the walk mode (the `mode:` line near the end) as it is in the working tree.
Rules (steps 602, 695, 806, 823, 831): named exports only; no Phaser, window or document; no step time in code.

Test: `node plans/v2-reach/tests/step-891.mjs`

Reference (after step 890):

```diff
--- a/systems/walk.js
+++ b/systems/walk.js
@@ -4,6 +4,7 @@
 import { derive } from '../core/hero.js';
 import { doorAt, exitAt, zonesAt, counterAt } from '../core/tiled.js';
 import { resolve } from '../core/content.js';
+import { reachTarget, facingToward } from './reach.js';
 import { setAt, markUsed, turn, setTurn, markAsked } from '../core/state.js';
 
 /**
@@ -30,6 +31,21 @@
     try { await engine.actors.step('rowan', dir, t); return true; } finally { stepping = false; }
   };
 
+  // Through a door (steps 891, 892): its lock line, or, when it leads somewhere, a step onto it (`stepDir`, when he stands next to it
+  // in a straight line) and in. Walking into a door, A on a door and walking into the wall beside one all come here.
+  const throughDoor = async (m, doorName, stepDir) => {
+    const d = m.doors[doorName];
+    const line = lockFor(engine.content.pack, m.id + '#' + doorName, engine.state, !d.to);
+    if (line) {
+      await engine.runner.run([{ say: [line] }]);
+      return;
+    }
+    if (d.to) {
+      if (stepDir) await stepRowan(stepDir);
+      await enter(d.to, m.id);
+    }
+  };
+
   // Refresh function defined outside the return object so `enter` can call it.
   const refresh = async () => {
     const pack = engine.content.pack;
@@ -172,21 +188,36 @@
       return;
     }
 
-    // A on a thing: run its first true entry (step 601).
+    // A on what the yellow arrow points at (step 890: systems/reach.js): a person, a thing with something to say (its first true entry,
+    // step 601), a counter's keeper, or a door into a room (step 891).
     if (action === 'a') {
       _busy = true;
       try {
         const rowan = engine.actors.where('rowan');
         if (!rowan) return;
-        const dx = { left: -1, right: 1, up: 0, down: 0 }[rowan.facing];
-        const dy = { up: -1, down: 1, left: 0, right: 0 }[rowan.facing];
+        const target = reachTarget(engine);
+        if (!target) return;
+        // A door: through it as walking into it would (its lock line, else in); a door next to him in a straight line is stepped onto
+        if (target.kind === 'door') {
+          const way = facingToward(rowan, target.x, target.y);
+          const m = engine.map.current();
+          const next = Math.abs(target.x - rowan.x) + Math.abs(target.y - rowan.y) === 1;
+          engine.actors.face('rowan', way);
+          await throughDoor(m, target.name, next ? way : null);
+          return;
+        }
+        // He turns toward it (two cells off or on a diagonal: the larger axis)
+        const way = facingToward(rowan, target.x, target.y);
+        if (way !== rowan.facing) engine.actors.face('rowan', way);
+        const dx = { left: -1, right: 1, up: 0, down: 0 }[way];
+        const dy = { up: -1, down: 1, left: 0, right: 0 }[way];
         const tx = rowan.x + dx;
         const ty = rowan.y + dy;
-        let o = engine.actors.at(tx, ty);
+        let o = target.kind === 'counter' ? null : engine.actors.at(target.x, target.y);
         // Nothing on a counter cell: the person behind that counter anywhere along it is talked to (A2, 27 Nov: "anywhere standing
         // next to the bar"). The counter is the connected run of counter cells holding the faced cell; the keeper stands on a cell next
         // to the run on its far side (a run cell + Rowan's facing, not itself a counter cell); of several, the nearest to the faced cell.
-        if (!o && counterAt(engine.map.current(), tx, ty)) {
+        if (target.kind === 'counter') {
           const m = engine.map.current();
           const run = new Set([`${tx},${ty}`]);
           const todo = [[tx, ty]];
@@ -207,20 +238,6 @@
           }
           if (best) o = best;
         }
-        // Nothing faced: a person or a thing with something to say beside him; he turns to it (step 865)
-        if (!o && !counterAt(engine.map.current(), tx, ty)) {
-          for (const [d, [ax, ay]] of [['up', [0, -1]], ['right', [1, 0]], ['down', [0, 1]], ['left', [-1, 0]]]) {
-            const n = engine.actors.at(rowan.x + ax, rowan.y + ay);
-            if (!n || n.id === 'rowan') continue;
-            if (n.kind === 'thing') {
-              const t = engine.content.pack.things.find((k) => k.id === n.id);
-              if (!t || !entryFor(t, engine.state, engine.content.pack.quests)) continue;
-            } else if (n.kind !== 'person') continue;
-            engine.actors.face('rowan', d);
-            o = n;
-            break;
-          }
-        }
         if (!o) return;
         if (o.kind === 'person') {
           // A on a person: run their talk
```
