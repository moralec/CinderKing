# Step 963: systems/arena.js: the B menu, draughts, the (i) help, winNow

Change `systems/arena.js` only.

**Why:** design action-battle, "The B menu" and "The (i) popup". B opens the options only when the rules allow a pause
(`core/arena.js canPause`: Rowan free, no tell, no hold), and the fight waits while they are open, so a draught is never free in a
tell. The controls are taught once, in an (i) help box, never in Rowan's thoughts. The test hook and the menu battle's set-up win
need the same things from the arena (step 965, step 964).

**What to do:**

1.  Import `remove` from `../core/bag.js` and `potionList` from `./battle.js` (the menu battle's list, shared, step 958).
2.  Keep the open fight's dice (`spec.dice`), a pending choice for the next step that runs (`drink`: a heal, `run`: true), the open
    menu, and whether the (i) help is open; reset them in `open`.
3.  `open`: after the mode is pushed, make the promise of the end; then, when `state.seen.ids` lacks `help:arena`: mark the help
    open, `await engine.talk.say(T.controls_help.pages, null, null, {help: T.controls_help.help})`, add `help:arena` to
    `state.seen.ids` (making the list if missing), mark the help closed. Return the promise of the end.
4.  The mode's `press`: with the menu open, the menu's keys; else `a` keeps the A press, `b` opens the menu.
5.  The menu opens only when a fight is open, not over, the help is closed and `canPause(a)`: a panel at `layouts.arena.menu.panel`
    and a list at `menu.list` (gap `menu.gap`, on `layouts.arena.layer`) of `T.item`, and `T.run` unless the foe is a boss. Its
    keys: up/down move; `b` closes it, nothing spent; `a` on Run: `pending.run`, close; `a` on Item: with no draught
    (`potionList`), a label `T.none` at `menu.note`, the menu stays; else a second list at `menu.potions`, rows `"<name> x<count>"`,
    whose up/down move, `b` goes back to the menu, `a` drinks: the heal rolled `dice.roll(item.effect.heal)`, the draught removed from
    the bag (`quaff`), `pending.drink` set, the menu closed.
6.  `keysNow` adds `pending.drink` and `pending.run` to the step's keys and clears them. `update` does nothing while the help or the
    menu is open (the time is not kept).
7.  `stepN`: throws while the help or the menu is open; `drink` is now an item id: with `drink` or `run` when `canPause` is false it
    throws, taking no step; a `drink` that is not a draught in the bag (`potionList`) throws; else the draught is quaffed before the
    first step. The first step also takes a pending menu choice. Nothing is drunk and no step is taken when it throws.
8.  `winNow()`: false with no fight or a fight over; else closes the menu, the foe's HP to 0, its state `dead`, `over` `won`, the
    screen drawn, open's promise resolved `won`; true. `view()` adds `menu` and `help` (booleans). `close()` closes the menu.
    The returned object adds `winNow`.

**Not changed:** `core/arena.js`, every other file.

Test: `node plans/v2-arena-menu/tests/step-963.mjs`

Reference:

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -6,6 +6,8 @@
 // already does; nothing of Solarus's or Tuxemon's code (both GPLv3; the engine is MIT).
 import { newArena, step, canPause, BODY } from '../core/arena.js';
 import { outfit } from '../core/hero.js';
+import { remove } from '../core/bag.js';
+import { potionList } from './battle.js';
 
 // Time is kept in sixtieths of a microsecond, so one step (1/60 s) is a whole 1 000 000 and frames of 1/60 s and 1/30 s are whole
 // numbers of steps (in whole microseconds a 1/30 s frame, 33 333, falls short of two steps). At most 4 steps run in one frame (a long
@@ -43,9 +45,11 @@
 }
 
 /**
- * createArena(engine) -> {open(spec), update(ms), stepN(n, keys), view(), close()}
+ * createArena(engine) -> {open(spec), update(ms), stepN(n, keys), view(), winNow(), close()}
  * open(spec): draws the fight and resolves with 'won', 'lost' or 'fled' when it is over (the screen stays until close()).
  * update(ms): every frame (main.js), the frame's time: the steps it holds, at most 4. stepN(n, keys): the test hook's stepping.
+ * B opens the options (Item, and Run unless the foe is a boss) when core/arena.js canPause says so; the fight waits while they are
+ * open (design action-battle, "The B menu", step 963). winNow(): a test set-up, the foe falls at once.
  */
 export function createArena(engine) {
   const content = engine.content, cast = content.cast, L = content.layouts.arena, T = content.texts.battle;
@@ -57,6 +61,10 @@
   let die = null;         // {e: the roll, text: its word, face and label: the two texts}; shown while the roll's hold lasts
   let floats = [];        // {handle, left, x, y}
   let drinking = false, moved = 0, last = null;
+  let dice = null;        // the fight's own dice (the spec's): a draught's heal is rolled on them
+  let pending = {};       // a drink (its heal) or a run chosen in the B menu, for the next step that runs
+  let menu = null;        // the B menu while it is open: {panel, list, rows, potions: null | {list, ids}, note}
+  let helping = false;    // the (i) help is open: nothing steps
 
   const ink = (s) => parseInt(String(s).slice(1), 16);
   const fs = () => (frames ? 1 : L.foe.scale);
@@ -76,6 +84,7 @@
     a = newArena(built.input);
     frames = built.frames; log = []; lastRoll = null;
     units = 0; press = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
+    dice = spec.dice; pending = {}; menu = null; helping = false;
     const layer = L.layer;
     await engine.screen.loadImage(built.picture, built.picture);
     h.picture = engine.draw.image(layer, built.picture, 0, 0);
@@ -99,21 +108,84 @@
     h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
     h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
     // named 'battle', as the menu battle's mode is, so what looks for that name keeps working
-    h.mode = { name: 'battle', press(action) { if (action === 'a') press = true; } };
+    h.mode = { name: 'battle', press(action) {
+      if (menu) return menuKey(action);
+      if (action === 'a') press = true;
+      else if (action === 'b') openMenu();
+    } };
     engine.input.push(h.mode);
-    return new Promise((resolve) => { done = resolve; });
+    const ended = new Promise((resolve) => { done = resolve; });
+    // the (i) help, once, on the first arena fight: before the first step, and nothing steps until it is closed (design: the data)
+    const seen = engine.state.seen;
+    if (!(seen.ids && seen.ids.includes('help:arena'))) {
+      const help = T.controls_help;
+      helping = true;
+      await engine.talk.say(help.pages, null, null, { help: help.help });
+      if (!seen.ids) seen.ids = [];
+      if (!seen.ids.includes('help:arena')) seen.ids.push('help:arena');
+      helping = false;
+    }
+    return ended;
+  }
+
+  /** The B menu (design action-battle, "The B menu"): it opens only when the rules allow a pause (canPause: Rowan free, no tell,
+   *  no hold); Item and, unless the foe is a boss, Run, from texts.json battle. */
+  function openMenu() {
+    if (!a || a.over || helping || !canPause(a)) return;
+    const M = L.menu, rows = a.boss ? [T.item] : [T.item, T.run];
+    const panel = parts.panel(engine, M.panel, { layer: L.layer });
+    const list = parts.list(engine, M.list, rows, { gap: M.gap, layer: L.layer });
+    menu = { panel, list, rows, potions: null, note: null };
+  }
+
+  function closeMenu() {
+    if (!menu) return;
+    if (menu.potions) menu.potions.list.destroy();
+    if (menu.note) menu.note.destroy();
+    menu.list.destroy(); menu.panel.destroy();
+    menu = null;
+  }
+
+  /** A draught from the bag: its heal rolled on the fight's dice, and it leaves the bag. */
+  function quaff(id) {
+    const heal = dice.roll(content.items[id].effect.heal);
+    remove(engine.state, id, 1);
+    return heal;
+  }
+
+  function menuKey(action) {
+    const P = menu.potions;
+    if (P) {
+      if (action === 'up' || action === 'down') P.list.move(action === 'up' ? -1 : 1);
+      else if (action === 'b') { P.list.destroy(); menu.potions = null; }
+      else if (action === 'a') { pending.drink = quaff(P.ids[P.list.index()]); closeMenu(); }
+      return;
+    }
+    if (action === 'up' || action === 'down') { menu.list.move(action === 'up' ? -1 : 1); return; }
+    if (action === 'b') { closeMenu(); return; }
+    if (action !== 'a') return;
+    const row = menu.rows[menu.list.index()];
+    if (row === T.run) { pending.run = true; closeMenu(); return; }
+    // Item: the bag's draughts (the menu battle's list, shared), or the words for none; the menu stays
+    const ids = potionList(engine.state, content.items);
+    if (menu.note) { menu.note.destroy(); menu.note = null; }
+    if (ids.length === 0) { menu.note = parts.label(engine, L.menu.note, T.none, { layer: L.layer }); return; }
+    const rows = ids.map((id) => content.items[id].name + ' x' + engine.state.bag[id]);
+    menu.potions = { ids, list: parts.list(engine, L.menu.potions, rows, { gap: L.menu.gap, layer: L.layer }) };
   }
 
   /** The keys of the step that runs now: the arrows held, and A when it was pressed since the last step that ran. */
   function keysNow() {
     const d = (k) => !!(engine.input.down && engine.input.down(k));
     const keys = { dx: (d('right') ? 1 : 0) - (d('left') ? 1 : 0), dy: (d('down') ? 1 : 0) - (d('up') ? 1 : 0), a: press };
-    press = false;
+    if (pending.drink !== undefined) keys.drink = pending.drink;
+    if (pending.run) keys.run = true;
+    press = false; pending = {};
     return keys;
   }
 
   function update(ms) {
-    if (!a || a.over || manual) return;
+    if (!a || a.over || manual || helping || menu) return;
     if (!Number.isFinite(ms) || ms < 0) throw new Error('bad frame time: ' + JSON.stringify(ms));
     units += Math.round(ms * 60000);
     for (let n = 0; n < MAX_STEPS && units >= STEP_UNITS && !a.over; n++) {
@@ -124,15 +196,34 @@
   }
 
   /** The test hook's stepping (design: actions.arenaStep): from the first call on, the frames no longer step this fight. dx and dy
-   *  hold for all n steps; a, drink (a heal) and run apply to the first step only. The events of every step, in order. */
+   *  hold for all n steps; a, drink and run apply to the first step only. drink is an item id from the bag: as in the B menu, its
+   *  heal is rolled on the fight's dice and it leaves the bag. drink and run throw, taking no step, when the rules allow no pause;
+   *  everything throws while the (i) help or the B menu is open. The events of every step, in order. */
   function stepN(n, keys) {
     if (!a) throw new Error('no arena fight is open');
     if (!Number.isInteger(n) || n < 1) throw new Error('bad step count: ' + JSON.stringify(n));
-    manual = true;
+    if (helping) throw new Error('the (i) help is open');
+    if (menu) throw new Error('the B menu is open');
     const k = keys || {}, all = [];
+    if ((k.drink !== undefined || k.run) && !canPause(a)) throw new Error('no pause now: ' + (k.run ? 'run' : 'drink') + ' refused');
+    let heal;
+    if (k.drink !== undefined) {
+      const item = content.items[k.drink];
+      if (!item || !(engine.state.bag[k.drink] > 0) || !potionList(engine.state, content.items).includes(k.drink)) {
+        throw new Error('not a draught in the bag: ' + JSON.stringify(k.drink));
+      }
+      heal = quaff(k.drink);
+    }
+    manual = true;
     for (let i = 0; i < n && !a.over; i++) {
       const ks = { dx: k.dx || 0, dy: k.dy || 0 };
-      if (i === 0) { if (k.a) ks.a = true; if (k.drink !== undefined) ks.drink = k.drink; if (k.run) ks.run = true; }
+      if (i === 0) {
+        if (k.a) ks.a = true;
+        // a drink or a run chosen in the B menu goes with the next step, as it does with the frames
+        if (heal !== undefined) ks.drink = heal; else if (pending.drink !== undefined) ks.drink = pending.drink;
+        if (k.run || pending.run) ks.run = true;
+        pending = {};
+      }
       all.push(...one(ks));
     }
     return all;
@@ -228,13 +319,26 @@
   function view() {
     if (!a) return null;
     const side = (s) => ({ x: s.x, y: s.y, hp: s.hp, maxHp: s.maxHp, state: s.state });
-    return { steps: a.steps, hold: a.hold, over: a.over, canPause: canPause(a), boss: a.boss,
+    return { steps: a.steps, hold: a.hold, over: a.over, canPause: canPause(a), boss: a.boss, menu: !!menu, help: helping,
       hero: { ...side(a.hero), face: a.hero.face }, foe: { ...side(a.foe), bold: a.foe.bold }, log: [...log], lastRoll };
   }
 
+  /** A test set-up (hook.js actions.winBattle, through systems/battle.js win()): the foe falls at once and the fight ends 'won'.
+   *  False when no fight is open or it is already over. */
+  function winNow() {
+    if (!a || a.over) return false;
+    closeMenu();
+    a.foe.hp = 0; a.foe.state = 'dead'; a.over = 'won';
+    told({ kind: 'over', result: 'won' });
+    if (last) draw();
+    if (done) { const d = done; done = null; d('won'); }
+    return true;
+  }
+
   /** Take the screen down (the caller ends the fight: card V2AM). */
   function close() {
     if (!a) return;
+    closeMenu();
     for (const k of Object.keys(h)) if (h[k] && typeof h[k].destroy === 'function') h[k].destroy();
     if (die) { die.face.destroy(); die.label.destroy(); die = null; }
     for (const f of floats) f.handle.destroy();
@@ -243,5 +347,5 @@
     h = {}; a = null; done = null;
   }
 
-  return { open, update, stepN, view, close, active: () => !!a };
+  return { open, update, stepN, view, winNow, close, active: () => !!a };
 }
```
