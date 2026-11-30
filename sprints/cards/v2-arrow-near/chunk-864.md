# Step 864: systems/hint.js, the arrow for anything beside Rowan, and for doors into rooms

Change `systems/hint.js` only.

The author, 28 Nov: the arrow "only activate[s] if you stand right in the right position. [It] should activate once you step on any
square adjacent to it"; "Doors should also have the yellow arrow (the ones that have a room inside)"; and an arrow over a thing that
has nothing to do is wrong.

Replace parts 3 and 4 of `update()` (from `// 3. Faced cell` up to, not including, `// 5. Bob`) so the arrow's target is, in order:
1. the faced cell, when it holds a person (not Rowan) or a thing with something to say now, or else is a counter cell with no actor on it;
2. else the first of the cells up, right, down, left of Rowan holding such a person or thing;
3. else the first of the faced cell, then up, right, down, left, that is a door of the map (`engine.map.current().doors`, an object of
   `{x, y, to}`) whose `to` (`"map#spot"`) names a map listed in `engine.content.game.maps`; drawn like a thing.
"A thing with something to say now" is `entryFor(thingData, engine.state, engine.content.pack.quests)` not null, where thingData is
`engine.content.pack.things.find((k) => k.id === o.id)`; import `entryFor` from `'../core/story.js'`.
Tops are unchanged: a person `ty * TILE + TILE + L.person_dy`; a thing, a counter or a door `ty * TILE + L.thing_dy`. No target: `hide()`.

This is the reference (a diff against today's file):

```diff
--- /home/moralec/Work/CinderKing/game-v2/systems/hint.js	2026-11-28 15:00:30.397121593 +0100
+++ /tmp/claude-1000/-home-moralec-Work-CinderKing/571296d7-a4ac-4d8f-861b-58e527e637f6/scratchpad/h864/systems/hint.js	2026-11-28 19:58:06.030510576 +0100
@@ -1,4 +1,5 @@
 import { counterAt } from '../core/tiled.js';
+import { entryFor } from '../core/story.js';
 
 export function createHint(engine) {
   const L = engine.content.layouts.hint;
@@ -23,29 +24,38 @@
     const p = engine.actors.where('rowan');
     if (!p) { hide(); return; }
 
-    // 3. Faced cell
-    let tx = p.x, ty = p.y;
-    if (p.facing === 'up') ty -= 1;
-    else if (p.facing === 'down') ty += 1;
-    else if (p.facing === 'left') tx -= 1;
-    else if (p.facing === 'right') tx += 1;
-
-    // 4. Check what's at the faced cell
-    const o = engine.actors.at(tx, ty);
-    let top;
-    if (o && o.kind === 'person' && o.id !== 'rowan') {
-      // person: above the head
-      top = ty * engine.config.TILE + engine.config.TILE + L.person_dy;
-    } else if (o && o.kind === 'thing') {
-      // thing: at cell top + thing_dy
-      top = ty * engine.config.TILE + L.thing_dy;
-    } else if (counterAt(engine.map.current(), tx, ty)) {
-      // counter cell (even if someone stands on it, as long as it's not a person/thing target)
-      top = ty * engine.config.TILE + L.thing_dy;
-    } else {
-      hide();
-      return;
+    // 3. The target: the faced cell, then the cells around Rowan, then a door into a room (step 864)
+    const step = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
+    const m = engine.map.current();
+    const T = engine.config.TILE;
+    const usable = (x, y) => {
+      const o = engine.actors.at(x, y);
+      if (o && o.kind === 'person' && o.id !== 'rowan') return y * T + T + L.person_dy;
+      if (o && o.kind === 'thing') {
+        const t = engine.content.pack.things.find((k) => k.id === o.id);
+        return t && entryFor(t, engine.state, engine.content.pack.quests) ? y * T + L.thing_dy : null;
+      }
+      return null;
+    };
+    const [fdx, fdy] = step[p.facing] || [0, 0];
+    let tx = p.x + fdx, ty = p.y + fdy;
+    let top = usable(tx, ty);
+    if (top == null && !engine.actors.at(tx, ty) && counterAt(m, tx, ty)) top = ty * T + L.thing_dy;
+    if (top == null) {
+      for (const [dx, dy] of Object.values(step)) {
+        const t2 = usable(p.x + dx, p.y + dy);
+        if (t2 != null) { tx = p.x + dx; ty = p.y + dy; top = t2; break; }
+      }
+    }
+    if (top == null) {
+      const rooms = engine.content.game.maps;
+      const doors = Object.values(m.doors || {});
+      for (const [dx, dy] of [[fdx, fdy], ...Object.values(step)]) {
+        const d = doors.find((d) => d.x === p.x + dx && d.y === p.y + dy && d.to && rooms.includes(d.to.split('#')[0]));
+        if (d) { tx = d.x; ty = d.y; top = ty * T + L.thing_dy; break; }
+      }
     }
+    if (top == null) { hide(); return; }
 
     // 5. Bob
     const bob = Math.floor(engine.clock.now() / L.bob_ms) % 2 ? L.bob : 0;
```

## Test

`node plans/v2-arrow-near/tests/step-864.mjs` (from the build folder; real game in headless Chromium). Exit 0 = pass.
