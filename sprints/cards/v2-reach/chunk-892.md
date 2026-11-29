# Step 892: systems/walk.js, a door can be walked into from beside it

Change `systems/walk.js` only.

**Why:** the author, 29 Nov: "Lets make the entrances to the houses wider, so you can enter if you are at n, n-1 or n+1 on the x axis".

**What changes:** in `press`, at "4. Solid cell?", before the block gates: when the cell Rowan walks into is solid, look at its two
neighbours across the way (left and right of it when he walks up or down; above and below it when he walks left or right). The first
that is a door (`doorAt`) whose `dir` is unset or is this arrow: `throughDoor(m, name, null)` (step 891's helper: its lock line, or in
without a step) and stop. No such door: the block gates and the rest as today.

Rules as step 891.

Test: `node plans/v2-reach/tests/step-892.mjs`

Reference (after step 891):

```diff
--- a/systems/walk.js
+++ b/systems/walk.js
@@ -433,6 +433,17 @@
 
       // 4. Solid cell? Block gates answer.
       if (engine.map.solid(tx, ty)) {
+        // Beside a door (step 892, the author 29 Nov: "you can enter if you are at n, n-1 or n+1"): the wall in front of Rowan has a
+        // door one cell to its side, and that door opens this way (its dir, or none): as if he stood in front of it (in, or its lock line).
+        const side = dx === 0 ? [[tx - 1, ty], [tx + 1, ty]] : [[tx, ty - 1], [tx, ty + 1]];
+        for (const [sx, sy] of side) {
+          const name = doorAt(m, sx, sy);
+          if (!name) continue;
+          const d = m.doors[name];
+          if (d.dir && d.dir !== dir) continue;
+          await throughDoor(m, name, null);
+          return;
+        }
         // Check if the cell is inside a block whose gate is closed.
         for (const bname of Object.keys(m.blocks)) {
           const cells = m.blocks[bname].cells;
```
