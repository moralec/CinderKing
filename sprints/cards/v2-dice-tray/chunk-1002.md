# Step 1002: the dice tray

Change `core/battle-rules.js`, `core/arena.js`, `core/content.js` and `systems/arena.js` only.

**Why:** the author, 10 Dec: "If we are going to have a lot of rolls maybe we need a dice roll area? like in the bottom of a screen?",
then over five rounds on https://claude.ai/artifact/MWY26NmNC5gPEkQSjxCMFq: "show who is rolling and something like THAC0", "more
minimalistic", "all rolls from the same side, but dice of a different colour", "let's develop our own dice set", "This is perfect. I
say blue for Rowan, red for really bad dudes, and the teal for the nature". Note 5: "the damage (e.g. -6) should disappear always
after a few seconds".

**What to do** (the reference diff is the whole answer):
* `core/battle-rules.js`: strike notes its damage rolls (same calls; several dice of one string rolled one by one) and returns
  `faces` [{sides, value}] and `plus` (the fixed part).
* `core/arena.js`: the roll event carries `faces` and `plus`.
* `systems/arena.js`: with `layouts.arena.tray`, the roll is drawn in the tray instead of over the target (see drawTray's comment);
  the dice sheets of both sides' colours load in open(); `fadeAll()` and `idle()`: the floats, damage numbers, big word and bars go
  on while the fight is over, the help or the B menu open (not while a test steps it by hand).
* `systems/arena.js`, the freeze (tray.freeze; the author: "the play should freeze and you see what happens and then unfreezes"): during the hold, once the lunges end, the frames stop (`anim`) and a dim covers the scene.
* `core/arena.js`, moves.strike (the author, 10 Dec: "it's freezing AFTER the hit, not before"): Rowan's roll falls that part
  of the way into his swing (left out, 1: its end), so the hold catches him mid-swing and the rest of the swing plays after it;
  `core/content.js` checks battle.json arena.hero.strike (more than 0, at most 1).
* `core/arena.js`, settle (the author, 10 Dec: "first die roll, then it's hit or miss and the animation continues; while it says
  hit or miss, the other dice roll and then is the result"): after a hit lands, settle steps in which the fight moves but nobody
  starts an attack; `systems/arena.js` holds the hurt side's bar and "-N" for the tray's total, and the fight's end waits for it.
* `systems/arena.js`, beats.after (10 Dec: the dice "should stay visible all the way until the hit indicator disappears; those two
  aligned"): the result stays that long, then the tray and the big word clear together; with the tray, a hit body never vanishes
  ("enemy disappearing after a hit"); a foe beaten by the blow stays until the win's show, and the tray and the big word stay while
  it blinks and fades out ("it should last as long as the character flashing by the hit").
* `core/content.js`: the tray's check; `picture_at` may be negative (the scene lifted over the tray); texts battle.needs and tray.

**Test:** `node plans/v2-dice-tray/tests/step-1002.mjs`

## Reference diff

```diff
diff --git c/engine/core/arena.js w/engine/core/arena.js
index 4ee617f..222a668 100644
--- c/engine/core/arena.js
+++ w/engine/core/arena.js
@@ -57,13 +57,14 @@ function faceOf(dx, dy) {
 /**
  * A new arena.
  * @param {{room: {w: number, h: number, wall: number, hero: number[], foe: number[]},
- *   hero: {hp: number, maxHp: number, ac: number, attack: number, damage: string, moves: {speed: number, reach: number, swing: number, round: number}},
+ *   hero: {hp: number, maxHp: number, ac: number, attack: number, damage: string, moves: {speed: number, reach: number, swing: number, round: number, strike?: number}},
  *   foe: {hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>, moves: {speed: number, reach: number, enter: number, tell: number, recover: number, round: number, bold: number, chase?: boolean, overreach?: number}},
- *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number, space?: number, hold?: number,
+ *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number, space?: number, hold?: number, settle?: number,
  *   dodge?: {px: number, time: number, wait?: number}}} o
  *   dodge: the roll (addendum F): pixels moved over seconds, then seconds before the next roll (left out, 0); left out, Y does nothing.
  *   space: the least distance between the two bodies' centres, in pixels (addendum B); left out, BODY.
  *   hold: the steps a roll holds the fight still, a whole number, at least HOLD (addendum D); left out, HOLD.
+ *   settle: the steps after a hit in which the fight moves but nobody starts an attack (the dice tray's damage dice); left out, 0.
  */
 export function newArena(o) {
   const room = o && o.room;
@@ -75,6 +76,7 @@ export function newArena(o) {
   num(H.hp, 'hero hp', 1); num(H.maxHp, 'hero maxHp', 1); num(H.ac, 'hero ac', 0); num(H.attack, 'hero attack', -99);
   if (typeof H.damage !== 'string') throw new Error('bad hero damage: ' + JSON.stringify(H.damage));
   for (const k of ['speed', 'reach', 'swing', 'round']) num(H.moves[k], 'hero moves ' + k, Number.MIN_VALUE);
+  if (H.moves.strike !== undefined && !(H.moves.strike > 0 && H.moves.strike <= 1)) throw new Error('bad hero moves strike: ' + JSON.stringify(H.moves.strike));
   num(F.hp, 'foe hp', 1); num(F.ac, 'foe ac', 0);
   const atk = F.attacks && F.attacks[0];
   if (!atk || !Number.isFinite(atk.bonus) || typeof atk.damage !== 'string') throw new Error('bad foe attack: ' + JSON.stringify(atk));
@@ -91,6 +93,10 @@ export function newArena(o) {
   if (!Number.isFinite(flee) || flee < 0 || flee > 1) throw new Error('bad flee: ' + JSON.stringify(flee));
   const space = o.space === undefined ? BODY : o.space;
   if (!Number.isFinite(space) || space < BODY) throw new Error('bad space: ' + JSON.stringify(o.space));
+  // settle (10 Dec, the dice tray: "while it says hit or miss, the other dice roll and then is the result"): steps after a hit
+  // lands in which the fight moves (the swing ends, the knockback, Rowan walks) but nobody starts an attack; left out, 0
+  const settle = o.settle === undefined ? 0 : o.settle;
+  if (!Number.isInteger(settle) || settle < 0) throw new Error('bad settle: ' + JSON.stringify(o.settle));
   // the hold (addendum D): a whole number of steps, at least HOLD; left out, HOLD
   const hold = o.hold === undefined ? HOLD : o.hold;
   if (!Number.isInteger(hold) || hold < HOLD) throw new Error('bad hold: ' + JSON.stringify(o.hold));
@@ -106,19 +112,19 @@ export function newArena(o) {
   const reach = Math.max(H.moves.reach, F.moves.reach);
   const hero = {
     x: hp.x, y: hp.y, face: 'down', state: 'free', hp: H.hp, maxHp: H.maxHp, ac: H.ac, attack: H.attack, damage: H.damage,
-    moves: { ...H.moves, reach }, round: 0, left: 0, aim: false, blink: 0, push: null, roll: null, rollWait: 0
+    moves: { ...H.moves, reach, strike: H.moves.strike === undefined ? 1 : H.moves.strike }, strikeAt: 0, round: 0, left: 0, aim: false, blink: 0, push: null, roll: null, rollWait: 0
   };
   hero.face = faceOf(Math.abs(fp.x - hp.x) >= Math.abs(fp.y - hp.y) ? Math.sign(fp.x - hp.x) : 0, Math.sign(fp.y - hp.y));
   const foe = {
     x: fp.x, y: fp.y, state: 'enter', hp: F.hp, maxHp: F.hp, ac: F.ac, attack: { bonus: atk.bonus, damage: atk.damage },
     moves: { ...F.moves, reach, chase: !!F.moves.chase, overreach: F.moves.overreach || 0 }, round: 0, left: ticks(F.moves.enter), bold: false, blink: 0, push: null
   };
-  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, space, holdLen: hold, dodge, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
+  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, space, holdLen: hold, settleLen: settle, settle: 0, dodge, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
 }
 
 /** Whether the B menu may open now: not during a foe's tell, a hold, Rowan's swing or drink, or after the end. */
 export function canPause(a) {
-  return a.over === null && a.hold === 0 && a.foe.state !== 'tell' && a.hero.state === 'free';
+  return a.over === null && a.hold === 0 && a.settle === 0 && a.foe.state !== 'tell' && a.hero.state === 'free';
 }
 
 function roll(a, by, ev) {
@@ -127,7 +133,7 @@ function roll(a, by, ev) {
   a.pending = { by, hit: r.hit, crit: r.crit, dmg: r.dmg };
   a.hold = a.holdLen;
   a.quiet = 0;
-  ev.push({ kind: 'roll', by, d20: r.d20, hit: r.hit, crit: r.crit, dmg: r.dmg });
+  ev.push({ kind: 'roll', by, d20: r.d20, hit: r.hit, crit: r.crit, dmg: r.dmg, faces: r.faces, plus: r.plus });
 }
 
 function land(a, ev) {
@@ -151,9 +157,12 @@ function heroStep(a, keys, ev) {
   if (h.round > 0) h.round--;
   if (h.rollWait > 0) h.rollWait--;
   if (h.state === 'swing') {
-    if (--h.left === 0) {
-      h.state = 'free';
-      // addendum F: decided as the swing lands: the foe within reach now, it rolls; else a miss with no die
+    --h.left;
+    if (h.left === 0) h.state = 'free';
+    // addendum F: decided as the swing lands: the foe within reach now, it rolls; else a miss with no die. moves.strike (10/12
+    // review, "freeze before it's clear if the hit will land"): the part of the swing where it lands, left out 1 (its end); before
+    // the end, the roll's hold falls mid-swing and the rest of the swing plays after it
+    if (h.left === h.strikeAt) {
       if (f.state !== 'dead' && dist(h, f) <= h.moves.reach) roll(a, 'hero', ev);
       else ev.push({ kind: 'miss', by: 'hero' });
     }
@@ -202,6 +211,7 @@ function heroStep(a, keys, ev) {
   if (keys.a && h.round === 0) {
     h.aim = f.state !== 'dead' && dist(h, f) <= h.moves.reach;
     h.state = 'swing'; h.left = ticks(h.moves.swing); h.round = ticks(h.moves.round);
+    h.strikeAt = Math.min(h.left - 1, h.left - Math.round(h.left * h.moves.strike));
     ev.push({ kind: h.aim ? 'swing' : 'short' });
     return;
   }
@@ -284,11 +294,14 @@ export function step(a, keys) {
   const ev = [];
   a.steps++;
   if (a.hold > 0) {
-    if (--a.hold === 0) land(a, ev);
+    if (--a.hold === 0) { if (a.pending.hit) a.settle = a.settleLen; land(a, ev); }
     return ev;
   }
-  heroStep(a, keys, ev);
-  if (a.hold === 0 && a.over === null) foeStep(a, ev);
+  // settling after a hit: Rowan may walk and his swing ends, but he starts nothing (no A, Y, drink or run); the foe waits
+  const settling = a.settle > 0;
+  if (settling) a.settle--;
+  heroStep(a, settling ? { dx: keys.dx, dy: keys.dy } : keys, ev);
+  if (a.hold === 0 && a.over === null && !settling) foeStep(a, ev);
   drift(a.hero, a.room);
   drift(a.foe, a.room);
   a.quiet++;
diff --git c/engine/core/battle-rules.js w/engine/core/battle-rules.js
index 1fca59c..d65110c 100644
--- c/engine/core/battle-rules.js
+++ w/engine/core/battle-rules.js
@@ -64,6 +64,34 @@ function damageWithCrit(damage, rng) {
   return total;
 }
 
+/**
+ * The damage dice's faces, for the dice tray: [{sides, value}] from the rolls strike noted ({dice: 'NdS+M', value}). One die's face
+ * is its roll less the modifier; several dice of one roll share what is left as evenly as the sides allow (the total is the real one).
+ * @param {{dice: string, value: number}[]} rolls
+ * @returns {{sides: number, value: number}[]}
+ */
+function faces(rolls) {
+  var out = [];
+  rolls.forEach(function (r) {
+    var m = r.dice.match(/^(\d+)d(\d+)([+-]\d+)?$/);
+    if (!m) return;
+    var n = +m[1], sides = +m[2], left = r.value - (m[3] ? +m[3] : 0);
+    for (var i = 0; i < n; i++) {
+      var v = Math.max(1, Math.min(sides, Math.round(left / (n - i))));
+      out.push({ sides: sides, value: v });
+      left -= v;
+    }
+  });
+  return out;
+}
+
+/** The damage's fixed part ('1d8+3' -> 3, '2d4-1' -> -1, '1d6' -> 0; a plain number is all fixed). */
+function plusOf(damage) {
+  if (isPlainNumber(damage)) return Number(damage);
+  var m = damage.match(/^\d+d\d+([+-]\d+)?$/);
+  return m && m[1] ? +m[1] : 0;
+}
+
 /**
  * Check if an attack hits.
  * @param {number} d20
@@ -83,7 +111,7 @@ function checkHit(d20, bonus, ac) {
  * @param {{bonus: number, damage: string}} attacker
  * @param {{ac: number}} defender
  * @param {{int: (n: number) => number, roll: (d: string) => number}} dice
- * @returns {{d20: number, hit: boolean, crit: boolean, dmg: number}}
+ * @returns {{d20: number, hit: boolean, crit: boolean, dmg: number, faces: {sides: number, value: number}[], plus: number}}
  */
 export function strike(attacker, defender, dice) {
   if (!Number.isFinite(attacker.bonus)) throw new Error('bad attack bonus: ' + JSON.stringify(attacker.bonus));
@@ -92,12 +120,24 @@ export function strike(attacker, defender, dice) {
   var d20 = dice.int(20) + 1;
   var r = checkHit(d20, attacker.bonus, defender.ac);
   var dmg = 0;
+  // the damage rolls as they are made, for the dice tray (10/12 review note 6): each dice string asked for and what it gave. The
+  // same calls in the same order as before; only noted
+  var rolls = [];
+  // several dice of one string ('2d6+1') are rolled one by one ('1d6' twice, then the +1): the same draws from the game's dice, and
+  // each die's own face for the tray
+  var seen = { int: dice.int, roll: function (d) {
+    var m = d.match(/^(\d+)d(\d+)([+-]\d+)?$/);
+    if (!m || +m[1] < 2) { var v = dice.roll(d); rolls.push({ dice: d, value: v }); return v; }
+    var sum = m[3] ? +m[3] : 0;
+    for (var i = 0; i < +m[1]; i++) { var f = dice.roll('1d' + m[2]); rolls.push({ dice: '1d' + m[2], value: f }); sum += f; }
+    return sum;
+  } };
   if (r.crit) {
-    dmg = Math.max(1, damageWithCrit(attacker.damage, dice));
+    dmg = Math.max(1, damageWithCrit(attacker.damage, seen));
   } else if (r.hit) {
-    dmg = Math.max(1, damageOnce(attacker.damage, dice));
+    dmg = Math.max(1, damageOnce(attacker.damage, seen));
   }
-  return { d20: d20, hit: r.hit, crit: r.crit, dmg: dmg };
+  return { d20: d20, hit: r.hit, crit: r.crit, dmg: dmg, faces: faces(rolls), plus: plusOf(attacker.damage) };
 }
 
 /**
diff --git c/engine/core/content.js w/engine/core/content.js
index bd1e092..ce76965 100644
--- c/engine/core/content.js
+++ w/engine/core/content.js
@@ -237,7 +237,8 @@ function _checkArenaLayout(layouts, file, audio, texts) {
     if (!Array.isArray(v) || v.length !== 4 || !v.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0) || v[2] < 1 || v[3] < 1) throw bad(field, v, 'must be [x, y, w, h] in screen pixels, w and h at least 1');
   };
   if (L.at !== undefined) spot(L.at, 'arena.at');
-  if (L.picture_at !== undefined) spot(L.picture_at, 'arena.picture_at');
+  // the picture may sit partly above or left of the screen (10/12 review note 6: lifted 32 px over the dice tray)
+  if (L.picture_at !== undefined && !(Array.isArray(L.picture_at) && L.picture_at.length === 2 && L.picture_at.every((n) => Number.isInteger(n) && n >= -240 && n <= 240))) throw bad('arena.picture_at', L.picture_at, 'must be [x, y], whole screen pixels from -240 to 240');
   if (L.zoom !== undefined && !(Number.isInteger(L.zoom) && L.zoom >= 1 && L.zoom <= 4)) throw bad('arena.zoom', L.zoom, 'must be a whole number from 1 to 4');
   if (L.lunge !== undefined && !(typeof L.lunge === 'number' && Number.isFinite(L.lunge) && L.lunge > 0)) throw bad('arena.lunge', L.lunge, 'must be a number of room pixels, more than 0');
   if (L.hpbar !== undefined) {
@@ -401,6 +402,46 @@ function _checkArenaLayout(layouts, file, audio, texts) {
     if (L.dmg.hold !== undefined) secs(L.dmg.hold, 'arena.dmg.hold', 0);
     if ((L.dmg.bar || L.dmg.count || L.dmg.hold) && L.hpbar === undefined) throw bad('arena.dmg', L.dmg, 'bar, count and hold need arena.hpbar');
   }
+  // the dice tray (10/12 review note 6): boxes [x, y, w, h, ink name]; plaque [x, y, h]; d20, needs, word, dmg [x, y]; step pixels;
+  // dice {sheet with {d} and {c}, size, tumble, rest, faces {d4..d20: [x, y]}}; colours {hero, foe, types?}; beats in seconds;
+  // inks; texts battle.needs with {n}
+  if (L.tray !== undefined) {
+    const R = L.tray, hex = (v, f) => { if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad(f, v, "must be a colour '#rrggbb'"); };
+    const xy = (v, f) => { if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => Number.isInteger(n))) throw bad(f, v, 'must be [x, y], whole screen pixels'); };
+    object(R, 'arena.tray'); object(R.inks, 'arena.tray.inks');
+    for (const k of ['wood_dark', 'plaque_hero', 'plaque_foe', 'name_hero', 'name_foe', 'dim', 'text', 'num', 'nat20', 'num_edge', 'hit', 'miss', 'crit']) hex(R.inks[k], 'arena.tray.inks.' + k);
+    if (!Array.isArray(R.boxes) || !R.boxes.length) throw bad('arena.tray.boxes', R.boxes, 'must be a list of [x, y, w, h, ink name]');
+    R.boxes.forEach((b, i) => { if (!Array.isArray(b) || b.length !== 5 || !b.slice(0, 4).every(Number.isInteger) || !R.inks[b[4]]) throw bad('arena.tray.boxes[' + i + ']', b, 'must be [x, y, w, h, a name in tray.inks]'); hex(R.inks[b[4]], 'arena.tray.inks.' + b[4]); });
+    if (!Array.isArray(R.plaque) || R.plaque.length !== 3 || !R.plaque.every(Number.isInteger)) throw bad('arena.tray.plaque', R.plaque, 'must be [x, y, h]');
+    for (const k of ['d20', 'needs', 'word', 'dmg']) xy(R[k], 'arena.tray.' + k);
+    whole(R.step, 'arena.tray.step', 1, 128);
+    const D = R.dice; object(D, 'arena.tray.dice');
+    if (typeof D.sheet !== 'string' || !D.sheet.includes('{d}') || !D.sheet.includes('{c}')) throw bad('arena.tray.dice.sheet', D.sheet, 'must be a path with {d} and {c} in it');
+    whole(D.size, 'arena.tray.dice.size', 8, 64); whole(D.rest, 'arena.tray.dice.rest', 0, 63);
+    if (!Array.isArray(D.tumble) || !D.tumble.length || !D.tumble.every((n) => Number.isInteger(n) && n >= 0)) throw bad('arena.tray.dice.tumble', D.tumble, 'must be a list of frames');
+    object(D.faces, 'arena.tray.dice.faces');
+    for (const d of ['d4', 'd6', 'd8', 'd10', 'd12', 'd20']) { const f = D.faces[d]; if (!Array.isArray(f) || f.length !== 2 || !f.every((n) => typeof n === 'number' && n >= 0 && n <= D.size)) throw bad('arena.tray.dice.faces.' + d, f, 'must be [x, y], the face\'s middle in the frame'); }
+    object(R.colours, 'arena.tray.colours');
+    for (const k of ['hero', 'foe']) if (typeof R.colours[k] !== 'string' || !R.colours[k]) throw bad('arena.tray.colours.' + k, R.colours[k], 'must be a colour name of the dice sheets');
+    if (R.colours.types !== undefined) object(R.colours.types, 'arena.tray.colours.types');
+    if (R.freeze !== undefined) {
+      object(R.freeze, 'arena.tray.freeze');
+      if (!Array.isArray(R.freeze.dim) || R.freeze.dim.length !== 4 || !R.freeze.dim.every(Number.isInteger)) throw bad('arena.tray.freeze.dim', R.freeze.dim, 'must be [x, y, w, h]');
+      hex(R.freeze.ink, 'arena.tray.freeze.ink');
+      if (!(typeof R.freeze.alpha === 'number' && R.freeze.alpha >= 0 && R.freeze.alpha <= 1)) throw bad('arena.tray.freeze.alpha', R.freeze.alpha, 'must be from 0 to 1');
+      if (R.freeze.at !== undefined && !(typeof R.freeze.at === 'number' && R.freeze.at >= 0 && R.freeze.at <= 0.5)) throw bad('arena.tray.freeze.at', R.freeze.at, 'must be a part of the lunge from 0 to 0.5 (its peak)');
+      if (R.freeze.pose !== undefined && !['wind', 'strike', 'stand'].includes(R.freeze.pose)) throw bad('arena.tray.freeze.pose', R.freeze.pose, 'must be wind, strike or stand');
+    }
+    object(R.beats, 'arena.tray.beats');
+    for (const k of ['land', 'word', 'drop', 'next', 'rest']) secs(R.beats[k], 'arena.tray.beats.' + k, 0);
+    // after (10 Dec): seconds the result stays (after the total on a hit, after the word on a miss); then the tray and the big word
+    // clear together; left out, the tray stays until the next roll
+    if (R.beats.after !== undefined) secs(R.beats.after, 'arena.tray.beats.after', 0);
+    const needs = texts && texts.battle && texts.battle.needs;
+    if (typeof needs !== 'string' || !needs.includes('{n}')) throw bad('texts battle.needs', needs, 'must be words with {n} in them (arena.tray needs it)');
+    const tw = texts && texts.battle && texts.battle.tray;
+    if (!tw || !['hit', 'miss', 'crit'].every((k) => typeof tw[k] === 'string' && tw[k])) throw bad('texts battle.tray', tw, 'must be {hit, miss, crit}: the tray\'s words');
+  }
 }
 
 function _checkCovers(covers, file, audio) {
@@ -468,6 +509,8 @@ function _checkArena(game, battle, battlePath, backdrops, backdropsPath) {
     if (H.reach !== undefined) num(H.reach, battlePath, 'arena.hero.reach', ARENA_MIN_REACH, Infinity, `must be a number of pixels, at least ${ARENA_MIN_REACH}`);
     const heroReach = H.reach !== undefined ? H.reach : Math.round(5 * K.px_ft);
     num(H.swing, battlePath, 'arena.hero.swing', Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
+    // 10/12 review: the part of his swing where it lands and the roll falls (left out, 1: its end)
+    if (H.strike !== undefined) num(H.strike, battlePath, 'arena.hero.strike', Number.MIN_VALUE, 1, 'must be a part of the swing, more than 0 and at most 1');
     // addendum B: Rowan's speed rating (feet), which sets each foe's pace; the least distance between the two bodies
     if (H.feet !== undefined) num(H.feet, battlePath, 'arena.hero.feet', Number.MIN_VALUE, Infinity, 'must be a speed in feet, more than 0');
     // Rowan's own fight frames (addendum C): ready, walk, wind-up, slash, hurt, drink
@@ -480,7 +523,8 @@ function _checkArena(game, battle, battlePath, backdrops, backdropsPath) {
       if (DG.wait !== undefined) num(DG.wait, battlePath, 'arena.dodge.wait', 0, 10, 'must be a number of seconds, 0 to 10');
     }
     // the roll's hold (addendum D): seconds, at least HOLD's 0.32 and at most 3
-    if (A.hold !== undefined) num(A.hold, battlePath, 'arena.hold', 0.32, 3, 'must be a number of seconds from 0.32 to 3');
+    if (A.hold !== undefined) num(A.hold, battlePath, 'arena.hold', 0.32, 6, 'must be a number of seconds from 0.32 to 6');   // 6: the dice tray's freeze (10 Dec)
+    if (A.settle !== undefined) num(A.settle, battlePath, 'arena.settle', 0, 6, 'must be a number of seconds from 0 to 6');   // after a hit: the damage dice (10 Dec)
     if (A.space !== undefined && (num(A.space, battlePath, 'arena.space', 12, Infinity, 'must be a number of pixels, at least 12') >= heroReach)) {
       throw bad(battlePath, 'arena.space', A.space, `must be less than the hero's reach (${heroReach}), so the hero can reach a foe that has come up to him`);
     }
diff --git c/engine/systems/arena.js w/engine/systems/arena.js
index bdc1438..866b08b 100644
--- c/engine/systems/arena.js
+++ w/engine/systems/arena.js
@@ -62,6 +62,8 @@ export function arenaInput(content, spec, hero) {
   if (A.space !== undefined) input.space = A.space;
   // the roll's hold (addendum D): battle.json arena.hold, seconds, as steps; never shorter than the rules' own HOLD
   if (A.hold !== undefined) input.hold = Math.max(HOLD, Math.round(A.hold * 60));
+  // the settle after a hit (battle.json arena.settle, seconds; the dice tray's damage dice roll in it): as steps
+  if (A.settle !== undefined) input.settle = Math.round(A.settle * 60);
   // the dodge roll (addendum F): battle.json arena.dodge {px, time, wait}; left out, Y does nothing
   if (A.dodge !== undefined) input.dodge = { ...A.dodge };
   else if (mine) input.dodge = { ...mine.dodge };
@@ -102,6 +104,9 @@ export function createArena(engine) {
   let shown = {};         // {hero, foe}: the HP each bar shows
   let bars = {};          // {hero, foe}: {kind: 'hit' | 'heal', from, to, max, i, n} while a bar drains or fills
   let flash = {};         // {hero, foe}: steps left of the panel's flash
+  let tray = null;        // the dice tray's roll (layouts.arena.tray; 10/12 review note 6): {e, t, name, foe, need, colour, hs}, until the next roll
+  let anim = 0;           // the frames' clock: it stops while a roll freezes the fight (tray.freeze)
+  let trayColour = null;  // {hero, foe}: the dice colours of this fight
   let roll = null;        // addendum D: the roll in full while its hold lasts: {e, on, bonus, ac, total, said, hs: {...}}
   let word = null;        // addendum D: the big word: {str, ink, left, n, g, k, hs: [handles]}
   let jolt = 0;           // addendum D: steps left of a critical's shake
@@ -156,7 +161,7 @@ export function createArena(engine) {
     units = 0; press = false; pressY = false; manual = false; die = null; floats = []; drops = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
     dice = spec.dice; pending = {}; menu = null; helping = false;
     lunge = {}; off = { hero: [0, 0], foe: [0, 0] }; shown = { hero: a.hero.hp, foe: a.foe.hp }; bars = {}; flash = {};
-    roll = null; word = null; jolt = 0; jx = 0; jy = 0; quick = false; prize = [];
+    roll = null; tray = null; word = null; jolt = 0; anim = 0; jx = 0; jy = 0; quick = false; prize = [];
     // addendum D: the warning before the fight (layouts.arena.intro): its sound, the screen flashing white, black bars closing
     // from the top and the bottom; the fight is drawn behind them, and they open on it before the first step
     const curtain = L.intro ? await introClose() : null;
@@ -203,6 +208,8 @@ export function createArena(engine) {
     }
     h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
     h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
+    // the dice tray (10/12 review note 6): its wood and felt, and the dice of both sides' colours
+    if (L.tray) await openTray(spec);
     // addendum D: the die's picture, when the game has one
     if (L.roll && L.roll.picture) await engine.screen.loadSheet(L.roll.picture.sheet, L.roll.picture.sheet, ...L.roll.picture.size);
     if (curtain) await introOpen(curtain);
@@ -392,6 +399,7 @@ export function createArena(engine) {
 
   function update(ms) {
     // nothing steps until open() has drawn the fight (h.mode is pushed last): its pictures load over several frames
+    if (a && h.mode && !manual && (a.over || helping || menu)) { idle(ms); return; }
     if (!a || !h.mode || a.over || manual || helping || menu) return;
     if (!Number.isFinite(ms) || ms < 0) throw new Error('bad frame time: ' + JSON.stringify(ms));
     units += Math.round(ms * 60000);
@@ -402,6 +410,21 @@ export function createArena(engine) {
     if (units >= STEP_UNITS) units %= STEP_UNITS;
   }
 
+  /** While the fight waits (over, the help, the B menu): the numbers and the bars still fade and drain, a step's worth at a time
+   *  (10/12 review note 5); nothing else moves. */
+  function idle(ms) {
+    if (!Number.isFinite(ms) || ms < 0) return;
+    units += Math.round(ms * 60000);
+    for (let n = 0; n < MAX_STEPS && units >= STEP_UNITS; n++) {
+      units -= STEP_UNITS;
+      if (tray) drawTray();
+      if (floats.length || drops.length || word) { if (word) drawWord(); fadeAll(); }
+      drawBars();
+      if (a.over && done && !trayBusy()) { trayHurt(); const d = done; done = null; d(a.over); }
+    }
+    if (units >= STEP_UNITS) units %= STEP_UNITS;
+  }
+
   /** The test hook's stepping (design: actions.arenaStep): from the first call on, the frames no longer step this fight. dx and dy
    *  hold for all n steps; a, drink and run apply to the first step only. drink is an item id from the bag: as in the B menu, its
    *  heal is rolled on the fight's dice and it leaves the bag. drink and run throw, taking no step, when the rules allow no pause;
@@ -443,7 +466,8 @@ export function createArena(engine) {
     const ev = step(a, keys);
     for (const e of ev) told(e);
     draw();
-    if (a.over && done) { const d = done; done = null; d(a.over); }
+    // the fight's end waits for the tray's total (frames only; a test stepping by hand gets it at once)
+    if (a.over && done && (manual || !trayBusy())) { trayHurt(); const d = done; done = null; d(a.over); }
     return ev;
   }
 
@@ -463,7 +487,13 @@ export function createArena(engine) {
     drops.push({ spot, parts: bigText(text, x, y, ink, k), left: life, life });
   }
 
-  function told(e) {
+  /** A tray roll that hit and has not shown its total yet (10/12 review, later: "first die roll, then it's hit or miss and the
+   *  animation continues; while it says hit or miss, the other dice roll and then is the result"). */
+  const trayBusy = () => !!(tray && tray.e.hit && !tray.hs.total);
+  /** The hurt held back for the tray's total (the bar, the "-N", the flash), now. */
+  function trayHurt() { if (tray && tray.hurt) { const x = tray.hurt; tray.hurt = null; told(x, true); } }
+
+  function told(e, now) {
     if (e.kind === 'roll') {
       lastRoll = e;
       log.push(`${e.by} d20 ${e.d20} ${e.crit ? 'crit' : e.hit ? 'hit' : 'miss'}${e.hit ? ' ' + e.dmg : ''}`);
@@ -472,7 +502,15 @@ export function createArena(engine) {
       if (e.by === 'foe') play('foe');
       if (die) { die.face.destroy(); die.label.destroy(); die = null; }
       clearRoll();
-      if (L.roll) {
+      if (L.tray) {
+        // the tray: who rolls, the number to reach (the AC less the bonus: "needs N+", THAC0's spirit), then the d20, the word and
+        // the damage dice; it stays until the next roll
+        const bonus = e.by === 'hero' ? a.hero.attack : a.foe.attack.bonus, ac = e.by === 'hero' ? a.foe.ac : a.hero.ac;
+        trayHurt();   // a new roll before the last one's total: its hurt shows now
+        clearTray();
+        tray = { e, t: 0, foe: e.by === 'foe', name: (e.by === 'hero' ? cast.hero.name : foeName).toUpperCase(),
+          need: Math.max(2, Math.min(20, ac - bonus)), colour: e.by === 'hero' ? trayColour.hero : trayColour.foe, said, hs: {}, dmg: [] };
+      } else if (L.roll) {
         // addendum D: the roll in full, drawn by draw() over the hold: the die, its bonus, the total and the AC to reach
         const bonus = e.by === 'hero' ? a.hero.attack : a.foe.attack.bonus, ac = e.by === 'hero' ? a.foe.ac : a.hero.ac;
         roll = { e, on, said, bonus, ac, total: e.d20 + bonus, done: false, hs: {} };
@@ -487,6 +525,8 @@ export function createArena(engine) {
         lunge.foe = { dx: (a.hero.x - a.foe.x) / d, dy: (a.hero.y - a.foe.y) / d, px: Math.max(L.lunge, d - a.space), i: 0, n: HOLD - SHOW };
       }
     } else if (e.kind === 'hurt') {
+      // with the tray the fight goes on at the word, and the hurt side's bar and number wait for the damage dice's total
+      if (!now && trayBusy() && e.who === (tray.e.by === 'hero' ? 'foe' : 'hero')) { tray.hurt = e; return; }
       const on = e.who === 'hero' ? a.hero : a.foe;
       const spotDmg = L.dmg && L.panels && L.panels[e.who] && L.panels[e.who].dmg;
       // play notes 9 Dec, the author's pick "Both": with dmg.bar the number sits under the lost part of the hurt side's bar (3 px
@@ -560,6 +600,16 @@ export function createArena(engine) {
   /** The screen as the state is: positions, frames, blinks, the tell, the tints, the die and the floating numbers. */
   function draw() {
     const H = a.hero, F = a.foe;
+    // the freeze (tray.freeze; the author, 10 Dec: "the play should freeze and you see what happens and then unfreezes"): while a
+    // roll holds the fight, once the lunges are done, the frames stop and the scene dims; the hit at the hold's end unfreezes it
+    // (10 Dec, later: "do the freeze earlier, during the attack", then "it could even be the frame just before, so it freezes
+    // before it's clear if the hit will land") the strike holds part of the way in (freeze.at: the part of the lunge's there-and-back,
+    // 0.5 its peak) in freeze.pose (Rowan's frames of that name: wind, his sword raised); the rest plays after the hold.
+    // Rowan's roll falls mid-swing (battle.json arena.hero.strike), so his lunge is caught there, before the slash
+    const FZ = L.tray && L.tray.freeze, holding = !!(FZ && a.hold > 0);
+    const frozen = holding && (!lunge.foe || lunge.foe.held) && (!lunge.hero || lunge.hero.held);
+    if (!frozen) anim++;
+    if (h.trayDim) h.trayDim.show(!!(FZ && a.hold > 0));
     // addendum D: a critical's shake moves the room and its picture a few pixels, the other way each step; the panels stay. It
     // stops when the fight is over (no step follows to bring the picture back)
     if (jolt > 0) jolt--;
@@ -573,7 +623,8 @@ export function createArena(engine) {
     for (const who of ['hero', 'foe']) {
       const g = lunge[who];
       if (!g) { off[who] = [0, 0]; continue; }
-      g.i++;
+      g.held = holding && g.i >= Math.floor(g.n * (FZ.at ?? 0.5));
+      if (!g.held) g.i++;
       const k = g.i >= g.n ? 0 : Math.sin(Math.PI * g.i / g.n);
       off[who] = [g.dx * g.px * k, g.dy * g.px * k];
       if (who === 'foe' && shape.arc) off.foe[1] -= shape.arc > 0 ? shape.arc * Math.sin(Math.PI * k) : shape.arc * k;
@@ -592,9 +643,10 @@ export function createArena(engine) {
         const k = Math.min(HF.roll.length - 1, Math.floor((a.dodge.n - H.left) * HF.roll.length / a.dodge.n));
         h.hero.frame(HF.roll[k]);
       } else {
-      const list = H.state === 'swing' ? (H.left > n - Math.ceil(n * WIND) ? HF.wind : HF.strike)
+      const list = holding && tray && !tray.foe && HF[FZ.pose || 'strike'] ? HF[FZ.pose || 'strike']
+        : H.state === 'swing' ? (H.left > n - Math.ceil(n * WIND) ? HF.wind : HF.strike)
         : drinking && H.state === 'still' ? HF.drink : H.blink > 0 ? HF.hurt : walking ? HF.walk : HF.stand;
-      h.hero.frame(list[Math.floor((list === HF.walk ? moved : a.steps) / WALK_EVERY) % list.length]);
+      h.hero.frame(list[Math.floor((list === HF.walk ? moved : anim) / WALK_EVERY) % list.length]);
       if (h.hero.flip) h.hero.flip(heroFlip());
       }
     } else {
@@ -603,7 +655,7 @@ export function createArena(engine) {
     }
     h.hero.move(...heroAt());
     // blinking, but never hidden while a roll holds the fight (play notes 9 Dec #5: frozen on a hidden beat, a body vanished for 1.5 s)
-    h.hero.show(a.hold > 0 || H.blink === 0 || Math.floor(H.blink / 4) % 2 === 0);
+    h.hero.show(a.hold > 0 || !!L.tray || H.blink === 0 || Math.floor(H.blink / 4) % 2 === 0);
     // the tint over Rowan: red while he blinks from a hit, blue while he drinks
     if (H.state !== 'still') drinking = false;
     const tint = drinking ? L.inks.drink : H.blink > 0 ? L.inks.hurt : null;
@@ -619,11 +671,13 @@ export function createArena(engine) {
       // addendum C: its strike frames while its picture lunges, its recoil frames just after (each when it has them)
       const list = F.state === 'tell' ? frames.tell : lunge.foe && frames.strike ? frames.strike
         : recoil > 0 && frames.recoil ? frames.recoil : F.blink > 0 ? frames.hurt : frames.walk;
-      h.foe.frame(list[Math.floor(a.steps / WALK_EVERY) % list.length]);
+      h.foe.frame(list[Math.floor(anim / WALK_EVERY) % list.length]);
       if (frames.faces && h.foe.flip) h.foe.flip(foeFlip());
     }
     h.foe.move(...foeAt());
-    h.foe.show(F.state !== 'dead' && (a.hold > 0 || F.blink === 0 || Math.floor(F.blink / 4) % 2 === 0));
+    // with the tray (10 Dec: "enemy disappearing after a hit") a hit shows by its hurt frames, never by vanishing
+    // a foe beaten by the blow stays (its hurt frames) until the win's show blinks it away, so the tray's dice are read with it
+    h.foe.show((F.state !== 'dead' || (!!L.tray && !!done)) && (a.hold > 0 || !!L.tray || F.blink === 0 || Math.floor(F.blink / 4) % 2 === 0));
     if (F.state === 'tell' && !h.tell) h.tell = engine.text.write(L.layer, ...textAt({ x: F.x, y: F.y - shape.lift }, L.tell.at), L.tell.text, { ink: L.inks.tell });
     if (h.tell) { if (F.state !== 'tell') { h.tell.destroy(); h.tell = null; } else h.tell.move(...textAt({ x: F.x, y: F.y - shape.lift }, L.tell.at)); }
     // the die tumbles over the target during the hold (its faces from the looks dice), then shows the real d20 and the word
@@ -640,7 +694,16 @@ export function createArena(engine) {
       }
     }
     if (roll) drawRoll();
+    if (tray) drawTray();
     if (word) drawWord();
+    fadeAll();
+    drawBars();
+  }
+
+  /** The floating numbers, the damage numbers and the big word go on fading even while the fight does not step (10/12 review
+   *  note 5, the author: "the damage should disappear always after a few seconds"): draw() calls this each step, update() each
+   *  step's worth of time while the fight waits (the win, the B menu, the help). */
+  function fadeAll() {
     // floating numbers rise and go
     for (const f of floats) {
       f.left--;
@@ -656,7 +719,109 @@ export function createArena(engine) {
       if (d.left <= 0) d.parts.forEach((q) => q.h.destroy());
     }
     drops = drops.filter((d) => d.left > 0);
-    drawBars();
+  }
+
+  /** The dice tray (layouts.arena.tray; 10/12 review note 6, approved 10 Dec: "This is perfect"). Its wood and felt along the
+   *  screen's foot (tray.boxes: [x, y, w, h, ink name] drawn in order), and the dice sheets of this fight's two colours
+   *  (tray.dice.sheet with {d} the die, d4 to d20, and {c} the colour; frames of tray.dice.size px): Rowan's tray.colours.hero; the
+   *  foe's its battle.json moves entry's `dice`, else tray.colours.types by its SRD type, else tray.colours.foe. */
+  async function openTray(spec) {
+    const T2 = L.tray, D = T2.dice, mv = (content.battle.moves || {})[spec.foeId] || {};
+    const type = String((spec.foe && spec.foe.type) || '').toLowerCase();
+    trayColour = { hero: T2.colours.hero, foe: mv.dice || (T2.colours.types || {})[type] || T2.colours.foe };
+    for (const c of new Set([trayColour.hero, trayColour.foe])) {
+      for (const d of Object.keys(D.faces)) {
+        const key = D.sheet.replace('{d}', d).replace('{c}', c);
+        await engine.screen.loadSheet(key, key, D.size, D.size);
+      }
+    }
+    // the dim over the scene while a roll freezes it (tray.freeze {dim: [x, y, w, h], ink, alpha}), under the tray and the words
+    if (T2.freeze) { h.trayDim = engine.draw.rect(L.layer, ...T2.freeze.dim, ink(T2.freeze.ink), T2.freeze.alpha); h.trayDim.show(false); }
+    h.trayBoxes = T2.boxes.map(([x, y, w, hh, k]) => engine.draw.rect(L.layer, x, y, w, hh, ink(T2.inks[k]), 1));
+  }
+
+  /** A die of the tray: its sheet's frame (tumbling: one of tray.dice.tumble, a new one every 5 steps; at rest tray.dice.rest) at
+   *  [x, y]; at rest its number centred on the die's face (tray.dice.faces.<d>: the face's middle in the frame), in the game's font
+   *  with a one-pixel dark edge (inks.num_edge), gold (inks.num; a natural 20 inks.nat20). Handles: {s, n}. */
+  function trayDie(d, colour, x, y, value, old) {
+    const D = L.tray.dice, key = D.sheet.replace('{d}', d).replace('{c}', colour);
+    const rest = value !== null && value !== undefined;
+    const fr = rest ? D.rest : D.tumble[Math.floor(tray.t / 5) % D.tumble.length];
+    const out = old || { s: engine.draw.sprite(L.layer, key, fr, Math.round(x), Math.round(y)), n: null };
+    out.s.frame(fr); out.s.move(Math.round(x), Math.round(y));
+    if (rest && !out.n) {
+      const str = String(value), [fx, fy] = D.faces[d];
+      const tx = Math.round(x + fx - (FS * str.length - 1) / 2), ty = Math.round(y + fy - (FS - 1) / 2);
+      out.n = edged(str, tx, ty, L.tray.inks[d === 'd20' && value === 20 ? 'nat20' : 'num']);
+    }
+    return out;
+  }
+
+  /** Words in the game's font with a one-pixel edge of tray inks.num_edge on four sides: [handle]. */
+  function edged(str, x, y, colour) {
+    const e = ink(L.tray.inks.num_edge) ? L.tray.inks.num_edge : L.inks.edge;
+    const out = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => engine.text.write(L.layer, x + dx, y + dy, str, { ink: e }));
+    out.push(engine.text.write(L.layer, x, y, str, { ink: colour }));
+    return out;
+  }
+
+  /** The tray's roll, a step at a time (tray.beats, seconds from the roll): the plaque with the roller's name on the tray's top
+   *  edge and "needs N+" (texts battle.needs) at once; the d20 tumbles in from the left and lands at tray.d20 (beats.land); the
+   *  word at tray.word (texts battle.tray hit, miss, crit; beats.word: the roll's sound and big word too); on a hit the damage dice drop in one after another from
+   *  tray.dmg, tray.step apart (beats.drop, a die every beats.next), land (beats.rest after each starts) and then "+N = total"
+   *  ("= total" with nothing fixed; a plain number of damage shows only "= N"). */
+  function drawTray() {
+    const R = tray, T2 = L.tray, B = T2.beats, I = T2.inks, at = (sec) => R.t >= ticks(sec);
+    R.t++;
+    if (!R.hs.plaque) {
+      const [px, py, ph] = T2.plaque, w = R.name.length * FS + 10;
+      R.hs.plaque = [engine.draw.rect(L.layer, px - 1, py - 1, w + 2, ph + 2, ink(I.wood_dark), 1),
+        engine.draw.rect(L.layer, px, py, w, ph, ink(R.foe ? I.plaque_foe : I.plaque_hero), 1),
+        engine.text.write(L.layer, px + 5, py + Math.round((ph - FS) / 2), R.name, { ink: R.foe ? I.name_foe : I.name_hero })];
+      R.hs.needs = engine.text.write(L.layer, ...T2.needs, T.needs.replace('{n}', String(R.need)), { ink: I.dim });
+    }
+    // the d20: in from the left, a few bounces, then at rest
+    const [lx, ly] = T2.d20, landed = at(B.land);
+    if (landed) R.hs.d20 = trayDie('d20', R.colour, lx, ly, R.e.d20, R.hs.d20 && R.hs.d20.n ? R.hs.d20 : (R.hs.d20 && (R.hs.d20.s.destroy(), null)));
+    else {
+      const k = 1 - Math.pow(1 - Math.min(1, R.t / ticks(B.land)), 3);
+      R.hs.d20 = trayDie('d20', R.colour, lx - 50 * (1 - k), ly - 6 - Math.round(Math.abs(Math.sin(k * Math.PI * 2)) * 4 * (1 - k)), null, R.hs.d20);
+    }
+    if (at(B.word) && !R.hs.word) {
+      const e = R.e, k = e.crit ? 'crit' : e.hit ? 'hit' : 'miss';
+      R.hs.word = engine.text.write(L.layer, ...T2.word, T.tray[k], { ink: I[k] });
+      said(e, R.said);
+      if (word && B.after !== undefined) word.keep = true;
+    }
+    const F = R.e.faces || [];
+    // beats.after (the author, 10 Dec: the damage dice "should stay visible all the way until the hit indicator disappears. Those two
+    // should be aligned"): the result stays that long, then the tray and the big word go together
+    const all = ticks(B.drop + Math.max(0, F.length - 1) * B.next + B.rest);
+    if (B.after !== undefined && R.t >= (R.e.hit ? all : ticks(B.word)) + ticks(B.after) && (!R.e.hit || R.hs.total)) {
+      if (word && word.keep) clearWord();
+      clearTray();
+      return;
+    }
+    if (!R.e.hit) return;
+    for (let i = 0; i < F.length; i++) {
+      const start = ticks(B.drop + i * B.next), x = T2.dmg[0] + i * T2.step;
+      if (R.t < start) break;
+      const restNow = R.t >= start + ticks(B.rest), g = R.dmg[i];
+      if (restNow) R.dmg[i] = trayDie('d' + F[i].sides, R.colour, x, T2.dmg[1], F[i].value, g && g.n ? g : (g && (g.s.destroy(), null)));
+      else R.dmg[i] = trayDie('d' + F[i].sides, R.colour, x, T2.dmg[1] - Math.round(10 * (1 - (R.t - start) / ticks(B.rest))), null, g);
+    }
+    if (R.t >= all && !R.hs.total) {
+      const p = R.e.plus, str = F.length === 0 ? '= ' + R.e.dmg : (p ? (p > 0 ? '+' : '-') + Math.abs(p) + ' ' : '') + '= ' + R.e.dmg;
+      R.hs.total = engine.text.write(L.layer, T2.dmg[0] + F.length * T2.step + 2, T2.word[1], str, { ink: I.text });
+      trayHurt();
+    }
+  }
+
+  function clearTray() {
+    if (!tray) return;
+    const kill = (v) => { if (!v) return; if (Array.isArray(v)) v.forEach(kill); else if (v.destroy) v.destroy(); else { kill(v.s); kill(v.n); } };
+    Object.values(tray.hs).forEach(kill); tray.dmg.forEach(kill);
+    tray = null;
   }
 
   /** The roll's beats as parts of its hold when layouts.arena.roll.beats is not given (addendum D). */
@@ -736,7 +901,8 @@ export function createArena(engine) {
       word.hs = bigText(word.str, x, y, word.ink, k).map((t) => t.h);
       word.k = k;
     }
-    if (--word.left <= 0) clearWord();
+    // a word the tray keeps (tray beats.after) stays until the tray clears it
+    if (--word.left <= 0) { if (word.keep) word.left = 1; else clearWord(); }
   }
 
   function clearWord() {
@@ -766,14 +932,17 @@ export function createArena(engine) {
   async function reward(gains) {
     if (!a || a.over !== 'won' || !L.win || quick) return false;
     const W = L.win;
-    clearRoll();
+    // the tray's result and the big word stay while the beaten foe blinks (the author, 10 Dec: the dice should last "as long as the
+    // character flashing by the hit"), then go as it fades out
+    clearRoll(); if (!L.tray) clearTray();
     const n = Math.max(1, Math.round(W.blink * 15));
     for (let i = 0; i < n; i++) { h.foe.show(i % 2 === 1); await wait(1 / 15); }
-    clearWord();
+    if (!L.tray) clearWord();
     h.foe.show(true);
     const m = Math.max(1, Math.round(W.fade * 30));
     for (let i = 1; i <= m; i++) { if (h.foe.alpha) h.foe.alpha(1 - i / m); await wait(1 / 30); }
     h.foe.show(false);
+    clearTray(); clearWord();
     await wait(W.pause);
     play('win');
     await wait(W.fanfare);
@@ -846,7 +1015,8 @@ export function createArena(engine) {
     const side = (s) => ({ x: s.x, y: s.y, hp: s.hp, maxHp: s.maxHp, state: s.state });
     return { steps: a.steps, hold: a.hold, over: a.over, canPause: canPause(a), boss: a.boss, menu: !!menu, help: helping,
       bar: menu && menu.bar ? { index: menu.bar.index, ids: [...menu.bar.ids] } : null,
-      hero: { ...side(a.hero), face: a.hero.face }, foe: { ...side(a.foe), bold: a.foe.bold }, log: [...log], lastRoll };
+      hero: { ...side(a.hero), face: a.hero.face }, foe: { ...side(a.foe), bold: a.foe.bold }, log: [...log], lastRoll,
+      shown: { ...shown }, tray: tray ? { t: tray.t, by: tray.e.by, word: !!tray.hs.word, total: !!tray.hs.total, held: !!tray.hurt } : null };
   }
 
   /** A test set-up (hook.js actions.winBattle, through systems/battle.js win()): the foe falls at once and the fight ends 'won'.
@@ -866,8 +1036,9 @@ export function createArena(engine) {
     if (!a) return;
     closeMenu();
     for (const k of Object.keys(h)) if (h[k] && typeof h[k].destroy === 'function') h[k].destroy();
+    for (const b of h.trayBoxes || []) b.destroy();
     if (die) { die.face.destroy(); die.label.destroy(); die = null; }
-    clearRoll(); clearWord(); jolt = 0; jx = 0; jy = 0;
+    clearRoll(); clearTray(); clearWord(); jolt = 0; jx = 0; jy = 0;
     for (const t of prize) t.h.destroy();
     prize = [];
     for (const f of floats) f.handle.destroy();
```
