# Step 977: systems/arena.js: the warning, the sounds, the roll in full, the big word, a critical's shake, the win's show

Change `systems/arena.js` only.

**Why:** design action-battle, addendum D (approved 7 Dec), changes 1 to 5, as the mock-up the author approved ("This is GREAT>
Approved", https://claude.ai/artifact/3PQWmpf6hCav1BFDzkqV5i); the die picture ("Lets generate a nice dice so it looks pro", its
numbers "super centered": "this is perfect").

**What to do** (each part only when its layouts.json arena field is there; without it, as today):

1.  **Sounds** (`sounds`): `play(moment)` plays `engine.audio.sound(L.sounds[moment])` when both are there. alert at the warning;
    swing at a swing or short; dice at every roll and foe at the foe's; hit, miss or crit at the result's moment; drink at a
    draught; lose at a lost fight's `over`; win and reward in the win's show.
2.  **The warning** (`intro`): in `open()`, before drawing: alert; `intro.flashes` times `engine.fx.flash(flash ms)` then a
    gap as long; two black rects on the `fade` layer close from the top and bottom to the screen's middle over `bars` s (a frame
    each 1/30 s, `engine.clock.after`). Then draw the fight as now, then the bars open over the same time and go; then the mode
    is pushed (no step before).
3.  **The roll in full** (`roll`): `told` keeps `roll` {e, on (the target), said (the word), bonus (Rowan's attack or the foe's
    attack bonus), ac (the target's), total} instead of the old die texts. `drawRoll()` each draw, with n = a.holdLen and el =
    n - a.hold: the die (the `picture` sprite, its sheet loaded in open(), tumble frames in turn every 3 steps; or a box of
    `size` with a tumbling number) over the target at textAt(on, roll.at), kept on the screen; from el >= round(n x 0.35) landed:
    face (nat20 for a 20) and the d20 written with its box's middle at face_at (nat20_at), at face_scale; from 0.5 the bonus,
    from 0.65 the total and texts battle.ac under the die; from 0.8 the result (`said`); gone when the hold ends.
4.  **The word** (`word`) and **shake** (`shake`): `said(e, text)`: the hit/miss/crit sound; the big word (scale fitted to the
    screen less 16 px, one larger for `grow` s when that fits, centred on word.at's x, four edge copies in inks.edge); for a
    critical, `jolt = ticks(shake.time)`: each draw moves the room and its picture by ±shake.px (and 1 px down every other two
    steps), and stops when the fight is over. The old die path (no `roll`) shows the big word at its SHOW moment instead of the
    small label when `word` is there.
5.  **The win** (`win`): `reward(gains)`, exported: false at once when not won, no win look, or ended by winNow; else the foe
    blinks (win.blink), fades (win.fade, by alpha when the handle has it), a pause, the win sound, after win.fanfare the gains
    shown together over Rowan (`engine.gains.show(list, {at: {x: his body's screen x, y: his picture's top}, layer, stack: false})`)
    with a reward sound for each (win.gap apart), then win.hold, then `engine.fx.fade('out', win.out)`; true.
6.  `close()` clears the roll, the word and the shake.

**Not changed:** the rules, the HP bars, the frames, the B menu, every other file.

Test: `node plans/v2-arena-feel/tests/step-977.mjs`

Reference:

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -60,11 +60,12 @@
 }
 
 /**
- * createArena(engine) -> {open(spec), update(ms), stepN(n, keys), view(), winNow(), close()}
+ * createArena(engine) -> {open(spec), update(ms), stepN(n, keys), view(), winNow(), reward(gains), close()}
  * open(spec): draws the fight and resolves with 'won', 'lost' or 'fled' when it is over (the screen stays until close()).
  * update(ms): every frame (main.js), the frame's time: the steps it holds, at most 4. stepN(n, keys): the test hook's stepping.
  * B opens the options (Item, and Run unless the foe is a boss) when core/arena.js canPause says so; the fight waits while they are
  * open (design action-battle, "The B menu", step 963). winNow(): a test set-up, the foe falls at once.
+ * reward(gains) (addendum D): the win's show, after open() resolved 'won', before close(); see reward below.
  */
 export function createArena(engine) {
   const content = engine.content, cast = content.cast, L = content.layouts.arena, T = content.texts.battle;
@@ -89,13 +90,22 @@
   let shown = {};         // {hero, foe}: the HP each bar shows
   let bars = {};          // {hero, foe}: {kind: 'hit' | 'heal', from, to, max, i, n} while a bar drains or fills
   let flash = {};         // {hero, foe}: steps left of the panel's flash
+  let roll = null;        // addendum D: the roll in full while its hold lasts: {e, on, bonus, ac, total, said, hs: {...}}
+  let word = null;        // addendum D: the big word: {str, ink, left, n, g, k, hs: [handles]}
+  let jolt = 0;           // addendum D: steps left of a critical's shake
+  let jx = 0, jy = 0;     // addendum D: the shake's offset now, screen pixels
+  let quick = false;      // winNow (a test set-up) ended the fight: no reward show
 
   const ink = (s) => parseInt(String(s).slice(1), 16);
   const ticks = (sec) => Math.max(1, Math.round(sec * 60));
   // Where the room is on the screen (design action-battle, addendum A): its top left at layouts.arena.at, drawn at
   // layouts.arena.zoom screen pixels a room pixel; left out, the screen's (0, 0) and 1, as before.
   const AT = L.at || [0, 0], ZOOM = L.zoom || 1, PIC = L.picture_at || AT;
-  const sx = (x) => AT[0] + x * ZOOM, sy = (y) => AT[1] + y * ZOOM;
+  const sx = (x) => AT[0] + jx + x * ZOOM, sy = (y) => AT[1] + jy + y * ZOOM;
+  const FS = (engine.config && engine.config.FONT && engine.config.FONT.size) || 8;   // the font's letter, screen pixels
+  // addendum D: a sound by its moment (layouts.arena.sounds names the audio.json sound); none when the game names none
+  const play = (moment) => { const id = L.sounds && L.sounds[moment]; if (id && engine.audio) engine.audio.sound(id); };
+  const wait = (sec) => engine.clock.after(Math.round(sec * 1000));
   const fs = () => (frames ? 1 : L.foe.scale) * ZOOM;
   // Rowan's picture: [scale, frame width, feet row, frame height]: his fight frames (feet on their bottom row, drawn at the zoom,
   // addendum C), else his overworld sprite at layouts arena hero.scale
@@ -130,6 +140,10 @@
     units = 0; press = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
     dice = spec.dice; pending = {}; menu = null; helping = false;
     lunge = {}; off = { hero: [0, 0], foe: [0, 0] }; shown = { hero: a.hero.hp, foe: a.foe.hp }; bars = {}; flash = {};
+    roll = null; word = null; jolt = 0; jx = 0; jy = 0; quick = false;
+    // addendum D: the warning before the fight (layouts.arena.intro): its sound, the screen flashing white, black bars closing
+    // from the top and the bottom; the fight is drawn behind them, and they open on it before the first step
+    const curtain = L.intro ? await introClose() : null;
     const layer = L.layer;
     await engine.screen.loadImage(built.picture, built.picture);
     h.picture = engine.draw.image(layer, built.picture, PIC[0], PIC[1]);
@@ -156,6 +170,8 @@
       foeSize = [P.size, P.size]; portrait = e.frame;
       h.foe = engine.draw.sprite(layer, P.sheet, e.frame, ...foeAt(), { scale: fs() });
     }
+    // addendum D: the die's picture, when the game has one
+    if (L.roll && L.roll.picture) await engine.screen.loadSheet(L.roll.picture.sheet, L.roll.picture.sheet, ...L.roll.picture.size);
     // the HP panels (layouts.arena.panels, addendum A): Rowan's name and HP numbers, the foe's name; under the bars
     foeName = (spec.foe && spec.foe.name) || spec.foeId;
     const PN = L.panels || {};
@@ -171,6 +187,7 @@
     }
     h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
     h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
+    if (curtain) await introOpen(curtain);
     // named 'battle', as the menu battle's mode is, so what looks for that name keeps working
     h.mode = { name: 'battle', press(action) {
       if (menu) return menuKey(action);
@@ -192,6 +209,30 @@
     return ended;
   }
 
+  /** Addendum D, the warning: the sound, intro.flashes white flashes of intro.flash s (each followed by as long a gap), then two
+   *  black bars on the fade layer close from the top and the bottom over intro.bars s, a frame every 1/30 s. */
+  async function introClose() {
+    const I = L.intro, W = engine.screen.w, HH = engine.screen.h;
+    play('alert');
+    for (let i = 0; i < I.flashes; i++) {
+      if (engine.fx) await engine.fx.flash(Math.round(I.flash * 1000)); else await wait(I.flash);
+      await wait(I.flash);
+    }
+    const c = { hs: [], n: Math.max(1, Math.round(I.bars * 30)) };
+    c.shut = (k) => {
+      for (const r of c.hs) r.destroy();
+      const hh = Math.round(HH / 2 * k);
+      c.hs = hh > 0 ? [engine.draw.rect('fade', 0, 0, W, hh, 0x000000, 1), engine.draw.rect('fade', 0, HH - hh, W, hh, 0x000000, 1)] : [];
+    };
+    for (let i = 1; i <= c.n; i++) { c.shut(i / c.n); await wait(1 / 30); }
+    return c;
+  }
+
+  /** The bars open again over the same time, on the fight drawn behind them. */
+  async function introOpen(c) {
+    for (let i = c.n - 1; i >= 0; i--) { c.shut(i / c.n); await wait(1 / 30); }
+  }
+
   /** The B menu (design action-battle, "The B menu"): it opens only when the rules allow a pause (canPause: Rowan free, no tell,
    *  no hold); Item and, unless the foe is a boss, Run, from texts.json battle. */
   function openMenu() {
@@ -313,11 +354,20 @@
     if (e.kind === 'roll') {
       lastRoll = e;
       log.push(`${e.by} d20 ${e.d20} ${e.crit ? 'crit' : e.hit ? 'hit' : 'miss'}${e.hit ? ' ' + e.dmg : ''}`);
-      const on = e.by === 'hero' ? a.foe : a.hero, word = e.crit ? T.crit : e.hit ? T.hit : T.miss;
-      if (die) { die.face.destroy(); die.label.destroy(); }
-      die = { e, text: word,
-        face: engine.text.write(L.layer, ...textAt(on, L.die.at), '', { ink: L.inks.die }),
-        label: engine.text.write(L.layer, ...textAt(on, L.label.at), '', { ink: L.inks[e.crit ? 'crit' : e.hit ? 'hit' : 'miss'] }) };
+      const on = e.by === 'hero' ? a.foe : a.hero, said = e.crit ? T.crit : e.hit ? T.hit : T.miss;
+      play('dice');
+      if (e.by === 'foe') play('foe');
+      if (die) { die.face.destroy(); die.label.destroy(); die = null; }
+      clearRoll();
+      if (L.roll) {
+        // addendum D: the roll in full, drawn by draw() over the hold: the die, its bonus, the total and the AC to reach
+        const bonus = e.by === 'hero' ? a.hero.attack : a.foe.attack.bonus, ac = e.by === 'hero' ? a.foe.ac : a.hero.ac;
+        roll = { e, on, said, bonus, ac, total: e.d20 + bonus, done: false, hs: {} };
+      } else {
+        die = { e, text: said, said: false,
+          face: engine.text.write(L.layer, ...textAt(on, L.die.at), '', { ink: L.inks.die }),
+          label: engine.text.write(L.layer, ...textAt(on, L.label.at), '', { ink: L.inks[e.crit ? 'crit' : e.hit ? 'hit' : 'miss'] }) };
+      }
       // the foe's strike: its picture slides to Rowan and back while the die tumbles (addendum B)
       if (e.by === 'foe' && L.lunge) {
         const d = Math.sqrt((a.hero.x - a.foe.x) ** 2 + (a.hero.y - a.foe.y) ** 2) || 1;
@@ -331,8 +381,11 @@
       if (L.hpbar) { bars[e.who] = { kind: 'hit', from: shown[e.who], to: e.hp, max: on.maxHp, i: 0, n: ticks(L.hpbar.drain) }; flash[e.who] = ticks(L.hpbar.flash); }
       shown[e.who] = e.hp;
       if (e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
+    } else if (e.kind === 'over') {
+      if (e.result === 'lost') play('lose');
     } else if (e.kind === 'drink') {
       drinking = true;
+      play('drink');
       if (L.float) float('+' + e.heal, ...textAt(a.hero, L.float.at), L.inks.heal);
       // the bar fills from where it was, in the heal ink (addendum B); without hpbar, at once
       if (L.hpbar && e.heal > 0) bars.hero = { kind: 'heal', from: shown.hero, to: e.hp, max: a.hero.maxHp, i: 0, n: ticks(L.hpbar.drain) };
@@ -340,6 +393,7 @@
       shown.hero = e.hp;
       if (h.heroHp) h.heroHp.set(`${e.hp}/${a.hero.maxHp}`);
     } else if (e.kind === 'swing' || e.kind === 'short') {
+      play('swing');
       const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.hero.face];
       // Rowan's swing: his picture slides forward and back over the swing (addendum B)
       if (L.lunge) lunge.hero = { dx, dy, px: L.lunge, i: 0, n: ticks(content.battle.arena.hero.swing) };
@@ -356,6 +410,13 @@
   /** The screen as the state is: positions, frames, blinks, the tell, the tints, the die and the floating numbers. */
   function draw() {
     const H = a.hero, F = a.foe;
+    // addendum D: a critical's shake moves the room and its picture a few pixels, the other way each step; the panels stay. It
+    // stops when the fight is over (no step follows to bring the picture back)
+    if (jolt > 0) jolt--;
+    if (a.over) jolt = 0;
+    jx = jolt > 0 ? (jolt % 2 ? 1 : -1) * L.shake.px : 0;
+    jy = jolt > 0 && jolt % 4 < 2 ? 1 : 0;
+    if (L.shake) h.picture.move(PIC[0] + jx, PIC[1] + jy);
     // the lunges: forward and back on a half sine, one step a draw; the foe's picture also rises on its arc (a leap; below 0 it
     // dips, a dive), and shows its recoil frames for RECOIL steps once it is back (addendum C)
     if (recoil > 0) recoil--;
@@ -414,8 +475,15 @@
       else if (a.hold > SHOW) {
         const looks = engine.looks || { int: (n) => Math.floor(Math.random() * n) };
         die.face.set(String(looks.int(20) + 1));
-      } else { die.face.set(String(die.e.d20)); die.label.set(die.text); }
+      } else {
+        die.face.set(String(die.e.d20));
+        // the word: big over the fight when the game has layouts.arena.word (addendum D), else small over the target
+        if (!die.said) { die.said = true; said(die.e, die.text); }
+        if (!L.word) die.label.set(die.text);
+      }
     }
+    if (roll) drawRoll();
+    if (word) drawWord();
     // floating numbers rise and go
     for (const f of floats) {
       f.left--;
@@ -426,6 +494,130 @@
     drawBars();
   }
 
+  /** Addendum D: the moment a roll's result shows: its sound (hit, miss or crit) and, with layouts.arena.word, the big word; a
+   *  critical also shakes the screen (layouts.arena.shake). */
+  function said(e, text) {
+    const kind = e.crit ? 'crit' : e.hit ? 'hit' : 'miss';
+    play(kind);
+    if (L.word) showWord(text, kind);
+    if (e.crit && L.shake) jolt = ticks(L.shake.time);
+  }
+
+  /** Addendum D, the roll in full (layouts.arena.roll), drawn each step of its hold over the target: the die, which tumbles for the
+   *  first 35% of the hold, then lands on the d20 (its number in inks.nat20 for a 20, else inks.number, at roll.face_scale, else
+   *  roll.scale; on a picture, its box's middle and top at the picture's face_at, or nat20_at for a 20; on the box, centred); from 50% the bonus beside it ("+5", inks.text); from 65% the total
+   *  ("= 19", inks.total) and under the die the AC to reach (texts battle.ac, inks.ac); from 80% the result (said). The die is
+   *  roll.picture when the game has one ({sheet, size, tumble, face, nat20?: frames; face_at, nat20_at?: [x, y] in the picture}: frames of the sheet, loaded in open()), else a box of
+   *  roll.size pixels (inks.face, its edge inks.number, corners of 4 px) whose number tumbles (the looks dice). The bonus and total
+   *  at roll.scale; the line moved left or right to stay on the screen. All of it goes when the hold ends. */
+  function drawRoll() {
+    const R = roll, Lr = L.roll, P = Lr.picture, n = a.holdLen, el = n - a.hold;
+    if (a.hold === 0) { clearRoll(); return; }
+    const k = Lr.scale, fk = Lr.face_scale || k;
+    const [dw, dh] = P ? P.size : [Lr.size, Lr.size];
+    const bonusS = (R.bonus < 0 ? '-' : '+') + Math.abs(R.bonus), totalS = '= ' + R.total;
+    const width = dw + FS * k * (2 + bonusS.length + totalS.length);
+    const at = textAt(R.on, Lr.at);
+    const x = Math.max(4, Math.min(engine.screen.w - 4 - width, at[0])), y = Math.max(0, at[1]);
+    const ty = y + Math.round((dh - FS * k) / 2);
+    const landed = el >= Math.round(n * 0.35), nat = landed && R.e.d20 === 20;
+    if (P) {
+      // the die's picture (roll.picture): its tumble frames in turn, a new one every 3 steps; landed, its face (nat20 for a 20)
+      const list = landed ? (nat && P.nat20 ? P.nat20 : P.face) : P.tumble;
+      if (!R.hs.face) R.hs.face = engine.draw.sprite(L.layer, P.sheet, list[0], x, y);
+      R.hs.face.frame(list[landed ? 0 : Math.floor(el / 3) % list.length]);
+      if (landed && !R.landed) {
+        // the number's box centred on the picture's face spot (face_at, or nat20_at for a 20): [the box's middle x, its top y]
+        const [fx, fy] = (nat && P.nat20_at) || P.face_at, num = String(R.e.d20);
+        R.hs.num = engine.text.write(L.layer, x + fx - Math.round(num.length * FS * fk / 2), y + fy, num, { ink: L.inks[nat ? 'nat20' : 'number'], scale: fk });
+        R.landed = true;
+      }
+    } else {
+      if (!R.hs.face) R.hs.face = engine.draw.box(L.layer, x, y, dw, dh, { fill: ink(L.inks.face), edge: ink(L.inks.number), radius: 4 });
+      if (landed ? !R.landed : el % 3 === 0) {
+        const looks = engine.looks || { int: (m) => Math.floor(Math.random() * m) };
+        const num = String(landed ? R.e.d20 : looks.int(20) + 1);
+        if (R.hs.num) R.hs.num.destroy();
+        R.hs.num = engine.text.write(L.layer, x + Math.round((dw - num.length * FS * fk) / 2), y + Math.round((dh - FS * fk) / 2), num, { ink: L.inks[nat ? 'nat20' : 'number'], scale: fk });
+        R.landed = landed;
+      }
+    }
+    if (el >= Math.round(n * 0.5) && !R.hs.bonus) R.hs.bonus = engine.text.write(L.layer, x + dw + FS * k, ty, bonusS, { ink: L.inks.text, scale: k });
+    if (el >= Math.round(n * 0.65) && !R.hs.total) {
+      R.hs.total = engine.text.write(L.layer, x + dw + FS * k * (2 + bonusS.length), ty, totalS, { ink: L.inks.total, scale: k });
+      R.hs.ac = engine.text.write(L.layer, x, y + dh + 3, T.ac.replace('{ac}', String(R.ac)), { ink: L.inks.ac });
+    }
+    if (el >= Math.round(n * 0.8) && !R.done) { R.done = true; said(R.e, R.said); }
+  }
+
+  function clearRoll() {
+    if (!roll) return;
+    for (const t of Object.values(roll.hs)) t.destroy();
+    roll = null;
+  }
+
+  /** Addendum D, the big word (layouts.arena.word): centred on word.at's x with its top at word.at's y, at word.scale times the
+   *  font (fewer when the word would not fit the screen less 16 px), one size larger for its first word.grow s (when that still
+   *  fits), with an edge of inks.edge one half the scale wide on four sides; in the result's ink; gone after word.life s. */
+  function showWord(str, kind) {
+    clearWord();
+    const n = ticks(L.word.life);
+    word = { str, ink: L.inks[kind], n, left: n, g: L.word.grow ? ticks(L.word.grow) : 0, k: 0, hs: [] };
+  }
+
+  function drawWord() {
+    const W = L.word, len = [...word.str].length;
+    const most = Math.max(1, Math.floor(engine.screen.w / (len * FS)));
+    const fit = Math.max(1, Math.min(W.scale, Math.floor((engine.screen.w - 16) / (len * FS))));
+    const k = word.n - word.left < word.g ? Math.min(fit + 1, most) : fit;
+    if (k !== word.k) {
+      for (const t of word.hs) t.destroy();
+      const x = Math.round(W.at[0] - len * FS * k / 2), y = Math.max(0, Math.round(W.at[1] - (k - fit) * FS / 2)), o = Math.max(1, Math.round(k / 2));
+      word.hs = [[-o, 0], [o, 0], [0, -o], [0, o]].map(([dx, dy]) => engine.text.write(L.layer, x + dx, y + dy, word.str, { ink: L.inks.edge, scale: k }));
+      word.hs.push(engine.text.write(L.layer, x, y, word.str, { ink: word.ink, scale: k }));
+      word.k = k;
+    }
+    if (--word.left <= 0) clearWord();
+  }
+
+  function clearWord() {
+    if (!word) return;
+    for (const t of word.hs) t.destroy();
+    word = null;
+  }
+
+  /**
+   * Addendum D, the win (layouts.arena.win), after open() has resolved 'won' and before close(): the foe blinks for win.blink s
+   * and fades out over win.fade s; a quiet win.pause s; the win sound; after win.fanfare s the gains float up over Rowan
+   * (engine.gains.show at his picture's top middle, on the arena's layer, unstacked), with the reward sound, and again every
+   * win.gap s while they show; the screen holds win.hold s, then fades to black over win.out s (engine.fx). Resolves true when
+   * done. False at once, showing nothing, when the game has no win look, the fight was not won, or winNow ended it.
+   */
+  async function reward(gains) {
+    if (!a || a.over !== 'won' || !L.win || quick) return false;
+    const W = L.win;
+    clearRoll();
+    const n = Math.max(1, Math.round(W.blink * 15));
+    for (let i = 0; i < n; i++) { h.foe.show(i % 2 === 1); await wait(1 / 15); }
+    clearWord();
+    h.foe.show(true);
+    const m = Math.max(1, Math.round(W.fade * 30));
+    for (let i = 1; i <= m; i++) { if (h.foe.alpha) h.foe.alpha(1 - i / m); await wait(1 / 30); }
+    h.foe.show(false);
+    await wait(W.pause);
+    play('win');
+    await wait(W.fanfare);
+    const list = (gains || []).filter((g) => g && (g.kind === 'item' || g.n > 0));
+    if (list.length && engine.gains) {
+      const top = heroAt()[1];
+      engine.gains.show(list, { at: { x: Math.round(sx(a.hero.x)), y: top }, layer: L.layer, stack: false });
+      for (let i = 0; i < list.length; i++) { play('reward'); if (i < list.length - 1) await wait(W.gap); }
+    }
+    await wait(W.hold);
+    if (engine.fx && W.out) await engine.fx.fade('out', Math.round(W.out * 1000));
+    return true;
+  }
+
   /** The HP bars' drain and fill and the panels' flash (addendum B). A draw of its own each step: the light chip over the lost part
    *  shrinks to the bar's new end; a heal's chip grows from the old end, and the bar takes its new value when it is full. */
   function drawBars() {
@@ -467,7 +659,7 @@
   function winNow() {
     if (!a || a.over) return false;
     closeMenu();
-    a.foe.hp = 0; a.foe.state = 'dead'; a.over = 'won';
+    a.foe.hp = 0; a.foe.state = 'dead'; a.over = 'won'; quick = true;
     told({ kind: 'over', result: 'won' });
     if (last) draw();
     if (done) { const d = done; done = null; d('won'); }
@@ -480,6 +672,7 @@
     closeMenu();
     for (const k of Object.keys(h)) if (h[k] && typeof h[k].destroy === 'function') h[k].destroy();
     if (die) { die.face.destroy(); die.label.destroy(); die = null; }
+    clearRoll(); clearWord(); jolt = 0; jx = 0; jy = 0;
     for (const f of floats) f.handle.destroy();
     floats = [];
     if (h.chipHero) h.chipHero.destroy();
@@ -490,5 +683,5 @@
     h = {}; a = null; done = null;
   }
 
-  return { open, update, stepN, view, winNow, close, active: () => !!a };
+  return { open, update, stepN, view, winNow, reward, close, active: () => !!a };
 }
```
