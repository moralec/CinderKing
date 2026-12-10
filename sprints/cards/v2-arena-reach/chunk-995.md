# Step 995: the dodge roll on Y

Change `core/arena.js`, `core/content.js` and `systems/arena.js` only. Step 994 is in.

**The test's set-up (not to change):** as step 994; part 2 sets `arena.dodge` and the roll frames in the live content before the
fight (CinderKing's data does not have them yet); the data checks load the engine's `test/sample-game` with an arena. A failure is
in the three files. Do not create `data/` and do not write files under `plans/`.

**Why:** addendum F, change 3 (approved 9 Dec): Y rolls Rowan out of reach; it gives no shelter. The author, 9 Dec: the roll does not
cost his swing, only a short wait before the next roll.

**What to do:**
* `core/arena.js` newArena: an optional `o.dodge` `{px, time, wait}`: px and time more than 0, wait 0 or more (left out, 0), else
  throw; kept as `a.dodge = {px, n: ticks(time), wait: round(wait * 60)}` (null when absent). The hero gets `roll: null, rollWait: 0`;
  `rollWait` counts down each hero step.
* heroStep, after drink and before A: `keys.y && a.dodge && h.rollWait === 0` starts the roll (his round is left alone): the direction is the arrows held
  (normalised), else the unit vector from the foe to Rowan (no distance: his facing, left or right); `h.state = 'roll'`, `h.left =
  a.dodge.n`, `h.roll = {dx, dy}`; event `{kind: 'dodge'}`. In state `roll` each step moves `px / n` along it, clamped to the room,
  undone like a step if it would go inside `space` and closer to the foe; at the end `free` again and `rollWait = a.dodge.wait`.
* `core/content.js`: `arena.hero.frames` may have `roll`; `arena.dodge`, when given, an object with `px` more than 0 and `time` more
  than 0 and at most 3, `wait` when given 0 to 10 (ContentErrors naming `arena.dodge`, `.px`, `.time`, `.wait`).
* `systems/arena.js`: arenaInput copies `arena.dodge` to the input; the mode's `y` press is kept like A's and goes into `keysNow()` as
  `y`; stepN passes `keys.y` on its first step; told(): `dodge` logs `'hero dodge'` and plays `dodge`; draw(): while `H.state ===
  'roll'` and `HF.roll`, its cells once through in order over the roll.

**Test:** `node plans/v2-arena-reach/tests/step-995.mjs`

## Reference diff

```diff
--- i/core/arena.js
+++ w/core/arena.js
@@ -6,7 +6,9 @@
 // is decided when it lands, not when it starts: Rowan's at the end of his swing, the foe's at the end of its tell; in reach then, it
 // rolls; out of reach, it misses with no die (a `miss` event). Landed or missed, it has cost that side its round. So that walking
 // back during a tell does not beat every foe (addendum F, 9 Dec): a foe with moves.chase keeps coming during its tell, and its
-// strike reaches moves.overreach pixels beyond the reach (the lunge).
+// strike reaches moves.overreach pixels beyond the reach (the lunge). The dodge roll (addendum F): Y moves Rowan fast, away from the
+// foe or the way held; it leaves his round alone but waits dodge.wait before the next roll; no shelter: only where he is when a
+// strike lands counts.
 // Pure: step() advances the arena by one fixed step of 1/60 s; the same arena, keys and dice give the same events.
 
 import { strike } from './battle-rules.js';
@@ -57,7 +59,9 @@
  * @param {{room: {w: number, h: number, wall: number, hero: number[], foe: number[]},
  *   hero: {hp: number, maxHp: number, ac: number, attack: number, damage: string, moves: {speed: number, reach: number, swing: number, round: number}},
  *   foe: {hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>, moves: {speed: number, reach: number, enter: number, tell: number, recover: number, round: number, bold: number, chase?: boolean, overreach?: number}},
- *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number, space?: number, hold?: number}} o
+ *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number, space?: number, hold?: number,
+ *   dodge?: {px: number, time: number, wait?: number}}} o
+ *   dodge: the roll (addendum F): pixels moved over seconds, then seconds before the next roll (left out, 0); left out, Y does nothing.
  *   space: the least distance between the two bodies' centres, in pixels (addendum B); left out, BODY.
  *   hold: the steps a roll holds the fight still, a whole number, at least HOLD (addendum D); left out, HOLD.
  */
@@ -90,19 +94,26 @@
   // the hold (addendum D): a whole number of steps, at least HOLD; left out, HOLD
   const hold = o.hold === undefined ? HOLD : o.hold;
   if (!Number.isInteger(hold) || hold < HOLD) throw new Error('bad hold: ' + JSON.stringify(o.hold));
+  // the dodge roll (addendum F): {px, time} more than 0, wait 0 or more; kept as pixels and steps
+  let dodge = null;
+  if (o.dodge !== undefined) {
+    if (!o.dodge || typeof o.dodge !== 'object') throw new Error('bad dodge: ' + JSON.stringify(o.dodge));
+    const wait = o.dodge.wait === undefined ? 0 : num(o.dodge.wait, 'dodge wait', 0);
+    dodge = { px: num(o.dodge.px, 'dodge px', Number.MIN_VALUE), n: ticks(num(o.dodge.time, 'dodge time', Number.MIN_VALUE)), wait: Math.round(wait * 60) };
+  }
   const hp = spot(room.hero, room, 'arena room hero'), fp = spot(room.foe, room, 'arena room foe');
   // shared reach: both sides use the longer reach, so whenever Rowan can hit the foe, the foe can hit him (no hit-and-step-back)
   const reach = Math.max(H.moves.reach, F.moves.reach);
   const hero = {
     x: hp.x, y: hp.y, face: 'down', state: 'free', hp: H.hp, maxHp: H.maxHp, ac: H.ac, attack: H.attack, damage: H.damage,
-    moves: { ...H.moves, reach }, round: 0, left: 0, aim: false, blink: 0, push: null
+    moves: { ...H.moves, reach }, round: 0, left: 0, aim: false, blink: 0, push: null, roll: null, rollWait: 0
   };
   hero.face = faceOf(Math.abs(fp.x - hp.x) >= Math.abs(fp.y - hp.y) ? Math.sign(fp.x - hp.x) : 0, Math.sign(fp.y - hp.y));
   const foe = {
     x: fp.x, y: fp.y, state: 'enter', hp: F.hp, maxHp: F.hp, ac: F.ac, attack: { bonus: atk.bonus, damage: atk.damage },
     moves: { ...F.moves, reach, chase: !!F.moves.chase, overreach: F.moves.overreach || 0 }, round: 0, left: ticks(F.moves.enter), bold: false, blink: 0, push: null
   };
-  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, space, holdLen: hold, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
+  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, space, holdLen: hold, dodge, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
 }
 
 /** Whether the B menu may open now: not during a foe's tell, a hold, Rowan's swing or drink, or after the end. */
@@ -138,6 +149,7 @@
 function heroStep(a, keys, ev) {
   const h = a.hero, f = a.foe;
   if (h.round > 0) h.round--;
+  if (h.rollWait > 0) h.rollWait--;
   if (h.state === 'swing') {
     if (--h.left === 0) {
       h.state = 'free';
@@ -151,6 +163,15 @@
     if (--h.left === 0) h.state = 'free';
     return;
   }
+  if (h.state === 'roll') {
+    // the dodge roll (addendum F): an even slide over its steps; walls and the foe's body stop it, as they stop a step
+    const v = a.dodge.px / a.dodge.n, ox = h.x, oy = h.y;
+    h.x += h.roll.dx * v; h.y += h.roll.dy * v;
+    clamp(h, a.room);
+    if (dist(h, f) < a.space && dist(h, f) < len(ox - f.x, oy - f.y)) { h.x = ox; h.y = oy; }
+    if (--h.left === 0) { h.state = 'free'; h.roll = null; h.rollWait = a.dodge.wait; }
+    return;
+  }
   if (keys.run && f.state !== 'tell') {
     if (a.boss) { ev.push({ kind: 'no_run' }); return; }
     if (a.dice.next() < a.flee) { a.over = 'fled'; ev.push({ kind: 'over', result: 'fled' }); return; }
@@ -166,6 +187,18 @@
     ev.push({ kind: 'drink', heal: healed, hp: h.hp });
     return;
   }
+  if (keys.y && a.dodge && h.rollWait === 0) {
+    // the dodge roll (addendum F): the way held, else straight away from the foe; his round is left alone
+    let dx = keys.dx || 0, dy = keys.dy || 0;
+    if (dx === 0 && dy === 0) {
+      const d = dist(h, f);
+      if (d > 0) { dx = (h.x - f.x) / d; dy = (h.y - f.y) / d; } else dx = h.face === 'right' ? 1 : -1;
+    } else { const n = len(dx, dy); dx /= n; dy /= n; }
+    h.state = 'roll'; h.left = a.dodge.n; h.roll = { dx, dy };
+    if (keys.dx || keys.dy) h.face = faceOf(keys.dx || 0, keys.dy || 0);
+    ev.push({ kind: 'dodge' });
+    return;
+  }
   if (keys.a && h.round === 0) {
     h.aim = f.state !== 'dead' && dist(h, f) <= h.moves.reach;
     h.state = 'swing'; h.left = ticks(h.moves.swing); h.round = ticks(h.moves.round);
@@ -237,7 +270,8 @@
 /**
  * Advance the arena by one step (1/60 s).
  * @param {object} a an arena from newArena
- * @param {{dx?: number, dy?: number, a?: boolean, drink?: number, run?: boolean}} [keys] dx, dy: -1, 0 or 1; a: A pressed this step;
+ * @param {{dx?: number, dy?: number, a?: boolean, y?: boolean, drink?: number, run?: boolean}} [keys] dx, dy: -1, 0 or 1; a: A pressed
+ *   this step; y: Y pressed this step (the dodge roll, addendum F);
  *   drink: the heal of a draught taken from the B menu; run: Run picked in the B menu
  * @returns {Array<object>} what happened in this step
  */
--- i/core/content.js
+++ w/core/content.js
@@ -439,7 +439,14 @@
     // addendum B: Rowan's speed rating (feet), which sets each foe's pace; the least distance between the two bodies
     if (H.feet !== undefined) num(H.feet, battlePath, 'arena.hero.feet', Number.MIN_VALUE, Infinity, 'must be a speed in feet, more than 0');
     // Rowan's own fight frames (addendum C): ready, walk, wind-up, slash, hurt, drink
-    if (H.frames !== undefined) frameSet(H.frames, 'arena.hero.frames', ['stand', 'walk', 'wind', 'strike', 'hurt', 'drink'], []);
+    if (H.frames !== undefined) frameSet(H.frames, 'arena.hero.frames', ['stand', 'walk', 'wind', 'strike', 'hurt', 'drink'], ['roll']);
+    // the dodge roll (addendum F): pixels and seconds, both more than 0; wait, seconds before the next roll, 0 or more
+    if (A.dodge !== undefined) {
+      const DG = obj(A.dodge, battlePath, 'arena.dodge');
+      num(DG.px, battlePath, 'arena.dodge.px', Number.MIN_VALUE, Infinity, 'must be a number of pixels, more than 0');
+      num(DG.time, battlePath, 'arena.dodge.time', Number.MIN_VALUE, 3, 'must be a number of seconds, more than 0 and at most 3');
+      if (DG.wait !== undefined) num(DG.wait, battlePath, 'arena.dodge.wait', 0, 10, 'must be a number of seconds, 0 to 10');
+    }
     // the roll's hold (addendum D): seconds, at least HOLD's 0.32 and at most 3
     if (A.hold !== undefined) num(A.hold, battlePath, 'arena.hold', 0.32, 3, 'must be a number of seconds from 0.32 to 3');
     if (A.space !== undefined && (num(A.space, battlePath, 'arena.space', 12, Infinity, 'must be a number of pixels, at least 12') >= H.reach)) {
--- i/systems/arena.js
+++ w/systems/arena.js
@@ -56,6 +56,8 @@
   if (A.space !== undefined) input.space = A.space;
   // the roll's hold (addendum D): battle.json arena.hold, seconds, as steps; never shorter than the rules' own HOLD
   if (A.hold !== undefined) input.hold = Math.max(HOLD, Math.round(A.hold * 60));
+  // the dodge roll (addendum F): battle.json arena.dodge {px, time, wait}; left out, Y does nothing
+  if (A.dodge !== undefined) input.dodge = { ...A.dodge };
   const shape = { arc: (lunge && lunge.arc) || 0, lift: (lunge && lunge.lift) || 0 };
   return { input, picture: picture.picture, frames: frames || null, lunge: shape, heroFrames: heroFrames || null };
 }
@@ -74,7 +76,7 @@
   let a = null, done = null, frames = null, foeSize = null, portrait = null;
   let h = {};             // the handles
   let log = [], lastRoll = null;
-  let units = 0, press = false, manual = false;
+  let units = 0, press = false, pressY = false, manual = false;
   let die = null;         // {e: the roll, text: its word, face and label: the two texts}; shown while the roll's hold lasts
   let floats = [];        // {handle, left, x, y}
   let drinking = false, moved = 0, last = null;
@@ -140,7 +142,7 @@
     const built = arenaInput(content, spec);
     a = newArena(built.input);
     frames = built.frames; heroFrames = built.heroFrames; shape = built.lunge; recoil = 0; log = []; lastRoll = null;
-    units = 0; press = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
+    units = 0; press = false; pressY = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
     dice = spec.dice; pending = {}; menu = null; helping = false;
     lunge = {}; off = { hero: [0, 0], foe: [0, 0] }; shown = { hero: a.hero.hp, foe: a.foe.hp }; bars = {}; flash = {};
     roll = null; word = null; jolt = 0; jx = 0; jy = 0; quick = false; prize = [];
@@ -195,6 +197,7 @@
     h.mode = { name: 'battle', press(action) {
       if (menu) return menuKey(action);
       if (action === 'a') press = true;
+      else if (action === 'y') pressY = true;   // the dodge roll (addendum F)
       else if (action === 'b') openMenu();
     } };
     engine.input.push(h.mode);
@@ -367,10 +370,10 @@
   /** The keys of the step that runs now: the arrows held, and A when it was pressed since the last step that ran. */
   function keysNow() {
     const d = (k) => !!(engine.input.down && engine.input.down(k));
-    const keys = { dx: (d('right') ? 1 : 0) - (d('left') ? 1 : 0), dy: (d('down') ? 1 : 0) - (d('up') ? 1 : 0), a: press };
+    const keys = { dx: (d('right') ? 1 : 0) - (d('left') ? 1 : 0), dy: (d('down') ? 1 : 0) - (d('up') ? 1 : 0), a: press, y: pressY };
     if (pending.drink !== undefined) keys.drink = pending.drink;
     if (pending.run) keys.run = true;
-    press = false; pending = {};
+    press = false; pressY = false; pending = {};
     return keys;
   }
 
@@ -411,6 +414,7 @@
       const ks = { dx: k.dx || 0, dy: k.dy || 0 };
       if (i === 0) {
         if (k.a) ks.a = true;
+        if (k.y) ks.y = true;
         // a drink or a run chosen in the B menu goes with the next step, as it does with the frames
         if (heal !== undefined) ks.drink = heal; else if (pending.drink !== undefined) ks.drink = pending.drink;
         if (k.run || pending.run) ks.run = true;
@@ -466,6 +470,9 @@
       if (L.hpbar) { bars[e.who] = { kind: 'hit', from: shown[e.who], to: e.hp, max: on.maxHp, i: 0, n: ticks(L.hpbar.drain) }; flash[e.who] = ticks(L.hpbar.flash); }
       shown[e.who] = e.hp;
       if (e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
+    } else if (e.kind === 'dodge') {
+      log.push('hero dodge');
+      play('dodge');
     } else if (e.kind === 'miss') {
       // addendum F: an attack that lands out of reach: the miss sound and the big word, no die and no hold; a foe's lunges at the air
       log.push(`${e.by} miss (out of reach)`);
@@ -543,9 +550,15 @@
       // his fight frames (addendum C): the wind-up for the first WIND of his swing, then the slash; drinking; hurt while he
       // blinks; walking; else standing ready. Mirrored to face the foe.
       const HF = heroFrames, n = ticks(content.battle.arena.hero.swing);
+      if (H.state === 'roll' && HF.roll && a.dodge) {
+        // the dodge roll (addendum F): its frames once through, in order, over the roll
+        const k = Math.min(HF.roll.length - 1, Math.floor((a.dodge.n - H.left) * HF.roll.length / a.dodge.n));
+        h.hero.frame(HF.roll[k]);
+      } else {
       const list = H.state === 'swing' ? (H.left > n - Math.ceil(n * WIND) ? HF.wind : HF.strike)
         : drinking && H.state === 'still' ? HF.drink : H.blink > 0 ? HF.hurt : walking ? HF.walk : HF.stand;
       h.hero.frame(list[Math.floor((list === HF.walk ? moved : a.steps) / WALK_EVERY) % list.length]);
+      }
       if (h.hero.flip) h.hero.flip(heroFlip());
     } else {
       const walk = cast.frame.walk[H.face];
```
