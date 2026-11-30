# Step 879: pages/gear.js, the Gear screen

Add the new file `pages/gear.js`. Change nothing else (main.js, which opens it from the menu, and the data are not yours).

The author, 29 Nov: "the nice gear screen ... with his picture in the middle and the slots around"; "left hand and right hand"; "copy
the reference from Exiled Kingdoms"; on the right "show other things available so you can swap". The approved drawing is
`board/designs/gear-v2/mock-swap.png`: Rowan in the middle of a 4 x 4 frame of twelve places, what in the bag fits the place under the
cursor on the right, and a strip under both.

`export function openGear(engine)` returns a Promise that resolves when B closes the screen. Every place, size, colour and word comes from
`engine.content.layouts.gear` (L) and `engine.content.texts.gear` (T); the test puts both in (they are in `data-proposal/`).
Use `pages/parts.js` (`group`, `panel`, `label`, `icon`, `sprite`), `core/bag.js` (`fits`, `wear`, `takeOff`, step 878),
`core/hero.js` (`derive`, `outfit`), `core/itemfacts.js` (`facts`) and `pages/itemcard.js` (`openItemCard`).

**Page contract** (as pages/items.js): push a mode named `page:gear`, hide the HUD, draw everything in one group on layer `page`; on
close destroy the group, pop the mode, and show the HUD again when `walk` is on top.

**What is drawn**
- a rect over the whole screen in `L.ground`; a panel `L.panel` (style `layouts.parts.card`); the title `T.title` at `L.title` in
  `layouts.parts.title_ink`; the frame panel `L.frame` (style `L.frame_style`); the strip panel `L.strip` (style `layouts.parts.card`).
- each of `L.slots` (`{id, at: [col, row]}`): a panel `[L.cols[col], L.rows[row], L.slot, L.slot]`, style `L.slot_full` when something
  is worn in `state.hero.worn[id]`, else `L.slot_empty`; and the worn item's picture (below) at the slot's top-left plus `L.icon_pad`.
- Rowan: `parts.sprite(engine, L.rowan, cast.hero.sheets[outfit(hero, items, cast)], cast.frame.stand.down, L.rowan_scale)`.
- on the right: `T.fits` with `{slot}` = `T.slots[<place under the cursor>]` in lower case, at `L.fits_at`; then a grid of
  `L.grid_cols.length x L.grid_rows.length` slot panels at `[L.grid_cols[i % cols], L.grid_rows[floor(i / cols)]]`, filled (style
  `L.slot_full`, with the picture) for the bag's things that fit the place (the ids in `state.bag` with a count above 0 whose
  `fits(item)` includes the place, in bag order), empty for the rest.
- the stats from `derive(hero, items, content.srd.rules)`: `T.stats` (`{ac}`, `{hit}` = attack with its sign, "+5") at `L.stats[0]`
  and `T.dmg` (`{dmg}` = damage) at `L.stats[1]`.
- the cursor: one rect `L.slot + 2 * L.cursor_pad` square in `L.cursor`, `L.cursor_pad` up and left of the slot it marks, drawn before
  that slot's panel. It is the only rect of that size on the screen.
- a picture is `item.icon`, else `L.icons[item.kind]`, else none (the slot is filled with no picture). Pictures load async: one that
  arrives after the screen was redrawn is destroyed, not added.
- the strip, three labels at `L.lines` (the last in `layouts.parts.soft`):
  - frame, worn place: `T.worn` (`{slot}` = the place's name in capitals, `{name}` = the item's name); the item's first fact
    (`facts(id, state, content).facts[0]`, or ''); `T.keys_worn_swap` when the cursor is in the right column and something fits, else
    `T.keys_worn`.
  - frame, empty place: `T.empty` (`{slot}` in capitals); `T.fit_n` (`{n}`) when something fits, else `T.fit_none`;
    `T.keys_empty_fit` when something fits, else `T.keys_empty`.
  - on a bag thing: its name, or `T.for` (`{name}`, `{was}` = what is worn there) when the place is taken; the stats with this thing in
    the place against now, as `T.change.ac` / `.hit` / `.dmg` (`{now}` = with it, `{then}` = today) for each that differs, joined
    by `T.join`, or `T.same` when none does; `T.keys_bag`.

**Keys** (redraw after each)
- The cursor starts on the place at `L.start`.
- Frame: up/down/left/right move one place; a cell with no place (the middle, Rowan) is passed over to the next place in that
  direction; at the edge the cursor stays.
- Frame: right in the right column, or A on an empty place, moves the cursor to the first bag thing when anything fits (else nothing).
- Frame: A on a worn place opens `openItemCard(engine, {id, ctx: 'bag'})`; while it is open keys do nothing. When it resolves true and
  the item's act (`facts(...).act`) is `'off'`, `takeOff(state, place)` and set Rowan's outfit. B on the frame closes the screen.
- On a bag thing: arrows move in the grid among the things that fit (left in the first column goes back to the frame); B goes back to
  the frame; A wears it in the place under the frame's cursor (`wear(state, id, item, place)`), fires the `wear` trigger
  (`engine.triggers.fire('wear', {item: id})`), sets Rowan's outfit, and goes back to the frame.
- Setting the outfit: `engine.actors.setOutfit(outfit(state.hero, items, cast))` when `engine.actors.setOutfit` exists.

This is the reference (the whole new file):

```diff
--- /dev/null
+++ pages/gear.js
@@ -0,0 +1,220 @@
+// pages/gear.js — the Gear screen (card V2GS, step 879): Rowan in the middle of a 4 x 4 frame of the twelve places he wears things
+// (Exiled Kingdoms' layout), and on the right what in the bag fits the place under the cursor, to swap in.
+// Named exports only. Draws only through the engine object it receives; every place, size and word comes from layouts.gear and
+// texts.gear.
+import { group, panel, label, icon, sprite } from './parts.js';
+import { fits, wear, takeOff } from '../core/bag.js';
+import { derive, outfit } from '../core/hero.js';
+import { facts } from '../core/itemfacts.js';
+import { openItemCard } from './itemcard.js';
+
+const MOVES = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
+
+/**
+ * Open the Gear screen. Resolves when B closes it.
+ * Keys: arrows move in the frame (over Rowan to the place across); right from the right column, or A on an empty place, goes to
+ * the bag's things that fit (when any do); A on a worn place opens its item card (take off there); A on a bag thing wears it in the place under the cursor (what was there
+ * goes back to the bag); B on a bag thing goes back to the frame; B on the frame closes the screen.
+ */
+export function openGear(engine) {
+  const L = engine.content.layouts.gear;
+  const T = engine.content.texts.gear;
+  const P = engine.content.layouts.parts;
+  const items = engine.content.items;
+  const state = engine.state;
+  const cast = engine.content.cast;
+  const W = engine.config.SCREEN.W;
+  const H = engine.config.SCREEN.H;
+  const num = (s) => parseInt(s.slice(1), 16);
+
+  const mode = { name: 'page:gear', press() {} };
+  engine.input.push(mode);
+  if (engine.hud) engine.hud.show(false);
+
+  const g = group();
+  g.add(engine.draw.rect('page', 0, 0, W, H, num(L.ground), 1));
+  g.add(panel(engine, L.panel, { style: P.card }));
+  g.add(label(engine, L.title, T.title, { ink: P.title_ink }));
+  g.add(panel(engine, L.frame, { style: L.frame_style }));
+  g.add(panel(engine, L.strip, { style: P.card }));
+  const fitsLabel = g.add(label(engine, L.fits_at, ''));
+  const statLabels = L.stats.map((at) => g.add(label(engine, at, '')));
+  const lines = L.lines.map((at, i) => g.add(label(engine, at, '', i === L.lines.length - 1 ? { ink: P.soft } : undefined)));
+
+  // what is redrawn on every move: slot boxes, the cursor, pictures, Rowan
+  let drawn = group();
+  g.add(drawn);
+  let drawing = 0;
+
+  let cell = L.start.slice();   // [col, row] in the frame
+  let inBag = false;            // the cursor is on the bag's things
+  let pick = 0;                 // which bag thing
+  let busy = false;             // an item card is open
+
+  const slotAt = (c, r) => L.slots.find((s) => s.at[0] === c && s.at[1] === r) || null;
+  const slotXY = (s) => [L.cols[s.at[0]], L.rows[s.at[1]]];
+  const nameOf = (id) => (items[id] && items[id].name) || id;
+
+  // the bag's things that fit a place, one entry per thing (in bag order)
+  function fitting(slotId) {
+    return Object.keys(state.bag).filter((id) => state.bag[id] > 0 && items[id] && fits(items[id]).includes(slotId));
+  }
+
+  function pictureOf(id) {
+    const it = items[id];
+    if (!it) return null;
+    return it.icon || (L.icons && L.icons[it.kind]) || null;
+  }
+
+  function box(at, filled, on) {
+    const [x, y] = at;
+    if (on) drawn.add(engine.draw.rect('page', x - L.cursor_pad, y - L.cursor_pad, L.slot + 2 * L.cursor_pad, L.slot + 2 * L.cursor_pad, num(L.cursor), 1));
+    drawn.add(panel(engine, [x, y, L.slot, L.slot], { style: filled ? L.slot_full : L.slot_empty }));
+  }
+
+  function picture(at, id, mine) {
+    const key = pictureOf(id);
+    if (!key) return;
+    icon(engine, [at[0] + L.icon_pad, at[1] + L.icon_pad], key).then((h) => {
+      if (mine === drawing) drawn.add(h); else h.destroy();
+    }, () => {});
+  }
+
+  function stat(hero) {
+    const d = derive(hero, items, engine.content.srd.rules);
+    return { ac: d.ac, hit: (d.attack >= 0 ? '+' : '') + d.attack, dmg: d.damage };
+  }
+
+  function redraw() {
+    drawn.destroy();
+    drawn = group();
+    g.add(drawn);
+    drawing++;
+    const mine = drawing;
+    const here = slotAt(cell[0], cell[1]);
+    const worn = state.hero.worn;
+
+    // Rowan, in what he wears
+    const sheet = cast.hero.sheets[outfit(state.hero, items, cast)];
+    sprite(engine, L.rowan, sheet, cast.frame.stand.down, L.rowan_scale).then((h) => {
+      if (mine === drawing) drawn.add(h); else h.destroy();
+    }, () => {});
+
+    for (const s of L.slots) {
+      const at = slotXY(s);
+      box(at, !!worn[s.id], !inBag && s === here);
+      if (worn[s.id]) picture(at, worn[s.id], mine);
+    }
+
+    const list = fitting(here.id);
+    fitsLabel.set(T.fits.replace('{slot}', T.slots[here.id].toLowerCase()));
+    const per = L.grid_cols.length;
+    for (let i = 0; i < per * L.grid_rows.length; i++) {
+      const at = [L.grid_cols[i % per], L.grid_rows[Math.floor(i / per)]];
+      box(at, i < list.length, inBag && i === pick);
+      if (i < list.length) picture(at, list[i], mine);
+    }
+
+    const now = stat(state.hero);
+    statLabels[0].set(T.stats.replace('{ac}', now.ac).replace('{hit}', now.hit));
+    statLabels[1].set(T.dmg.replace('{dmg}', now.dmg));
+
+    writeStrip(here, list, now);
+  }
+
+  function writeStrip(here, list, now) {
+    const worn = state.hero.worn[here.id];
+    if (inBag) {
+      const id = list[pick];
+      lines[0].set(worn ? T.for.replace('{name}', nameOf(id)).replace('{was}', nameOf(worn)) : nameOf(id));
+      const then = stat({ ...state.hero, worn: { ...state.hero.worn, [here.id]: id } });
+      const said = [];
+      for (const k of ['ac', 'hit', 'dmg']) {
+        if (String(then[k]) !== String(now[k])) said.push(T.change[k].replace('{now}', then[k]).replace('{then}', now[k]));
+      }
+      lines[1].set(said.length ? said.join(T.join) : T.same);
+      lines[2].set(T.keys_bag);
+      return;
+    }
+    const slotName = T.slots[here.id].toUpperCase();
+    if (worn) {
+      lines[0].set(T.worn.replace('{slot}', slotName).replace('{name}', nameOf(worn)));
+      lines[1].set(facts(worn, state, engine.content).facts[0] || '');
+      lines[2].set(list.length && cell[0] === L.cols.length - 1 ? T.keys_worn_swap : T.keys_worn);
+    } else {
+      lines[0].set(T.empty.replace('{slot}', slotName));
+      lines[1].set(list.length ? T.fit_n.replace('{n}', list.length) : T.fit_none);
+      lines[2].set(list.length ? T.keys_empty_fit : T.keys_empty);
+    }
+  }
+
+  // one step in the frame, over the middle (Rowan) to the next place; stays put at the edge
+  function step(dir) {
+    const [dx, dy] = MOVES[dir];
+    let c = cell[0] + dx, r = cell[1] + dy;
+    while (c >= 0 && r >= 0 && c < L.cols.length && r < L.rows.length) {
+      if (slotAt(c, r)) { cell = [c, r]; return; }
+      c += dx; r += dy;
+    }
+  }
+
+  function changed() {
+    if (engine.actors && engine.actors.setOutfit) engine.actors.setOutfit(outfit(state.hero, items, cast));
+  }
+
+  function press(action) {
+    if (busy) return;
+    const here = slotAt(cell[0], cell[1]);
+    const list = fitting(here.id);
+    const per = L.grid_cols.length;
+    if (inBag) {
+      if (action === 'b') { inBag = false; redraw(); return; }
+      if (action === 'a') {
+        wear(state, list[pick], items[list[pick]], here.id);
+        if (engine.triggers) engine.triggers.fire('wear', { item: list[pick] });
+        changed();
+        inBag = false;
+        redraw();
+        return;
+      }
+      if (MOVES[action]) {
+        const [dx, dy] = MOVES[action];
+        const col = pick % per, row = Math.floor(pick / per);
+        if (dx < 0 && col === 0) { inBag = false; redraw(); return; }
+        const next = (row + dy) * per + (col + dx);
+        if (col + dx >= 0 && col + dx < per && row + dy >= 0 && row + dy < L.grid_rows.length && next < list.length) pick = next;
+        redraw();
+      }
+      return;
+    }
+    // to the bag's things: right from the right column, or A on an empty place something fits
+    const toBag = (action === 'right' && cell[0] === L.cols.length - 1) || (action === 'a' && !state.hero.worn[here.id]);
+    if (toBag && list.length) { inBag = true; pick = 0; redraw(); return; }
+    if (MOVES[action]) { step(action); redraw(); return; }
+    if (action === 'a' && state.hero.worn[here.id]) {
+      const id = state.hero.worn[here.id];
+      busy = true;
+      openItemCard(engine, { id, ctx: 'bag' }).then((ok) => {
+        busy = false;
+        if (ok && facts(id, state, engine.content).act === 'off') { takeOff(state, here.id); changed(); }
+        redraw();
+      }, () => { busy = false; });
+    }
+  }
+
+  redraw();
+
+  return new Promise((resolve) => {
+    mode.press = function (action) {
+      if (action === 'b' && !inBag) {
+        if (busy) return;
+        g.destroy();
+        engine.input.pop(mode);
+        if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
+        resolve();
+        return;
+      }
+      press(action);
+    };
+  });
+}
```
