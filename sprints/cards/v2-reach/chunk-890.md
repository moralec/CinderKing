# Step 890: systems/reach.js, the one target; systems/hint.js draws from it

New file `systems/reach.js`; change `systems/hint.js`. Change nothing else.

**Why:** the author, 29 Nov: "if the yellow arrow appears you should be able to interact with things from that location". Today the
arrow (systems/hint.js) and A (systems/walk.js) each choose a target their own way, so the arrow can point at something A cannot
use. The arrow's choice moves into one function that both use (A in step 891).

**`systems/reach.js` exports:**
- `reachTarget(engine)`: exactly the choice systems/hint.js makes today (steps 864, 876):
  1. the faced cell: a person (not Rowan) or a thing with something to say now (core/story.js `entryFor`); else, with no one on it,
     a counter cell (core/tiled.js `counterAt`);
  2. then for each distance d = 1 .. near (`layouts.hint.near`, 1 when not given), counted in steps (|dx| + |dy|): first a person or
     a live thing at distance d, then a door into a room at distance d (a door whose `to` map is in `content.game.maps`). At d = 1
     the cells go up, right, down, left (for a door, the faced cell first); further out, row by row from the top, left to right.
  Returns `{kind: 'person' | 'thing', id, x, y}`, `{kind: 'counter', x, y}`, `{kind: 'door', name, x, y}` or `null`.
  Guards: no Rowan or no map: null; `content.game`, `content.layouts.hint`, `map.doors` may be missing (the walk's test fixtures).
- `facingToward(from, x, y)`: `from` is `{x, y, facing}`. The larger axis (dx > 0 right, dx < 0 left, dy > 0 down, dy < 0 up);
  the same cell: `from.facing`; on an exact diagonal, `from.facing` if it is one of the two, else the vertical one.

**`systems/hint.js`:** step 3 (the target) becomes `reachTarget(engine)`: null hides the arrow; otherwise the arrow's column is the
target's x, and its top is `y * TILE + TILE + L.person_dy` for a person, `y * TILE + L.thing_dy` for anything else (as today). Its own
`usable`, `doorTop` and `ring` go, and with them its imports of `counterAt` and `entryFor`; it imports `reachTarget` from
`./reach.js`. Steps 1, 2 and 5 on are unchanged.

Rules: named exports only; no Phaser, window or document; pure engine code (reads the engine object only).

Test: `node plans/v2-reach/tests/step-890.mjs`

Reference:

```diff
--- a/systems/hint.js
+++ b/systems/hint.js
@@ -1,5 +1,4 @@
-import { counterAt } from '../core/tiled.js';
-import { entryFor } from '../core/story.js';
+import { reachTarget } from './reach.js';
 
 export function createHint(engine) {
   const L = engine.content.layouts.hint;
@@ -24,51 +23,12 @@
     const p = engine.actors.where('rowan');
     if (!p) { hide(); return; }
 
-    // 3. The target (steps 864, 876): the faced cell; then, nearest first out to L.near steps (1 when not given), a person or a
-    //    thing with something to say now, then a door into a room, at each distance
-    const step = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
-    const m = engine.map.current();
+    // 3. The target (steps 864, 876, 890): the one thing Rowan can reach (systems/reach.js), which A acts on too
+    const target = reachTarget(engine);
+    if (!target) { hide(); return; }
     const T = engine.config.TILE;
-    const usable = (x, y) => {
-      const o = engine.actors.at(x, y);
-      if (o && o.kind === 'person' && o.id !== 'rowan') return y * T + T + L.person_dy;
-      if (o && o.kind === 'thing') {
-        const t = engine.content.pack.things.find((k) => k.id === o.id);
-        return t && entryFor(t, engine.state, engine.content.pack.quests) ? y * T + L.thing_dy : null;
-      }
-      return null;
-    };
-    const rooms = engine.content.game.maps;
-    const doors = Object.values(m.doors || {});
-    const doorTop = (x, y) => (doors.some((d) => d.x === x && d.y === y && d.to && rooms.includes(d.to.split('#')[0])) ? y * T + L.thing_dy : null);
-    // the cells d steps from Rowan: at 1, up, right, down, left; further out, row by row from the top, left to right
-    const ring = (d) => {
-      if (d === 1) return Object.values(step);
-      const out = [];
-      for (let dy = -d; dy <= d; dy++) {
-        const r = d - Math.abs(dy);
-        for (const dx of r ? [-r, r] : [0]) out.push([dx, dy]);
-      }
-      return out;
-    };
-    const [fdx, fdy] = step[p.facing] || [0, 0];
-    let tx = p.x + fdx, ty = p.y + fdy;
-    let top = usable(tx, ty);
-    if (top == null && !engine.actors.at(tx, ty) && counterAt(m, tx, ty)) top = ty * T + L.thing_dy;
-    const near = L.near || 1;
-    for (let d = 1; d <= near && top == null; d++) {
-      const cells = ring(d);
-      for (const [dx, dy] of cells) {
-        const t2 = usable(p.x + dx, p.y + dy);
-        if (t2 != null) { tx = p.x + dx; ty = p.y + dy; top = t2; break; }
-      }
-      if (top != null) break;
-      for (const [dx, dy] of d === 1 ? [[fdx, fdy], ...cells] : cells) {
-        const t2 = doorTop(p.x + dx, p.y + dy);
-        if (t2 != null) { tx = p.x + dx; ty = p.y + dy; top = t2; break; }
-      }
-    }
-    if (top == null) { hide(); return; }
+    const tx = target.x, ty = target.y;
+    const top = target.kind === 'person' ? ty * T + T + L.person_dy : ty * T + L.thing_dy;
 
     // 5. Bob
     const bob = Math.floor(engine.clock.now() / L.bob_ms) % 2 ? L.bob : 0;
--- /dev/null
+++ b/systems/reach.js
@@ -0,0 +1,78 @@
+// systems/reach.js — what Rowan can reach from where he stands (step 890): the one target the yellow arrow points at (systems/hint.js)
+// and A acts on (systems/walk.js). The author, 29 Nov: "if the yellow arrow appears you should be able to interact with things from
+// that location".
+// reachTarget(engine), in order: the faced cell (a person, a thing with something to say now, or a counter with no one on it); then
+// for each distance d = 1 .. near (layouts.hint.near, 1 when not given), counted in steps (|dx| + |dy|): first a person (not Rowan) or a
+// thing with something to say now at distance d, then a door into a room at distance d. At d = 1 the cells go up, right, down, left
+// (for a door, the faced cell first); further out, row by row from the top, left to right.
+// Returns {kind: 'person' | 'thing' | 'counter' | 'door', x, y, id (person, thing), name (door)} or null.
+// facingToward(from, x, y): the way Rowan turns to face a cell: the larger axis; on a diagonal he keeps his facing when it points
+// along one of the two, else up or down. Named exports only. Pure engine code: reads the engine object only.
+import { counterAt } from '../core/tiled.js';
+import { entryFor } from '../core/story.js';
+
+const STEP = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
+
+// the cells d steps from Rowan: at 1, up, right, down, left; further out, row by row from the top, left to right
+function ring(d) {
+  if (d === 1) return Object.values(STEP);
+  const out = [];
+  for (let dy = -d; dy <= d; dy++) {
+    const r = d - Math.abs(dy);
+    for (const dx of r ? [-r, r] : [0]) out.push([dx, dy]);
+  }
+  return out;
+}
+
+/** The one thing Rowan can reach now, or null. */
+export function reachTarget(engine) {
+  const p = engine.actors.where('rowan');
+  const m = engine.map.current();
+  if (!p || !m) return null;
+  const C = engine.content;
+  const pack = C.pack || {};
+  const live = (x, y) => {
+    const o = engine.actors.at(x, y);
+    if (o && o.kind === 'person' && o.id !== 'rowan') return { kind: 'person', id: o.id, x, y };
+    if (o && o.kind === 'thing') {
+      const t = (pack.things || []).find((k) => k.id === o.id);
+      if (t && entryFor(t, engine.state, pack.quests)) return { kind: 'thing', id: o.id, x, y };
+    }
+    return null;
+  };
+  const rooms = (C.game && C.game.maps) || [];
+  const door = (x, y) => {
+    for (const [name, d] of Object.entries(m.doors || {})) {
+      if (d.x === x && d.y === y && d.to && rooms.includes(d.to.split('#')[0])) return { kind: 'door', name, x, y };
+    }
+    return null;
+  };
+  const [fdx, fdy] = STEP[p.facing] || [0, 0];
+  const fx = p.x + fdx, fy = p.y + fdy;
+  const faced = live(fx, fy);
+  if (faced) return faced;
+  if (!engine.actors.at(fx, fy) && counterAt(m, fx, fy)) return { kind: 'counter', x: fx, y: fy };
+  const near = (C.layouts && C.layouts.hint && C.layouts.hint.near) || 1;
+  for (let d = 1; d <= near; d++) {
+    const cells = ring(d);
+    for (const [dx, dy] of cells) {
+      const t = live(p.x + dx, p.y + dy);
+      if (t) return t;
+    }
+    for (const [dx, dy] of d === 1 ? [[fdx, fdy], ...cells] : cells) {
+      const t = door(p.x + dx, p.y + dy);
+      if (t) return t;
+    }
+  }
+  return null;
+}
+
+/** The way to face the cell x, y from `from` ({x, y, facing}). */
+export function facingToward(from, x, y) {
+  const dx = x - from.x, dy = y - from.y;
+  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
+  if (Math.abs(dy) > Math.abs(dx)) return dy > 0 ? 'down' : 'up';
+  if (dx === 0) return from.facing;
+  const h = dx > 0 ? 'right' : 'left', v = dy > 0 ? 'down' : 'up';
+  return from.facing === h || from.facing === v ? from.facing : v;
+}
```
