# Step 978: the win's rewards as big edged words over Rowan's head; the roll's beats as data

Change `systems/arena.js` and `core/content.js` only.

**Why:** design action-battle, addendum D, change 5 (the win), after the author watched a recorded fight next to the approved
mock-up (7 Dec): "Let's fix the text position and size. That is the most obvious fix". The XP and gold came up in the map's small
type, off to Rowan's side; the mock-up has them big, edged and over his head, one under the other.

**What to do** (only when layouts.json `arena.win.rewards` is there; without it the win shows `engine.gains` as now):

1.  `systems/arena.js`: a helper `bigText(str, x, y, ink, k)` that writes the words at scale k with four copies in
    `inks.edge` one half k (at least 1) off on the four sides, then the words in their ink; it returns `[{h, x, y}]`.
    `drawWord` uses it in place of its own edge code (the same output).
2.  In `reward()`, with `R = win.rewards` {dy, scale, line, rise}: for each gain, its line from texts `battle.reward` (xp and
    gold: `{n}`; an item: `{name}`, the item's name), in `inks.xp`, `inks.gold` or `inks.text`; centred on Rowan's x
    (kept 4 px inside the screen), the lines `line` px apart, the last one `dy` px above his picture's top; one a
    `win.gap` s with the reward sound. Then over `win.hold` they rise `rise` px (a frame each 1/30 s). Kept in `prize` and
    destroyed by `close()`.
3.  The roll's beats (the author, same day: "The rolling is a bit too quick? Let's measure side to side to match it"): a constant
    `BEATS = {land: 0.35, bonus: 0.5, total: 0.65, word: 0.8}` and in `drawRoll()` `B = L.roll.beats || BEATS` in place of the
    four fixed parts of the hold. Without `roll.beats` nothing changes.
4.  `core/content.js` `_checkArenaLayout`: `roll.beats` when there: an object with land, bonus, total and word, each a number from
    the one before (land from 0) to below 1. And `win.rewards` when there: an object; dy 0-64, scale 1-4, line 8-64, rise 0-32,
    whole numbers; inks xp, gold, text, edge; texts `battle.reward` xp and gold with `{n}`, item with `{name}`.

**Test:** `node plans/v2-arena-words/tests/step-978.mjs` (also run step-977: the old way must still pass).

## Reference diff

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -95,6 +95,7 @@
   let jolt = 0;           // addendum D: steps left of a critical's shake
   let jx = 0, jy = 0;     // addendum D: the shake's offset now, screen pixels
   let quick = false;      // winNow (a test set-up) ended the fight: no reward show
+  let prize = [];         // addendum D: the win's reward lines over Rowan: [{h, x, y}] handles with their places
 
   const ink = (s) => parseInt(String(s).slice(1), 16);
   const ticks = (sec) => Math.max(1, Math.round(sec * 60));
@@ -140,7 +141,7 @@
     units = 0; press = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
     dice = spec.dice; pending = {}; menu = null; helping = false;
     lunge = {}; off = { hero: [0, 0], foe: [0, 0] }; shown = { hero: a.hero.hp, foe: a.foe.hp }; bars = {}; flash = {};
-    roll = null; word = null; jolt = 0; jx = 0; jy = 0; quick = false;
+    roll = null; word = null; jolt = 0; jx = 0; jy = 0; quick = false; prize = [];
     // addendum D: the warning before the fight (layouts.arena.intro): its sound, the screen flashing white, black bars closing
     // from the top and the bottom; the fight is drawn behind them, and they open on it before the first step
     const curtain = L.intro ? await introClose() : null;
@@ -506,7 +507,11 @@
     drawBars();
   }
 
-  /** Addendum D, the roll in full (layouts.arena.roll), drawn each step of its hold over the target: the die, which tumbles for the
+  /** The roll's beats as parts of its hold when layouts.arena.roll.beats is not given (addendum D). */
+  const BEATS = { land: 0.35, bonus: 0.5, total: 0.65, word: 0.8 };
+
+  /** Addendum D, the roll in full (layouts.arena.roll), drawn each step of its hold over the target, at its beats (roll.beats
+   *  {land, bonus, total, word}: parts of the hold, else BEATS; the percentages below are BEATS'): the die, which tumbles for the
    *  first 35% of the hold, then lands on the d20 (its number in inks.nat20 for a 20, else inks.number, at roll.face_scale, else
    *  roll.scale; on a picture, its box's middle and top at the picture's face_at, or nat20_at for a 20; on the box, centred); from 50% the bonus beside it ("+5", inks.text); from 65% the total
    *  ("= 19", inks.total) and under the die the AC to reach (texts battle.ac, inks.ac); from 80% the result (said). The die is
@@ -523,7 +528,7 @@
     const at = textAt(R.on, Lr.at);
     const x = Math.max(4, Math.min(engine.screen.w - 4 - width, at[0])), y = Math.max(0, at[1]);
     const ty = y + Math.round((dh - FS * k) / 2);
-    const landed = el >= Math.round(n * 0.35), nat = landed && R.e.d20 === 20;
+    const B = Lr.beats || BEATS, landed = el >= Math.round(n * B.land), nat = landed && R.e.d20 === 20;
     if (P) {
       // the die's picture (roll.picture): its tumble frames in turn, a new one every 3 steps; landed, its face (nat20 for a 20)
       const list = landed ? (nat && P.nat20 ? P.nat20 : P.face) : P.tumble;
@@ -545,12 +550,12 @@
         R.landed = landed;
       }
     }
-    if (el >= Math.round(n * 0.5) && !R.hs.bonus) R.hs.bonus = engine.text.write(L.layer, x + dw + FS * k, ty, bonusS, { ink: L.inks.text, scale: k });
-    if (el >= Math.round(n * 0.65) && !R.hs.total) {
+    if (el >= Math.round(n * B.bonus) && !R.hs.bonus) R.hs.bonus = engine.text.write(L.layer, x + dw + FS * k, ty, bonusS, { ink: L.inks.text, scale: k });
+    if (el >= Math.round(n * B.total) && !R.hs.total) {
       R.hs.total = engine.text.write(L.layer, x + dw + FS * k * (2 + bonusS.length), ty, totalS, { ink: L.inks.total, scale: k });
       R.hs.ac = engine.text.write(L.layer, x, y + dh + 3, T.ac.replace('{ac}', String(R.ac)), { ink: L.inks.ac });
     }
-    if (el >= Math.round(n * 0.8) && !R.done) { R.done = true; said(R.e, R.said); }
+    if (el >= Math.round(n * B.word) && !R.done) { R.done = true; said(R.e, R.said); }
   }
 
   function clearRoll() {
@@ -575,14 +580,23 @@
     const k = word.n - word.left < word.g ? Math.min(fit + 1, most) : fit;
     if (k !== word.k) {
       for (const t of word.hs) t.destroy();
-      const x = Math.round(W.at[0] - len * FS * k / 2), y = Math.max(0, Math.round(W.at[1] - (k - fit) * FS / 2)), o = Math.max(1, Math.round(k / 2));
-      word.hs = [[-o, 0], [o, 0], [0, -o], [0, o]].map(([dx, dy]) => engine.text.write(L.layer, x + dx, y + dy, word.str, { ink: L.inks.edge, scale: k }));
-      word.hs.push(engine.text.write(L.layer, x, y, word.str, { ink: word.ink, scale: k }));
+      const x = Math.round(W.at[0] - len * FS * k / 2), y = Math.max(0, Math.round(W.at[1] - (k - fit) * FS / 2));
+      word.hs = bigText(word.str, x, y, word.ink, k).map((t) => t.h);
       word.k = k;
     }
     if (--word.left <= 0) clearWord();
   }
 
+  /** Addendum D: words at k times the font with an edge of inks.edge one half k wide on four sides: the four edge copies, then the
+   *  words in their ink. [{h, x, y}]: each handle with its place. */
+  function bigText(str, x, y, ink, k) {
+    const o = Math.max(1, Math.round(k / 2));
+    const at = [[x - o, y], [x + o, y], [x, y - o], [x, y + o]];
+    const out = at.map(([tx, ty]) => ({ h: engine.text.write(L.layer, tx, ty, str, { ink: L.inks.edge, scale: k }), x: tx, y: ty }));
+    out.push({ h: engine.text.write(L.layer, x, y, str, { ink, scale: k }), x, y });
+    return out;
+  }
+
   function clearWord() {
     if (!word) return;
     for (const t of word.hs) t.destroy();
@@ -592,8 +606,8 @@
   /**
    * Addendum D, the win (layouts.arena.win), after open() has resolved 'won' and before close(): the foe blinks for win.blink s
    * and fades out over win.fade s; a quiet win.pause s; the win sound; after win.fanfare s the gains float up over Rowan
-   * (engine.gains.show at his picture's top middle, on the arena's layer, unstacked), with the reward sound, and again every
-   * win.gap s while they show; the screen holds win.hold s, then fades to black over win.out s (engine.fx). Resolves true when
+   * with the reward sound, one a win.gap s: with win.rewards the arena's own big edged lines over his head (see below), rising
+   * win.rewards.rise px over the hold; without it engine.gains.show at his picture's top middle, on the arena's layer, unstacked; the screen holds win.hold s, then fades to black over win.out s (engine.fx). Resolves true when
    * done. False at once, showing nothing, when the game has no win look, the fight was not won, or winNow ended it.
    */
   async function reward(gains) {
@@ -611,12 +625,33 @@
     play('win');
     await wait(W.fanfare);
     const list = (gains || []).filter((g) => g && (g.kind === 'item' || g.n > 0));
-    if (list.length && engine.gains) {
+    const R = W.rewards;
+    if (list.length && R) {
+      // the arena's own reward lines (win.rewards): texts battle.reward xp, gold, item; big and edged, each centred over Rowan's
+      // body, one under the other, the last win.rewards.dy above his picture's top; one a win.gap s, each with its sound
+      const cx = Math.round(sx(a.hero.x)), k = R.scale, top = heroAt()[1] - R.dy - list.length * R.line;
+      for (let i = 0; i < list.length; i++) {
+        const g = list[i], TR = T.reward;
+        const str = g.kind === 'item' ? TR.item.replace('{name}', (content.items[g.id] && content.items[g.id].name) || g.id) : TR[g.kind].replace('{n}', String(g.n));
+        const w = [...str].length * FS * k, x = Math.max(4, Math.min(engine.screen.w - 4 - w, cx - Math.round(w / 2)));
+        prize.push(...bigText(str, x, top + i * R.line, L.inks[g.kind === 'item' ? 'text' : g.kind], k));
+        play('reward');
+        if (i < list.length - 1) await wait(W.gap);
+      }
+    } else if (list.length && engine.gains) {
       const top = heroAt()[1];
       engine.gains.show(list, { at: { x: Math.round(sx(a.hero.x)), y: top }, layer: L.layer, stack: false });
       for (let i = 0; i < list.length; i++) { play('reward'); if (i < list.length - 1) await wait(W.gap); }
     }
-    await wait(W.hold);
+    if (prize.length && R.rise) {
+      // they rise win.rewards.rise px over the hold
+      const m = Math.max(1, Math.round(W.hold * 30));
+      for (let j = 1; j <= m; j++) {
+        const r = Math.round(R.rise * j / m);
+        for (const t of prize) t.h.move(t.x, t.y - r);
+        await wait(1 / 30);
+      }
+    } else await wait(W.hold);
     if (engine.fx && W.out) await engine.fx.fade('out', Math.round(W.out * 1000));
     return true;
   }
@@ -676,6 +711,8 @@
     for (const k of Object.keys(h)) if (h[k] && typeof h[k].destroy === 'function') h[k].destroy();
     if (die) { die.face.destroy(); die.label.destroy(); die = null; }
     clearRoll(); clearWord(); jolt = 0; jx = 0; jy = 0;
+    for (const t of prize) t.h.destroy();
+    prize = [];
     for (const f of floats) f.handle.destroy();
     floats = [];
     if (h.chipHero) h.chipHero.destroy();
--- a/core/content.js
+++ b/core/content.js
@@ -142,9 +142,11 @@
  * Addendum B: lunge, room pixels a strike's picture slides forward, more than 0; hpbar {drain, flash}, seconds (drain more than 0,
  * flash 0 or more), with inks.chip and inks.flash as '#rrggbb'.
  * Addendum D: intro {flashes: 0 to 6, flash, bars: seconds}; sounds {moment: an audio.json sounds id}, the moments alert, swing,
- * foe, dice, hit, miss, crit, drink, win, reward, lose; win {blink, fade, pause, fanfare, gap, hold, out: seconds}; roll {at: [dx, dy]
+ * foe, dice, hit, miss, crit, drink, win, reward, lose; win {blink, fade, pause, fanfare, gap, hold, out: seconds; rewards?: {dy: 0 to
+ * 64, scale: 1 to 4, line: 8 to 64, rise: 0 to 32 pixels} with inks xp, gold, text, edge and texts battle.reward xp, gold ({n}) and
+ * item ({name})}; roll {at: [dx, dy]
  * screen pixels from the target, scale: 1 to 4, face_scale?: 1 to 4, and picture {sheet, size [w, h], tumble, face, nat20?: frame
- * lists, face_at, nat20_at?: [x, y] inside it} or size: pixels 8 to 64} with inks face, number, nat20, text, total, ac and texts battle.ac;
+ * lists, face_at, nat20_at?: [x, y] inside it} or size: pixels 8 to 64} beats?: {land, bonus, total, word}: parts of the hold, in that order, below 1} with inks face, number, nat20, text, total, ac and texts battle.ac;
  * word {at: [x, y], scale: 1 to 8, life: seconds, grow: seconds} with inks edge, hit, miss, crit; shake {px: 1 to 8, time: seconds}.
  */
 function _checkArenaLayout(layouts, file, audio, texts) {
@@ -204,12 +206,36 @@
   if (L.win !== undefined) {
     object(L.win, 'arena.win');
     for (const k of ['blink', 'fade', 'pause', 'fanfare', 'gap', 'hold', 'out']) secs(L.win[k], 'arena.win.' + k, 0);
+    const R = L.win.rewards;
+    if (R !== undefined) {
+      object(R, 'arena.win.rewards');
+      whole(R.dy, 'arena.win.rewards.dy', 0, 64);
+      whole(R.scale, 'arena.win.rewards.scale', 1, 4);
+      whole(R.line, 'arena.win.rewards.line', 8, 64);
+      whole(R.rise, 'arena.win.rewards.rise', 0, 32);
+      inks(['xp', 'gold', 'text', 'edge'], 'win.rewards');
+      const TR = texts && texts.battle && texts.battle.reward;
+      for (const [k, slot] of [['xp', '{n}'], ['gold', '{n}'], ['item', '{name}']]) {
+        const v = TR && TR[k];
+        if (typeof v !== 'string' || !v.includes(slot)) throw bad('texts battle.reward.' + k, v, `must be words with ${slot} in them (arena.win.rewards needs it)`);
+      }
+    }
   }
   if (L.roll !== undefined) {
     object(L.roll, 'arena.roll');
     if (!Array.isArray(L.roll.at) || L.roll.at.length !== 2 || !L.roll.at.every((n) => typeof n === 'number' && Number.isFinite(n))) throw bad('arena.roll.at', L.roll.at, 'must be [dx, dy] in screen pixels');
     whole(L.roll.scale, 'arena.roll.scale', 1, 4);
     if (L.roll.face_scale !== undefined) whole(L.roll.face_scale, 'arena.roll.face_scale', 1, 4);
+    const BT = L.roll.beats;
+    if (BT !== undefined) {
+      object(BT, 'arena.roll.beats');
+      let last = 0;
+      for (const k of ['land', 'bonus', 'total', 'word']) {
+        const v = BT[k];
+        if (typeof v !== 'number' || !(v >= last && v < 1)) throw bad('arena.roll.beats.' + k, v, `must be a part of the hold from ${last} to below 1, in the order land, bonus, total, word`);
+        last = v;
+      }
+    }
     const P = L.roll.picture;
     if (P === undefined) whole(L.roll.size, 'arena.roll.size', 8, 64);
     else {
```
