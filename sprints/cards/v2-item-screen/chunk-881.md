# Step 881: pages/itemscreen.js, the one item screen

Create `pages/itemscreen.js` only (a new file; nothing else changes).

The author, 29 Nov: "all screens that have items you highlight behave the same. Look with options to go to the full screen",
"Logic here is to share as much as possible" and "exactly the same screen 3 times with different titles: My bag, On sale, Barrel
etc." This file is that one screen; later cards make My bag, On sale, Sell and the containers as specs of it.

Export `openItemScreen(engine, spec)`, returning a promise that resolves (with nothing) when the screen closes.

**The spec:** `{mode?, title, things, side?, strip, actions, button?}`
- `mode`: the input mode's name (default `'page:itemscreen'`).
- `things()`: the things to show, `[{id, icon?, count?}]`, read again after every action.
- `side()`: lines right of the grid; a string, or `{text, soft}` (soft: `layouts.parts.soft` ink).
- `strip(thing)`: the strip's first two lines for the highlighted thing.
- `actions(thing)`: the options box's first entries, `[{label, run(ui), off?}]`. `off`: drawn soft, A on it does nothing.
- `button`: optional, `{label, strip(), actions()}`: a wide button under the grid (TAKE ALL); its own strip lines and actions.
- `run(ui)` may be async; returning `'close'` (or a promise of it) closes the screen. `ui = {close(), redraw()}`.

**What it draws** (all on layer 'page', positions from `engine.content.layouts.itemscreen` = L, words from `texts.itemscreen` = T,
colours and the cursor mark from `layouts.parts` = P), kept in one group destroyed on close:
1. a rect over the whole screen in `L.ground`; `panel(L.panel)` and `panel(L.strip)` in `P.card` style; the title at `L.title`
   in `P.title_ink`;
2. the grid: `L.cols` x `L.rows` boxes of `L.slot` px, `L.pitch` apart from `L.grid`; a place with a thing in `L.slot_fill` /
   `L.slot_edge`, an empty one in `L.empty_fill` / `L.empty_edge` (`engine.draw.box`, alpha 1, radius 0); the thing's icon at
   `+L.icon_d` (parts.icon, loaded async; a picture that arrives after a redraw, while the card is open or after closing is destroyed);
   `count` > 1 written right-aligned at the box's bottom right (`x + slot - 1`, `y + slot - 9`);
3. more things than places: the grid scrolls by rows so the cursor's row shows; `P.more_up` at `L.more_up` when rows are hidden
   above, `P.more_down` at `L.more_down` when rows are hidden below;
4. the side lines from `L.side`, `L.gap` apart;
5. the button: a box `L.grid[0]`, `L.grid[1] + rows * pitch - (pitch - slot) + L.button_gap`, as wide as the grid
   (`cols * pitch - (pitch - slot)`), `L.button_h` high, its label centred, `L.button_dy` down;
6. the cursor: a ring of four rects in `L.cursor_ink`, `L.ring` px thick, just outside the highlighted box (or the button);
7. the strip: three labels at `L.lines`; lines 1 and 2 from `strip(thing)` (or `button.strip()`; `T.nothing` and '' when there is
   nothing and no button); line 3 (soft) `T.keys`, or `T.keys_box` while the options box is open;
8. the options box (while open): a `P.card` panel `L.menu[2]` wide whose bottom is `L.menu[1]`, at `x = L.menu[0]`, one row of
   `L.menu_row` px per option inside `L.menu_pad`; `P.cursor` before the chosen row, each label `L.menu_indent` in, `L.menu_dy` down.

**Keys:**
- Grid: left/right one thing back/forward (stops at the first and last thing); up/down one row (`cols` things); down from a row
  with a row below it but no thing straight under goes to the last thing; down from the last row goes to the button, if any; up
  from the button returns to the thing the cursor came from.
- A on a thing: the options box = `actions(thing)`, then `{T.look}`, then `{T.cancel}`, the first row chosen. A on the button:
  `button.actions()` then `{T.cancel}` (no Look closer).
- In the box: up/down move round (wrapping); B closes the box only; A on an `off` option does nothing; A on Cancel closes the box;
  A on Look closer opens `openItemCard(engine, {id, ctx: 'look'})` (step 880) and, when it closes, redraws the screen as it was;
  A on an action closes the box and runs it, then (unless it closed the screen) reads `things()` again and redraws, the cursor on the
  same place (the last thing if the list got shorter; the button if no things are left and there is one).
- B on the grid closes the screen.
- With no things and no button, only B does anything.
- No key does anything while an action runs or the card is open.

**Page contract** (as pages/items.js): push the mode, hide the HUD; on close destroy the group, pop the mode, show the HUD again when
the mode under it is 'walk', then resolve.

This is the reference (a diff against today's tree):

```diff
--- /dev/null
+++ pages/itemscreen.js
@@ -0,0 +1,194 @@
+// pages/itemscreen.js — the one item screen (step 881): My bag, On sale, Sell, a barrel or crate. The same screen with a different
+// title and different things in it.
+// The author, 29 Nov: "all screens that have items you highlight behave the same. Look with options to go to the full screen",
+// "share as much as possible" and "exactly the same screen 3 times with different titles: My bag, On sale, Barrel etc."
+// This part owns the whole screen: the title, one grid (layouts.itemscreen), side lines, the strip, the options box (the spec's actions,
+// then Look closer, then Cancel), Look closer (the item card, look-only: step 880), an optional button under the grid (TAKE ALL), B,
+// keeping the cursor where it was and redrawing after an action. A screen is only a spec.
+// Named exports only. Draws only through the engine object. Pure engine code.
+import { group, panel, label, icon } from './parts.js';
+import { openItemCard } from './itemcard.js';
+
+const hex = (s) => parseInt(s.slice(1), 16);
+const call = (v, ...args) => (typeof v === 'function' ? v(...args) : v) || [];
+
+/**
+ * openItemScreen(engine, spec) — open the item screen; resolves when it closes.
+ * spec: {mode?, title, things: () => [{id, icon?, count?}], side?: () => (string|{text, soft})[],
+ *        strip: (thing) => [line1, line2], actions: (thing) => [{label, run(ui), off?}],
+ *        button?: {label, strip: () => [line1, line2], actions: () => [{label, run(ui), off?}]}}
+ * An action's run(ui) may return 'close' (or a promise of it): the screen closes. ui: {close(), redraw()}.
+ */
+export async function openItemScreen(engine, spec) {
+  const L = engine.content.layouts.itemscreen;
+  const T = engine.content.texts.itemscreen;
+  const P = engine.content.layouts.parts;
+  const mode = { name: spec.mode || 'page:itemscreen', press() {} };
+  engine.input.push(mode);
+  if (engine.hud) engine.hud.show(false);
+
+  const g = group();
+  g.add(engine.draw.rect('page', 0, 0, engine.config.SCREEN.W, engine.config.SCREEN.H, hex(L.ground), 1));
+  g.add(panel(engine, L.panel, { style: P.card }));
+  g.add(panel(engine, L.strip, { style: P.card }));
+  g.add(label(engine, L.title, spec.title, { ink: P.title_ink }));
+  const lines = L.lines.map((at, k) => g.add(label(engine, at, '', k === 2 ? { ink: P.soft } : undefined)));
+  let dyn = group();
+  let pics = group();
+  g.add(dyn); g.add(pics);
+
+  const cols = L.cols, rows = L.rows, per = cols * rows;
+  let things = [];
+  let cur = 0;           // the thing under the cursor; -1 on the button; null when there is nowhere to stand
+  let memo = 0;          // where the cursor was in the grid, for up from the button
+  let top = 0;           // the first row shown, when there are more things than places
+  let boxAt = -1, opts = [];
+  let busy = false, shut = false, drawId = 0, done;
+
+  const cellAt = (k) => [L.grid[0] + (k % cols) * L.pitch, L.grid[1] + Math.floor(k / cols) * L.pitch];
+  const buttonRect = () => [L.grid[0], L.grid[1] + rows * L.pitch - (L.pitch - L.slot) + L.button_gap, cols * L.pitch - (L.pitch - L.slot), L.button_h];
+
+  function ring(x, y, w, h) {
+    const k = hex(L.cursor_ink), t = L.ring;
+    for (const r of [[x - t - 1, y - t - 1, w + 2 * t + 2, t], [x - t - 1, y + h + 1, w + 2 * t + 2, t], [x - t - 1, y - 1, t, h + 2], [x + w + 1, y - 1, t, h + 2]]) {
+      dyn.add(engine.draw.rect('page', r[0], r[1], r[2], r[3], k, 1));
+    }
+  }
+
+  function load() {
+    things = call(spec.things);
+    if (cur === -1 && !spec.button) cur = 0;
+    if (cur !== -1) {
+      if (things.length) cur = Math.min(cur === null ? 0 : cur, things.length - 1);
+      else cur = spec.button ? -1 : null;
+    }
+    if (cur !== null && cur >= 0) {
+      const row = Math.floor(cur / cols);
+      if (row < top) top = row;
+      if (row >= top + rows) top = row - rows + 1;
+    }
+    const maxTop = Math.max(0, Math.ceil(things.length / cols) - rows);
+    if (top > maxTop) top = maxTop;
+  }
+
+  function draw() {
+    dyn.destroy(); dyn = group(); g.add(dyn);
+    pics.destroy(); pics = group(); g.add(pics);
+    const id = ++drawId;
+    call(spec.side).forEach((s, k) => {
+      const o = typeof s === 'string' ? { text: s } : s;
+      dyn.add(label(engine, [L.side[0], L.side[1] + k * L.gap], o.text, o.soft ? { ink: P.soft } : undefined));
+    });
+    for (let k = 0; k < per; k++) {
+      const n = top * cols + k;
+      const t = things[n];
+      const [x, y] = cellAt(k);
+      dyn.add(engine.draw.box('page', x, y, L.slot, L.slot, { fill: hex(t ? L.slot_fill : L.empty_fill), edge: hex(t ? L.slot_edge : L.empty_edge), alpha: 1, radius: 0 }));
+      if (!t) continue;
+      if (t.count > 1) dyn.add(label(engine, [x + L.slot - 1, y + L.slot - 9], String(t.count), { right: true }));
+      if (t.icon) icon(engine, [x + L.icon_d, y + L.icon_d], t.icon).then((h) => { if (id === drawId && !busy && !shut) pics.add(h); else h.destroy(); }).catch(() => {});
+      if (n === cur) ring(x, y, L.slot, L.slot);
+    }
+    if (top > 0) dyn.add(label(engine, L.more_up, P.more_up));
+    if ((top + rows) * cols < things.length) dyn.add(label(engine, L.more_down, P.more_down));
+    if (spec.button) {
+      const [x, y, w, h] = buttonRect();
+      dyn.add(engine.draw.box('page', x, y, w, h, { fill: hex(L.slot_fill), edge: hex(L.slot_edge), alpha: 1, radius: 0 }));
+      dyn.add(label(engine, [x + Math.floor((w - engine.text.width(spec.button.label)) / 2), y + L.button_dy], spec.button.label));
+      if (cur === -1) ring(x, y, w, h);
+    }
+    // the strip
+    let s;
+    if (cur === null) s = [T.nothing, ''];
+    else if (cur === -1) s = call(spec.button.strip);
+    else s = call(spec.strip, things[cur]);
+    s = s.concat(['', '']).slice(0, 2);
+    s.push(boxAt >= 0 ? T.keys_box : T.keys);
+    lines.forEach((l, k) => l.set(s[k]));
+    // the options box, over the strip's right end
+    if (boxAt >= 0) {
+      const [x, y, w] = L.menu;
+      const h = opts.length * L.menu_row + 2 * L.menu_pad;
+      const bt = y - h;
+      dyn.add(panel(engine, [x, bt, w, h], { style: P.card }));
+      opts.forEach((o, k) => {
+        const ty = bt + L.menu_pad + k * L.menu_row + L.menu_dy;
+        if (k === boxAt) dyn.add(label(engine, [x + L.menu_pad, ty], P.cursor));
+        dyn.add(label(engine, [x + L.menu_pad + L.menu_indent, ty], o.label, o.off ? { ink: P.soft } : undefined));
+      });
+    }
+  }
+
+  function finish() {
+    if (shut) return;
+    shut = true;
+    drawId++;
+    g.destroy();
+    engine.input.pop(mode);
+    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
+    done();
+  }
+
+  const ui = { close() { finish(); }, redraw() { if (!shut) { load(); draw(); } } };
+
+  async function run(o) {
+    busy = true;
+    let r;
+    try { r = await o.run(ui); } finally { busy = false; }
+    if (r === 'close') { finish(); return; }
+    if (!shut) { load(); draw(); }
+  }
+
+  async function look(t) {
+    busy = true;
+    pics.destroy();
+    try { await openItemCard(engine, { id: t.id, ctx: 'look' }); } catch (e) { /* a card that cannot open leaves the screen as it was */ }
+    busy = false;
+    if (!shut) draw();
+  }
+
+  function move(action) {
+    if (cur === null) return;
+    if (cur === -1) {
+      if (action === 'up' && things.length) cur = Math.min(memo, things.length - 1);
+    } else if (action === 'left') cur = Math.max(0, cur - 1);
+    else if (action === 'right') cur = Math.min(things.length - 1, cur + 1);
+    else if (action === 'up') { if (cur - cols >= 0) cur -= cols; }
+    else if (action === 'down') {
+      if (cur + cols < things.length) cur += cols;
+      else if (Math.floor(cur / cols) < Math.floor((things.length - 1) / cols)) cur = things.length - 1;
+      else if (spec.button) { memo = cur; cur = -1; }
+    }
+    load();
+  }
+
+  function press(action) {
+    if (busy || shut) return;
+    if (boxAt >= 0) {
+      if (action === 'up' || action === 'down') { boxAt = (boxAt + (action === 'down' ? 1 : -1) + opts.length) % opts.length; draw(); return; }
+      if (action === 'b') { boxAt = -1; draw(); return; }
+      if (action === 'a') {
+        const o = opts[boxAt];
+        if (o.off) return;
+        boxAt = -1;
+        if (o.cancel) { draw(); return; }
+        if (o.look) { look(things[cur]); return; }
+        run(o);
+      }
+      return;
+    }
+    if (action === 'b') { finish(); return; }
+    if (['up', 'down', 'left', 'right'].includes(action)) { move(action); draw(); return; }
+    if (action === 'a' && cur !== null) {
+      opts = (cur === -1 ? call(spec.button.actions) : call(spec.actions, things[cur])).slice();
+      if (cur !== -1) opts.push({ label: T.look, look: true });
+      opts.push({ label: T.cancel, cancel: true });
+      boxAt = 0;
+      draw();
+    }
+  }
+
+  load();
+  draw();
+  return new Promise((resolve) => { done = resolve; mode.press = press; });
+}
```
