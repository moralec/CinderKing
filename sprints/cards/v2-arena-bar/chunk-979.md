# Step 979: the checks of the B menu's new data (a cream box style, the dim, the bar of things to use)

Change `core/content.js` only.

**Why:** design action-battle, addendum E (docs/designs/action-battle/addendum-e-menu.md, approved 8 Dec), after the author played
the arena on the handheld: "Action menu in fights is not white and difficult to navigate (I suggest items and run, and items opens
a visual bar with things you can use)". Step 980 draws it; this step checks its data first, so a slip in layouts.json is a clear
ContentError and not a broken screen.

**What to do** in `_checkArenaLayout`:

1.  The sound moments gain `'cursor'` (the sound when the menu's cursor moves).
2.  Before the `L.win` block, when `L.menu` is there: an object; `panel` and `list` rects; `gap` a whole number 1-64.
    `style` when there: a string naming an object in `layouts.parts` whose `fill` and `edge` are colours ('parts.<style>.fill'
    in the error). `dim` when there: a number 0-1. `bar` when there: an object with `panel` a rect; `slots` whole 1-12;
    `first`, `icon`, `count`, `name`, `more_left`, `more_right` spots; `slot` [w, h] whole 4-64; `step` whole 1-128;
    `line` whole 1-64; `chosen_fill`, `frame_ink`, `slot_fill`, `slot_edge`, `what_ink` colours; and texts
    `battle.heals` words with `{heal}` in them.
3.  The comment over the function names the new fields (Addendum E).

Today's menu data (panel, list, potions, note, gap) still loads.

**Test:** `node plans/v2-arena-bar/tests/step-979.mjs`

## Reference diff

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -148,6 +148,10 @@
  * screen pixels from the target, scale: 1 to 4, face_scale?: 1 to 4, and picture {sheet, size [w, h], tumble, face, nat20?: frame
  * lists, face_at, nat20_at?: [x, y] inside it} or size: pixels 8 to 64} beats?: {land, bonus, total, word}: parts of the hold, in that order, below 1} with inks face, number, nat20, text, total, ac and texts battle.ac;
  * word {at: [x, y], scale: 1 to 8, life: seconds, grow: seconds} with inks edge, hit, miss, crit; shake {px: 1 to 8, time: seconds}.
+ * Addendum E: sounds may name the moment cursor; menu {panel, list: rects, gap: whole 1 to 64, style?: a layouts.parts panel style
+ * with fill and edge '#rrggbb', dim?: 0 to 1, bar?: {panel: rect, slots: 1 to 12, first, icon, count, name, more_left, more_right:
+ * [x, y], slot: [w, h] 4 to 64, step: 1 to 128, line: 1 to 64, chosen_fill, frame_ink, slot_fill, slot_edge, what_ink: '#rrggbb'}
+ * with texts battle.heals ({heal})}.
  */
 function _checkArenaLayout(layouts, file, audio, texts) {
   const L = layouts && layouts.arena;
@@ -195,7 +199,7 @@
   }
   if (L.sounds !== undefined) {
     object(L.sounds, 'arena.sounds');
-    const moments = ['alert', 'swing', 'foe', 'dice', 'hit', 'miss', 'crit', 'drink', 'win', 'reward', 'lose'];
+    const moments = ['alert', 'swing', 'foe', 'dice', 'hit', 'miss', 'crit', 'drink', 'win', 'reward', 'lose', 'cursor'];
     const have = (audio && audio.sounds) || {};
     for (const [k, v] of Object.entries(L.sounds)) {
       if (k === 'note') continue;
@@ -203,6 +207,35 @@
       if (typeof v !== 'string' || !Object.prototype.hasOwnProperty.call(have, v)) throw bad('arena.sounds.' + k, v, 'must name a sound in audio.json sounds');
     }
   }
+  // addendum E: the B menu's box (a layouts.parts panel style, a dim) and the bar of things to use
+  if (L.menu !== undefined) {
+    const M = L.menu;
+    object(M, 'arena.menu');
+    rect(M.panel, 'arena.menu.panel');
+    rect(M.list, 'arena.menu.list');
+    whole(M.gap, 'arena.menu.gap', 1, 64);
+    const colour = (v, field) => { if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad(field, v, "must be a colour '#rrggbb'"); };
+    if (M.style !== undefined) {
+      const S = layouts.parts && layouts.parts[M.style];
+      if (typeof M.style !== 'string' || !S || typeof S !== 'object' || Array.isArray(S)) throw bad('arena.menu.style', M.style, 'must name a panel style in layouts.parts');
+      colour(S.fill, 'parts.' + M.style + '.fill');
+      colour(S.edge, 'parts.' + M.style + '.edge');
+    }
+    if (M.dim !== undefined && !(typeof M.dim === 'number' && Number.isFinite(M.dim) && M.dim >= 0 && M.dim <= 1)) throw bad('arena.menu.dim', M.dim, 'must be a number from 0 to 1');
+    if (M.bar !== undefined) {
+      const B = M.bar;
+      object(B, 'arena.menu.bar');
+      rect(B.panel, 'arena.menu.bar.panel');
+      whole(B.slots, 'arena.menu.bar.slots', 1, 12);
+      for (const k of ['first', 'icon', 'count', 'name', 'more_left', 'more_right']) spot(B[k], 'arena.menu.bar.' + k);
+      if (!Array.isArray(B.slot) || B.slot.length !== 2 || !B.slot.every((n) => Number.isInteger(n) && n >= 4 && n <= 64)) throw bad('arena.menu.bar.slot', B.slot, 'must be [w, h], whole numbers from 4 to 64');
+      whole(B.step, 'arena.menu.bar.step', 1, 128);
+      whole(B.line, 'arena.menu.bar.line', 1, 64);
+      for (const k of ['chosen_fill', 'frame_ink', 'slot_fill', 'slot_edge', 'what_ink']) colour(B[k], 'arena.menu.bar.' + k);
+      const heals = texts && texts.battle && texts.battle.heals;
+      if (typeof heals !== 'string' || !heals.includes('{heal}')) throw bad('texts battle.heals', heals, 'must be words with {heal} in them (arena.menu.bar needs it)');
+    }
+  }
   if (L.win !== undefined) {
     object(L.win, 'arena.win');
     for (const k of ['blink', 'fade', 'pause', 'fanfare', 'gap', 'hold', 'out']) secs(L.win[k], 'arena.win.' + k, 0);
```
