# Step 895: pages/sheet.js, the character sheet inline

Change `pages/sheet.js` only. Read `layouts.character` (= L) in place of `layouts.sheet`; the words stay `texts.sheet` (= T).

**What it is:** the sheet in the same frame as the item screen (board/designs/inline-all "Character", approved 29 Nov; `shots/approved-inline-all.png`):
the ground, a panel and a bottom strip, the title in capitals, no keys line (the author, 29 Nov: "remove any 'B: Back' messages as this is universal").
Draw with `panel` and `label` from `./parts.js` (the same parts `pages/itemscreen.js` uses); do not import itemscreen.js.

**Draw, in order (all numbers from L):**
1. `engine.draw.rect('page', 0, 0, W, H, L.ground)`; `panel(engine, L.panel, {style: parts.card})`; `panel(engine, L.strip, {style: parts.card})`.
2. Title: `tpl(T.title, {name, cls}).toUpperCase()` at `L.title`, ink `parts.title_ink` ("ROWAN, RANGER").
3. Portrait square: a box at `L.portrait - 1`, 66x66, fill `L.portrait_back`, edge `L.frame`, radius 0; then the portrait at `L.portrait` as today
   (keep today's `undo` on a failed picture).
4. `tpl(T.level, {level})` at `L.level`.
5. HP then XP: label (`T.hp`, `T.xp`) at `.label`; a bar: a box one pixel around `.bar` (fill `L.bar_back`, edge `L.bar_edge`, radius 0) and a fill
   rect `round(w * part)` wide, ink `.ink` (HP: `L.hp.low_ink` when part ≤ `L.hp.low`); value `hp/max` and `xp/next` (only `xp` at the last level) at `.value`.
6. The six scores at `[L.abilities.x, L.abilities.y + j * L.abilities.gap]`, in `L.abilities.order`, as today (`STR 16 +3`).
7. The four numbers, row j at `L.right.y + j * L.right.gap`: the soft label `T.labels[k]` at `L.right.x` (ink `parts.soft`), its value at
   `L.right.value_x`: attack `+5` (signed), damage, ac, speed `tpl(T.speed_value, {speed})`. Order `L.right.order`.
8. The strip, at `L.lines[0]`: `tpl(T.strip, {level, left: next - xp, next: level + 1})`, or `tpl(T.strip_max, {level})` at the last level.

**Remove:** the old back, the gold and coin, the two rules, the three headings, `T.foot` ("B: back"). The `icon` import goes. Keys: unchanged
(B closes once drawn, the HUD comes back over walk).

Reference: `sheet.diff`. Data: `data-proposal/install.py` (adds layouts.character, texts.sheet.labels/speed_value/strip/strip_max).
Test: `node plans/v2-inline-pages/tests/step-895.mjs` (sets the layout and words at runtime).
