# Step 876: systems/hint.js, the arrow for anything near Rowan

Change `systems/hint.js` only.

The author, 29 Nov: "Yellow arrows should appear as you walk close to something, not just standing directly there."

Replace part 3 of `update()` (from `// 3. The target` up to, not including, `if (top == null) { hide(); return; }`) so the target is:
1. the faced cell, when it holds a person (not Rowan) or a thing with something to say now, or else is a counter cell with no actor on
   it (as today);
2. else, for each distance d = 1, 2, ... up to `L.near` (`engine.content.layouts.hint.near`; 1 when it is not given), counted in steps
   (|dx| + |dy|): first the first cell at distance d holding a person (not Rowan) or a thing with something to say now; else the first
   cell at distance d that is a door of the map whose `to` names a map in `engine.content.game.maps`.
   At d = 1 the cells go up, right, down, left (and for doors the faced cell first, as today); further out, row by row from the top
   (dy from -d to d), and in a row left before right.
Tops are unchanged: a person `ty * TILE + TILE + L.person_dy`; a thing, a counter or a door `ty * TILE + L.thing_dy`. No target: `hide()`.
With `near` not given the arrow behaves exactly as today.

This is the reference (a diff against today's file):

```diff
--- /home/moralec/Work/CinderKing/game-v2/systems/hint.js	2026-11-28 21:07:51.531032078 +0100
+++ systems/hint.js	2026-11-29 14:36:17.948335826 +0100
@@ -24,7 +24,8 @@
     const p = engine.actors.where('rowan');
     if (!p) { hide(); return; }
 
-    // 3. The target: the faced cell, then the cells around Rowan, then a door into a room (step 864)
+    // 3. The target (steps 864, 876): the faced cell; then, nearest first out to L.near steps (1 when not given), a person or a
+    //    thing with something to say now, then a door into a room, at each distance
     const step = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
     const m = engine.map.current();
     const T = engine.config.TILE;
@@ -37,22 +38,34 @@
       }
       return null;
     };
+    const rooms = engine.content.game.maps;
+    const doors = Object.values(m.doors || {});
+    const doorTop = (x, y) => (doors.some((d) => d.x === x && d.y === y && d.to && rooms.includes(d.to.split('#')[0])) ? y * T + L.thing_dy : null);
+    // the cells d steps from Rowan: at 1, up, right, down, left; further out, row by row from the top, left to right
+    const ring = (d) => {
+      if (d === 1) return Object.values(step);
+      const out = [];
+      for (let dy = -d; dy <= d; dy++) {
+        const r = d - Math.abs(dy);
+        for (const dx of r ? [-r, r] : [0]) out.push([dx, dy]);
+      }
+      return out;
+    };
     const [fdx, fdy] = step[p.facing] || [0, 0];
     let tx = p.x + fdx, ty = p.y + fdy;
     let top = usable(tx, ty);
     if (top == null && !engine.actors.at(tx, ty) && counterAt(m, tx, ty)) top = ty * T + L.thing_dy;
-    if (top == null) {
-      for (const [dx, dy] of Object.values(step)) {
+    const near = L.near || 1;
+    for (let d = 1; d <= near && top == null; d++) {
+      const cells = ring(d);
+      for (const [dx, dy] of cells) {
         const t2 = usable(p.x + dx, p.y + dy);
         if (t2 != null) { tx = p.x + dx; ty = p.y + dy; top = t2; break; }
       }
-    }
-    if (top == null) {
-      const rooms = engine.content.game.maps;
-      const doors = Object.values(m.doors || {});
-      for (const [dx, dy] of [[fdx, fdy], ...Object.values(step)]) {
-        const d = doors.find((d) => d.x === p.x + dx && d.y === p.y + dy && d.to && rooms.includes(d.to.split('#')[0]));
-        if (d) { tx = d.x; ty = d.y; top = ty * T + L.thing_dy; break; }
+      if (top != null) break;
+      for (const [dx, dy] of d === 1 ? [[fdx, fdy], ...cells] : cells) {
+        const t2 = doorTop(p.x + dx, p.y + dy);
+        if (t2 != null) { tx = p.x + dx; ty = p.y + dy; top = t2; break; }
       }
     }
     if (top == null) { hide(); return; }
```
