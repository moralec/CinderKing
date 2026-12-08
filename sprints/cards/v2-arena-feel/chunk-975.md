# Step 975: core/arena.js: the roll's hold from the input; systems/arena.js arenaInput: battle.json arena.hold; core/content.js: addendum D's checks

Change `core/arena.js`, `core/content.js` and `systems/arena.js` (only `arenaInput` and its comment).

**Why:** design action-battle, addendum D (approved 7 Dec: "approved"), changes 1 to 5. The author, on the mock-up: "This is GREAT>
Approved". The roll is shown in full, so the fight holds still longer (1.1 s instead of 0.32 s); the warning, the sounds, the win's
show, the roll, the big word and the shake are all data, checked here.

**What to do:**

1.  `core/arena.js` `newArena(o)`: a new input `o.hold`, the steps a roll holds the fight still: a whole number, at least
    `HOLD` (19); left out, `HOLD`; anything else throws `'bad hold: ' + JSON.stringify(o.hold)`. Keep it on the state as
    `holdLen`. `roll()` sets `a.hold = a.holdLen` (not `HOLD`). Document `hold` in newArena's comment.
2.  `systems/arena.js` `arenaInput`: when `battle.json arena.hold` (seconds) is there, `input.hold = Math.max(HOLD, Math.round(hold x 60))`;
    else no `input.hold`. Say so in its comment.
3.  `core/content.js`: `battle.json arena.hold`, when there, a number of seconds from 0.32 to 3. `_checkArenaLayout` takes
    `(layouts, file, audio, texts)` (the call passes `got.audio, got.texts`) and checks, each only when there:
    *   `intro` {flashes: whole 0 to 6, flash and bars: seconds more than 0, at most 10};
    *   `sounds`: an object; each key (but `note`) one of alert, swing, foe, dice, hit, miss, crit, drink, win, reward, lose,
        each value a key of audio.json `sounds`;
    *   `win` {blink, fade, pause, fanfare, gap, hold, out}: seconds, 0 or more, at most 10;
    *   `roll` {at: [dx, dy] numbers; scale: whole 1 to 4; face_scale: whole 1 to 4 when there; `picture` {sheet: a path; size
        [w, h] whole 8 to 96; tumble, face, nat20 (nat20 may be left out): lists of whole frame numbers; face_at, nat20_at (nat20_at
        may be left out): [x, y] whole, inside size}, or, without a picture, size: whole 8 to 64}; with inks face, number, nat20,
        text, total, ac; and texts `battle.ac` words with `{ac}` in them;
    *   `word` {at: [x, y] 0 or more; scale: whole 1 to 8; life: seconds more than 0; grow: seconds when there}, with inks edge,
        hit, miss, crit;
    *   `shake` {px: whole 1 to 8; time: seconds more than 0}.
    Each failure a ContentError naming the file and the field (inks as `arena.inks.<k>`, the text as `texts battle.ac`).

**Not changed:** everything else; the drawing comes in step 977.

Test: `node plans/v2-arena-feel/tests/step-975.mjs`

Reference:

```diff
--- a/core/arena.js
+++ b/core/arena.js
@@ -10,7 +10,7 @@
 
 /** One step of the arena, in seconds. */
 export const STEP = 1 / 60;
-/** Steps the arena holds still while a die tumbles (0.32 s). */
+/** Steps the arena holds still while a die tumbles (0.32 s), unless the input's hold says otherwise (addendum D). */
 export const HOLD = 19;
 /** Two bodies never come closer than this, in pixels (the least `space` a game can set). */
 export const BODY = 12;
@@ -54,8 +54,9 @@
  * @param {{room: {w: number, h: number, wall: number, hero: number[], foe: number[]},
  *   hero: {hp: number, maxHp: number, ac: number, attack: number, damage: string, moves: {speed: number, reach: number, swing: number, round: number}},
  *   foe: {hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>, moves: {speed: number, reach: number, enter: number, tell: number, recover: number, round: number, bold: number}},
- *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number, space?: number}} o
+ *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number, space?: number, hold?: number}} o
  *   space: the least distance between the two bodies' centres, in pixels (addendum B); left out, BODY.
+ *   hold: the steps a roll holds the fight still, a whole number, at least HOLD (addendum D); left out, HOLD.
  */
 export function newArena(o) {
   const room = o && o.room;
@@ -80,6 +81,9 @@
   if (!Number.isFinite(flee) || flee < 0 || flee > 1) throw new Error('bad flee: ' + JSON.stringify(flee));
   const space = o.space === undefined ? BODY : o.space;
   if (!Number.isFinite(space) || space < BODY) throw new Error('bad space: ' + JSON.stringify(o.space));
+  // the hold (addendum D): a whole number of steps, at least HOLD; left out, HOLD
+  const hold = o.hold === undefined ? HOLD : o.hold;
+  if (!Number.isInteger(hold) || hold < HOLD) throw new Error('bad hold: ' + JSON.stringify(o.hold));
   const hp = spot(room.hero, room, 'arena room hero'), fp = spot(room.foe, room, 'arena room foe');
   // shared reach: both sides use the longer reach, so whenever Rowan can hit the foe, the foe can hit him (no hit-and-step-back)
   const reach = Math.max(H.moves.reach, F.moves.reach);
@@ -92,7 +96,7 @@
     x: fp.x, y: fp.y, state: 'enter', hp: F.hp, maxHp: F.hp, ac: F.ac, attack: { bonus: atk.bonus, damage: atk.damage },
     moves: { ...F.moves, reach }, round: 0, left: ticks(F.moves.enter), bold: false, blink: 0, push: null
   };
-  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, space, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
+  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, space, holdLen: hold, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
 }
 
 /** Whether the B menu may open now: not during a foe's tell, a hold, Rowan's swing or drink, or after the end. */
@@ -104,7 +108,7 @@
   const h = a.hero, f = a.foe;
   const r = by === 'hero' ? strike({ bonus: h.attack, damage: h.damage }, f, a.dice) : strike(f.attack, h, a.dice);
   a.pending = { by, hit: r.hit, crit: r.crit, dmg: r.dmg };
-  a.hold = HOLD;
+  a.hold = a.holdLen;
   a.quiet = 0;
   ev.push({ kind: 'roll', by, d20: r.d20, hit: r.hit, crit: r.crit, dmg: r.dmg });
 }
--- a/core/content.js
+++ b/core/content.js
@@ -81,7 +81,7 @@
   // 4a. The arena's fields (design action-battle, step 956): game.json battle, battle.json arena and moves, backdrops.json arenas
   _checkArena(game, got.battle, f.battle, got.backdrops, f.backdrops);
   // the arena's place on the screen (addendum A, step 967): layouts.json arena at, zoom, picture_at and panels, when given
-  _checkArenaLayout(got.layouts, f.layouts);
+  _checkArenaLayout(got.layouts, f.layouts, got.audio, got.texts);
 
   // 4b. The schema check (step 931): each pack before the merge, so a warning names its pack file
   let warnings = null;
@@ -141,8 +141,13 @@
  * at, picture_at: [x, y] screen pixels; zoom: a whole number 1 to 4; panels.hero {panel, name, hp}, panels.foe {panel, name}.
  * Addendum B: lunge, room pixels a strike's picture slides forward, more than 0; hpbar {drain, flash}, seconds (drain more than 0,
  * flash 0 or more), with inks.chip and inks.flash as '#rrggbb'.
+ * Addendum D: intro {flashes: 0 to 6, flash, bars: seconds}; sounds {moment: an audio.json sounds id}, the moments alert, swing,
+ * foe, dice, hit, miss, crit, drink, win, reward, lose; win {blink, fade, pause, fanfare, gap, hold, out: seconds}; roll {at: [dx, dy]
+ * screen pixels from the target, scale: 1 to 4, face_scale?: 1 to 4, and picture {sheet, size [w, h], tumble, face, nat20?: frame
+ * lists, face_at, nat20_at?: [x, y] inside it} or size: pixels 8 to 64} with inks face, number, nat20, text, total, ac and texts battle.ac;
+ * word {at: [x, y], scale: 1 to 8, life: seconds, grow: seconds} with inks edge, hit, miss, crit; shake {px: 1 to 8, time: seconds}.
  */
-function _checkArenaLayout(layouts, file) {
+function _checkArenaLayout(layouts, file, audio, texts) {
   const L = layouts && layouts.arena;
   if (L === undefined || L === null) return;
   const bad = (field, v, what) => ContentError(`${file}: ${field} is ${JSON.stringify(v)}, ${what}`, file, field);
@@ -166,6 +171,79 @@
       if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad('arena.inks.' + k, v, "must be a colour '#rrggbb' (arena.hpbar needs it)");
     }
   }
+  // addendum D
+  const secs = (v, field, lo) => {
+    if (!(typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= 10)) throw bad(field, v, `must be a number of seconds, ${lo > 0 ? 'more than 0' : '0 or more'} and at most 10`);
+  };
+  const whole = (v, field, lo, hi) => {
+    if (!(Number.isInteger(v) && v >= lo && v <= hi)) throw bad(field, v, `must be a whole number from ${lo} to ${hi}`);
+  };
+  const object = (v, field) => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw bad(field, v, 'must be an object'); };
+  const inks = (keys, why) => {
+    for (const k of keys) {
+      const v = L.inks && L.inks[k];
+      if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad('arena.inks.' + k, v, `must be a colour '#rrggbb' (arena.${why} needs it)`);
+    }
+  };
+  if (L.intro !== undefined) {
+    object(L.intro, 'arena.intro');
+    whole(L.intro.flashes, 'arena.intro.flashes', 0, 6);
+    secs(L.intro.flash, 'arena.intro.flash', 0.01);
+    secs(L.intro.bars, 'arena.intro.bars', 0.01);
+  }
+  if (L.sounds !== undefined) {
+    object(L.sounds, 'arena.sounds');
+    const moments = ['alert', 'swing', 'foe', 'dice', 'hit', 'miss', 'crit', 'drink', 'win', 'reward', 'lose'];
+    const have = (audio && audio.sounds) || {};
+    for (const [k, v] of Object.entries(L.sounds)) {
+      if (k === 'note') continue;
+      if (!moments.includes(k)) throw bad('arena.sounds.' + k, v, 'is not a moment of the arena: ' + moments.join(', '));
+      if (typeof v !== 'string' || !Object.prototype.hasOwnProperty.call(have, v)) throw bad('arena.sounds.' + k, v, 'must name a sound in audio.json sounds');
+    }
+  }
+  if (L.win !== undefined) {
+    object(L.win, 'arena.win');
+    for (const k of ['blink', 'fade', 'pause', 'fanfare', 'gap', 'hold', 'out']) secs(L.win[k], 'arena.win.' + k, 0);
+  }
+  if (L.roll !== undefined) {
+    object(L.roll, 'arena.roll');
+    if (!Array.isArray(L.roll.at) || L.roll.at.length !== 2 || !L.roll.at.every((n) => typeof n === 'number' && Number.isFinite(n))) throw bad('arena.roll.at', L.roll.at, 'must be [dx, dy] in screen pixels');
+    whole(L.roll.scale, 'arena.roll.scale', 1, 4);
+    if (L.roll.face_scale !== undefined) whole(L.roll.face_scale, 'arena.roll.face_scale', 1, 4);
+    const P = L.roll.picture;
+    if (P === undefined) whole(L.roll.size, 'arena.roll.size', 8, 64);
+    else {
+      object(P, 'arena.roll.picture');
+      if (typeof P.sheet !== 'string' || !P.sheet) throw bad('arena.roll.picture.sheet', P.sheet, 'must be the path of a picture');
+      if (!Array.isArray(P.size) || P.size.length !== 2 || !P.size.every((v) => Number.isInteger(v) && v >= 8 && v <= 96)) throw bad('arena.roll.picture.size', P.size, 'must be [w, h], whole pixels from 8 to 96');
+      for (const f of ['tumble', 'face', 'nat20']) {
+        const v = P[f];
+        if (v === undefined && f === 'nat20') continue;
+        if (!Array.isArray(v) || v.length === 0 || !v.every((i) => Number.isInteger(i) && i >= 0)) throw bad('arena.roll.picture.' + f, v, 'must be a list of frame numbers, 0 or more');
+      }
+      for (const f of ['face_at', 'nat20_at']) {
+        const v = P[f];
+        if (v === undefined && f === 'nat20_at') continue;
+        if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => Number.isInteger(n) && n >= 0) || v[0] > P.size[0] || v[1] > P.size[1]) throw bad('arena.roll.picture.' + f, v, `must be [x, y], whole pixels inside the picture (${P.size[0]} x ${P.size[1]})`);
+      }
+    }
+    inks(['face', 'number', 'nat20', 'text', 'total', 'ac'], 'roll');
+    const ac = texts && texts.battle && texts.battle.ac;
+    if (typeof ac !== 'string' || !ac.includes('{ac}')) throw bad('texts battle.ac', ac, 'must be words with {ac} in them (arena.roll needs it)');
+  }
+  if (L.word !== undefined) {
+    object(L.word, 'arena.word');
+    spot(L.word.at, 'arena.word.at');
+    whole(L.word.scale, 'arena.word.scale', 1, 8);
+    secs(L.word.life, 'arena.word.life', 0.01);
+    if (L.word.grow !== undefined) secs(L.word.grow, 'arena.word.grow', 0);
+    inks(['edge', 'hit', 'miss', 'crit'], 'word');
+  }
+  if (L.shake !== undefined) {
+    object(L.shake, 'arena.shake');
+    whole(L.shake.px, 'arena.shake.px', 1, 8);
+    secs(L.shake.time, 'arena.shake.time', 0.01);
+  }
   if (L.panels !== undefined) {
     if (!L.panels || typeof L.panels !== 'object' || Array.isArray(L.panels)) throw bad('arena.panels', L.panels, 'must be an object');
     for (const side of ['hero', 'foe']) {
@@ -232,6 +310,8 @@
     if (H.feet !== undefined) num(H.feet, battlePath, 'arena.hero.feet', Number.MIN_VALUE, Infinity, 'must be a speed in feet, more than 0');
     // Rowan's own fight frames (addendum C): ready, walk, wind-up, slash, hurt, drink
     if (H.frames !== undefined) frameSet(H.frames, 'arena.hero.frames', ['stand', 'walk', 'wind', 'strike', 'hurt', 'drink'], []);
+    // the roll's hold (addendum D): seconds, at least HOLD's 0.32 and at most 3
+    if (A.hold !== undefined) num(A.hold, battlePath, 'arena.hold', 0.32, 3, 'must be a number of seconds from 0.32 to 3');
     if (A.space !== undefined && (num(A.space, battlePath, 'arena.space', 12, Infinity, 'must be a number of pixels, at least 12') >= H.reach)) {
       throw bad(battlePath, 'arena.space', A.space, `must be less than arena.hero.reach (${H.reach}), so Rowan can reach a foe that has come up to him`);
     }
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -28,7 +28,8 @@
  * Addendum C: the foe's lunge shape {arc, lift} (moves lunge, each 0 when left out) and Rowan's frames (arena.hero.frames, else
  * null) go to the drawing, not to the rules.
  * The foe's pace (addendum B): its own moves round when set; else arena.round x Rowan's feet / the foe's fastest SRD speed, when
- * both are known (Rowan's feet: spec.hero.feet, else arena.hero.feet); else arena.round. arena.space goes to the rules.
+ * both are known (Rowan's feet: spec.hero.feet, else arena.hero.feet); else arena.round. arena.space goes to the rules, and
+ * arena.hold (addendum D, seconds) as steps, never fewer than HOLD.
  * @returns {{input: object, picture: string, frames: object|null, lunge: {arc: number, lift: number}, heroFrames: object|null}}
  */
 export function arenaInput(content, spec) {
@@ -52,6 +53,8 @@
   };
   if (A.flee !== undefined) input.flee = A.flee;
   if (A.space !== undefined) input.space = A.space;
+  // the roll's hold (addendum D): battle.json arena.hold, seconds, as steps; never shorter than the rules' own HOLD
+  if (A.hold !== undefined) input.hold = Math.max(HOLD, Math.round(A.hold * 60));
   const shape = { arc: (lunge && lunge.arc) || 0, lift: (lunge && lunge.lift) || 0 };
   return { input, picture: picture.picture, frames: frames || null, lunge: shape, heroFrames: heroFrames || null };
 }
```
