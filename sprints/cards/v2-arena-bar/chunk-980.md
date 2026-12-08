# Step 980: the B menu in a cream box over a dim, and Items opens a bar of things to use

Change `systems/arena.js` only.

**Why:** design action-battle, addendum E (docs/designs/action-battle/addendum-e-menu.md, approved 8 Dec). Today the menu is the
pages' dark panel with dark words, and Item writes the draughts' list with no box under it. The author: "Action menu in fights is
not white and difficult to navigate (I suggest items and run, and items opens a visual bar with things you can use)".

**What to do** (the new look only when the data asks for it; without `menu.bar` and `menu.style` everything stays as it is):

1.  Import `rows as wrap` from `../core/textfit.js`.
2.  `openMenu()`: rows `[T.items || T.item]` for a boss, else with `T.run`; when `menu.dim` > 0 one black rect over the whole
    screen (`engine.config.SCREEN`) at that alpha on the arena's layer, made first; `menu` = {panel, list, rows, potions, note,
    dim, bar: null}; then `showBox()`.
3.  `menuStyle()`: `layouts.parts[menu.style]` when `menu.style` is given. `showBox()` draws the panel in that style (one
    `gap` shorter with a bar and one row) and the list; `hideBox()` destroys them. `closeMenu()` also clears the bar and the dim.
4.  `drawBar()` (with `B = menu.bar` data): destroy what the bar drew, take a new draw number; scroll `top` to keep `index`
    in sight; the panel at `B.panel` in `menuStyle()`; for each of `B.slots` slots at `first` + k x `step`: the chosen one
    (a thing at `index`) as a box all `frame_ink` and a box 1 px in of `chosen_fill` edged `frame_ink`, the others `slot_fill`
    edged `slot_edge`; for a thing: its count right-aligned at the slot + `count` when above 1, and its icon (items.json `icon`,
    else `layouts.items.icons` by kind) with `parts.icon` at the slot + `icon`, kept only if the bar is still the same and
    the draw number has not moved, else destroyed; `<` at `more_left` when scrolled, `>` at `more_right` when more lie beyond;
    with no things `T.none` at `name`; else the chosen thing's name wrapped to 16 letters (two rows at most, `line` apart) at
    `name` and `T.heals` with its `effect.heal` at name y + 2 x line in `what_ink`. `clearBar()` destroys it all.
5.  `menuKey()`: on the bar, left/right move over the things only (with the `cursor` sound and a redraw), B goes back to the box,
    A on a thing drinks exactly as the list did and closes the menu. In the box, with a bar, up/down stop at the ends (the
    `cursor` sound); without one the list moves as before. Items: with a bar, hide the box and open the bar on `potionList`;
    without one, today's list.
6.  `view()` gains `bar: null | {index, ids}`.

**Test:** `node plans/v2-arena-bar/tests/step-980.mjs` (also run step-979 and plans/v2-arena-menu/tests/step-963.mjs: the old menu
must still pass).

## Reference diff

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -8,6 +8,7 @@
 import { outfit } from '../core/hero.js';
 import { remove } from '../core/bag.js';
 import { potionList } from './battle.js';
+import { rows as wrap } from '../core/textfit.js';
 
 // Time is kept in sixtieths of a microsecond, so one step (1/60 s) is a whole 1 000 000 and frames of 1/60 s and 1/30 s are whole
 // numbers of steps (in whole microseconds a 1/30 s frame, 33 333, falls short of two steps). At most 4 steps run in one frame (a long
@@ -79,7 +80,8 @@
   let drinking = false, moved = 0, last = null;
   let dice = null;        // the fight's own dice (the spec's): a draught's heal is rolled on them
   let pending = {};       // a drink (its heal) or a run chosen in the B menu, for the next step that runs
-  let menu = null;        // the B menu while it is open: {panel, list, rows, potions: null | {list, ids}, note}
+  let menu = null;        // the B menu while it is open: {panel, list, rows, potions: null | {list, ids}, note, dim, bar}
+                          // (addendum E: bar null | {ids, index, top, g: handles, pics: icons, n: draw number})
   let helping = false;    // the (i) help is open: nothing steps
   let foeName = '';       // the foe's name, for its panel
   let heroFrames = null;  // addendum C: Rowan's fight frames (battle.json arena.hero.frames), else his overworld sprite
@@ -235,20 +237,41 @@
   }
 
   /** The B menu (design action-battle, "The B menu"): it opens only when the rules allow a pause (canPause: Rowan free, no tell,
-   *  no hold); Item and, unless the foe is a boss, Run, from texts.json battle. */
+   *  no hold); Item and, unless the foe is a boss, Run, from texts.json battle. Addendum E: in layouts.parts[menu.style] (the
+   *  cream card), the fight dimmed under it (menu.dim), Items (texts battle.items, else battle.item); with menu.bar, Items opens
+   *  the bar of things to use in place of the draughts' list. */
   function openMenu() {
     if (!a || a.over || helping || !canPause(a)) return;
-    const M = L.menu, rows = a.boss ? [T.item] : [T.item, T.run];
-    const panel = parts.panel(engine, M.panel, { layer: L.layer });
-    const list = parts.list(engine, M.list, rows, { gap: M.gap, layer: L.layer });
-    menu = { panel, list, rows, potions: null, note: null };
+    const M = L.menu, rows = a.boss ? [T.items || T.item] : [T.items || T.item, T.run];
+    const dim = M.dim > 0 ? engine.draw.rect(L.layer, 0, 0, engine.config.SCREEN.W, engine.config.SCREEN.H, 0x000000, M.dim) : null;
+    menu = { panel: null, list: null, rows, potions: null, note: null, dim, bar: null };
+    showBox();
+  }
+
+  /** Addendum E: the menu's style, a layouts.parts panel style, or the default panel when menu.style is not given. */
+  const menuStyle = () => (L.menu.style ? content.layouts.parts[L.menu.style] : undefined);
+
+  /** The box of Items and Run, its cursor on the first row; with the bar, against a boss (one row) the box is one gap shorter. */
+  function showBox() {
+    const M = L.menu, [x, y, w, hh] = M.panel;
+    const short = M.bar && menu.rows.length < 2 ? M.gap : 0;
+    menu.panel = parts.panel(engine, [x, y, w, hh - short], { layer: L.layer, style: menuStyle() });
+    menu.list = parts.list(engine, M.list, menu.rows, { gap: M.gap, layer: L.layer });
+  }
+
+  function hideBox() {
+    if (menu.list) menu.list.destroy();
+    if (menu.panel) menu.panel.destroy();
+    menu.list = null; menu.panel = null;
   }
 
   function closeMenu() {
     if (!menu) return;
     if (menu.potions) menu.potions.list.destroy();
     if (menu.note) menu.note.destroy();
-    menu.list.destroy(); menu.panel.destroy();
+    if (menu.bar) clearBar();
+    hideBox();
+    if (menu.dim) menu.dim.destroy();
     menu = null;
   }
 
@@ -259,7 +282,60 @@
     return heal;
   }
 
+  /** Addendum E: the bar of things to use (layouts.arena.menu.bar), drawn again whole at each move. A slot per thing of
+   *  potionList, its icon (items.json icon, else layouts.items.icons by kind, as core/itemfacts.js gives it) and its count above
+   *  1; the chosen slot framed 2 px in frame_ink; empty slots after the things; the chosen thing's name (two rows at most) and
+   *  texts battle.heals on the right, or texts battle.none with nothing to use; < and > when the row scrolls. An icon loads after
+   *  the call: one that arrives once the bar has moved on or closed is destroyed (as pages/itemscreen.js does). */
+  function drawBar() {
+    const B = L.menu.bar, b = menu.bar;
+    for (const g of b.g) g.destroy();
+    for (const p of b.pics) p.destroy();
+    b.g = []; b.pics = [];
+    const n = ++b.n, [sw, sh] = B.slot;
+    if (b.index < b.top) b.top = b.index;
+    if (b.index >= b.top + B.slots) b.top = b.index - B.slots + 1;
+    const box = (x, y, w, hh, fill, edge) => b.g.push(engine.draw.box(L.layer, x, y, w, hh, { fill: ink(fill), edge: ink(edge), alpha: 1, radius: 0 }));
+    const words = (at, str, opts) => b.g.push(parts.label(engine, at, str, { layer: L.layer, ...opts }));
+    b.g.push(parts.panel(engine, B.panel, { layer: L.layer, style: menuStyle() }));
+    for (let k = 0; k < B.slots; k++) {
+      const i = b.top + k, id = b.ids[i], x = B.first[0] + k * B.step, y = B.first[1];
+      if (id !== undefined && i === b.index) { box(x, y, sw, sh, B.frame_ink, B.frame_ink); box(x + 1, y + 1, sw - 2, sh - 2, B.chosen_fill, B.frame_ink); }
+      else box(x, y, sw, sh, B.slot_fill, B.slot_edge);
+      if (id === undefined) continue;
+      const count = engine.state.bag[id] || 0;
+      if (count > 1) words([x + B.count[0], y + B.count[1]], String(count), { right: true });
+      const item = content.items[id], icons = content.layouts.items && content.layouts.items.icons;
+      const pic = item.icon ?? ((icons && icons[item.kind]) ?? null);
+      if (pic) parts.icon(engine, [x + B.icon[0], y + B.icon[1]], pic, { layer: L.layer })
+        .then((p) => { if (menu && menu.bar === b && b.n === n) b.pics.push(p); else p.destroy(); }).catch(() => {});
+    }
+    if (b.top > 0) words(B.more_left, '<');
+    if (b.top + B.slots < b.ids.length) words(B.more_right, '>');
+    if (b.ids.length === 0) { words(B.name, T.none); return; }
+    const item = content.items[b.ids[b.index]];
+    wrap(item.name, 16, 16, 0).slice(0, 2).forEach((row, r) => words([B.name[0], B.name[1] + r * B.line], row.text));
+    words([B.name[0], B.name[1] + 2 * B.line], T.heals.replace('{heal}', item.effect.heal), { ink: B.what_ink });
+  }
+
+  function clearBar() {
+    const b = menu.bar;
+    for (const g of b.g) g.destroy();
+    for (const p of b.pics) p.destroy();
+    b.n++; menu.bar = null;
+  }
+
   function menuKey(action) {
+    const M = L.menu;
+    if (menu.bar) {
+      const b = menu.bar;
+      if (action === 'left' || action === 'right') {
+        const to = b.index + (action === 'left' ? -1 : 1);
+        if (to >= 0 && to < b.ids.length) { b.index = to; play('cursor'); drawBar(); }
+      } else if (action === 'b') { clearBar(); showBox(); }
+      else if (action === 'a' && b.ids.length > 0) { pending.drink = quaff(b.ids[b.index]); closeMenu(); }
+      return;
+    }
     const P = menu.potions;
     if (P) {
       if (action === 'up' || action === 'down') P.list.move(action === 'up' ? -1 : 1);
@@ -267,17 +343,25 @@
       else if (action === 'a') { pending.drink = quaff(P.ids[P.list.index()]); closeMenu(); }
       return;
     }
-    if (action === 'up' || action === 'down') { menu.list.move(action === 'up' ? -1 : 1); return; }
+    if (action === 'up' || action === 'down') {
+      const d = action === 'up' ? -1 : 1, i = menu.list.index();
+      // addendum E: with the bar the box's cursor stops at its ends; without it the list moves as it always has
+      if (!M.bar) menu.list.move(d);
+      else if (i + d >= 0 && i + d < menu.rows.length) { menu.list.move(d); play('cursor'); }
+      return;
+    }
     if (action === 'b') { closeMenu(); return; }
     if (action !== 'a') return;
     const row = menu.rows[menu.list.index()];
     if (row === T.run) { pending.run = true; closeMenu(); return; }
-    // Item: the bag's draughts (the menu battle's list, shared), or the words for none; the menu stays
     const ids = potionList(engine.state, content.items);
+    // addendum E: the bar in place of the box
+    if (M.bar) { hideBox(); menu.bar = { ids, index: 0, top: 0, g: [], pics: [], n: 0 }; drawBar(); return; }
+    // Item: the bag's draughts (the menu battle's list, shared), or the words for none; the menu stays
     if (menu.note) { menu.note.destroy(); menu.note = null; }
-    if (ids.length === 0) { menu.note = parts.label(engine, L.menu.note, T.none, { layer: L.layer }); return; }
+    if (ids.length === 0) { menu.note = parts.label(engine, M.note, T.none, { layer: L.layer }); return; }
     const rows = ids.map((id) => content.items[id].name + ' x' + engine.state.bag[id]);
-    menu.potions = { ids, list: parts.list(engine, L.menu.potions, rows, { gap: L.menu.gap, layer: L.layer }) };
+    menu.potions = { ids, list: parts.list(engine, M.potions, rows, { gap: M.gap, layer: L.layer }) };
   }
 
   /** The keys of the step that runs now: the arrows held, and A when it was pressed since the last step that ran. */
@@ -690,6 +774,7 @@
     if (!a) return null;
     const side = (s) => ({ x: s.x, y: s.y, hp: s.hp, maxHp: s.maxHp, state: s.state });
     return { steps: a.steps, hold: a.hold, over: a.over, canPause: canPause(a), boss: a.boss, menu: !!menu, help: helping,
+      bar: menu && menu.bar ? { index: menu.bar.index, ids: [...menu.bar.ids] } : null,
       hero: { ...side(a.hero), face: a.hero.face }, foe: { ...side(a.foe), bold: a.foe.bold }, log: [...log], lastRoll };
   }
 
```
