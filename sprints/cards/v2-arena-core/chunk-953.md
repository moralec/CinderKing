# Step 953: core/arena.js: attacks: the swing and the tell (committed when they start), the roll through strike(), the hold, the hit, the round clock, the bold foe

Change `core/arena.js` only.

**Why:** the author's rule: "speed can only delay the outcome and the real result will depend mostly on numbers". So an attack is
committed when it starts (Rowan's when A is pressed with the foe in his reach; the foe's when its tell starts), and then the d20
against AC decides, through `strike()` (card V2FD), wherever anyone walks. A round clock allows each side one settled attack per
round, and a foe kept at bay too long turns bold.

**What to do:**

1.  Import `strike` from `./battle-rules.js`.
2.  `export function canPause(a)`: `a.over === null && a.hold === 0 && a.foe.state !== 'tell' && a.hero.state === 'free'` (the B
    menu may open; the screen asks).
3.  `roll(a, by, ev)` (not exported): `strike({ bonus: hero.attack, damage: hero.damage }, foe, a.dice)` for `by === 'hero'`,
    `strike(foe.attack, hero, a.dice)` for `'foe'`; keeps `{ by, hit, crit, dmg }` in `a.pending`; `a.hold = HOLD`; `a.quiet = 0`;
    pushes `{ kind: 'roll', by, d20, hit, crit, dmg }`.
4.  `land(a, ev)` (not exported), when the hold ends: on a hit, the target loses `dmg` (not below 0), `blink = 30`, `push =
    { dx, dy, left: 9 }` with `dx, dy` the unit vector from the attacker to the target (1, 0 if they stand on one spot), and the
    event `{ kind: 'hurt', who: 'foe' | 'hero', dmg, crit, hp }`. A miss pushes nothing. `a.pending = null`.
5.  In `step`, keys gain `a` (A pressed this step). First, while `a.hold > 0`: count it down and, when it reaches 0, `land`; return
    (nothing moves, no timer runs).
6.  **Rowan:** in `swing`, count `left` down; at 0 he is `free` again and, if `aim`, `roll(a, 'hero', ev)`; nothing else in that
    step. When `free` and `keys.a` and `round === 0`: `aim` = the foe is not dead and within his `reach`; `state = 'swing'`,
    `left = ticks(swing)`, `round = ticks(round)`; push `{ kind: 'swing' }` when `aim`, else `{ kind: 'short' }` (a slash, no
    die); no walking in that step.
7.  **The foe:** in `approach`, when Rowan is within `reach` (twice `reach` when `bold`) and `round === 0`: `state = 'tell'`,
    `left = ticks(tell)`, `round = ticks(round)`, push `{ kind: 'tell', bold }`; else walk as before. In `tell`, count `left`
    down; at 0, the lunge: when further than `BODY`, it moves onto the line to Rowan, `BODY` from him (walls stop it); then
    `state = 'recover'`, `left = ticks(recover)`, `bold = false`, and `roll(a, 'foe', ev)`. In `recover`, count down, then
    `approach`.
8.  The foe moves only when Rowan's part did not start a hold in this step.
9.  At the end of a step that was not a hold: `a.quiet += 1`; when the foe is not bold, not dead, and `a.quiet >= ticks(bold)`:
    `bold = true`, push `{ kind: 'bold' }`.

Test: `node plans/v2-arena-core/tests/step-952.mjs && node plans/v2-arena-core/tests/step-953.mjs`

Reference:

```diff
--- a/core/arena.js
+++ b/core/arena.js
@@ -6,6 +6,7 @@
 // movement. An attack is committed when it starts: Rowan's when A is pressed with the foe in his reach, the foe's when its tell starts.
 // Pure: step() advances the arena by one fixed step of 1/60 s; the same arena, keys and dice give the same events.
 
+import { strike } from './battle-rules.js';
 
 /** One step of the arena, in seconds. */
 export const STEP = 1 / 60;
@@ -89,10 +90,46 @@
   return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
 }
 
+/** Whether the B menu may open now: not during a foe's tell, a hold, Rowan's swing or drink, or after the end. */
+export function canPause(a) {
+  return a.over === null && a.hold === 0 && a.foe.state !== 'tell' && a.hero.state === 'free';
+}
+
+function roll(a, by, ev) {
+  const h = a.hero, f = a.foe;
+  const r = by === 'hero' ? strike({ bonus: h.attack, damage: h.damage }, f, a.dice) : strike(f.attack, h, a.dice);
+  a.pending = { by, hit: r.hit, crit: r.crit, dmg: r.dmg };
+  a.hold = HOLD;
+  a.quiet = 0;
+  ev.push({ kind: 'roll', by, d20: r.d20, hit: r.hit, crit: r.crit, dmg: r.dmg });
+}
+
+function land(a, ev) {
+  const p = a.pending;
+  a.pending = null;
+  const from = p.by === 'hero' ? a.hero : a.foe, to = p.by === 'hero' ? a.foe : a.hero;
+  if (p.hit) {
+    to.hp = Math.max(0, to.hp - p.dmg);
+    to.blink = BLINK;
+    const d = dist(from, to) || 1;
+    to.push = { dx: (to.x - from.x) / d, dy: (to.y - from.y) / d, left: PUSH };
+    ev.push({ kind: 'hurt', who: p.by === 'hero' ? 'foe' : 'hero', dmg: p.dmg, crit: p.crit, hp: to.hp });
+  }
+}
 
 function heroStep(a, keys, ev) {
   const h = a.hero, f = a.foe;
   if (h.round > 0) h.round--;
+  if (h.state === 'swing') {
+    if (--h.left === 0) { h.state = 'free'; if (h.aim) roll(a, 'hero', ev); }
+    return;
+  }
+  if (keys.a && h.round === 0) {
+    h.aim = f.state !== 'dead' && dist(h, f) <= h.moves.reach;
+    h.state = 'swing'; h.left = ticks(h.moves.swing); h.round = ticks(h.moves.round);
+    ev.push({ kind: h.aim ? 'swing' : 'short' });
+    return;
+  }
   const dx = keys.dx || 0, dy = keys.dy || 0;
   if (dx === 0 && dy === 0) return;
   const n = len(dx, dy), v = h.moves.speed * STEP;
@@ -109,12 +146,28 @@
   if (f.state === 'enter') { if (--f.left === 0) f.state = 'approach'; return; }
   if (f.state === 'approach') {
     const d = dist(f, h);
+    if (d <= f.moves.reach * (f.bold ? 2 : 1) && f.round === 0) {
+      f.state = 'tell'; f.left = ticks(f.moves.tell); f.round = ticks(f.moves.round);
+      ev.push({ kind: 'tell', bold: f.bold });
+      return;
+    }
     if (d > f.moves.reach * 0.75) {
       const v = Math.min(f.moves.speed * STEP, d - BODY);
       if (v > 0) { f.x += (h.x - f.x) / d * v; f.y += (h.y - f.y) / d * v; clamp(f, a.room); }
     }
     return;
   }
+  if (f.state === 'tell') {
+    if (--f.left === 0) {
+      // the lunge: the foe closes to Rowan, wherever he has walked (the strike was committed when the tell began)
+      const d = dist(f, h);
+      if (d > BODY) { f.x = h.x + (f.x - h.x) / d * BODY; f.y = h.y + (f.y - h.y) / d * BODY; clamp(f, a.room); }
+      f.state = 'recover'; f.left = ticks(f.moves.recover); f.bold = false;
+      roll(a, 'foe', ev);
+    }
+    return;
+  }
+  if (f.state === 'recover') { if (--f.left === 0) f.state = 'approach'; }
 }
 
 function drift(b, room) {
@@ -141,9 +194,15 @@
   if (a.over !== null) return [];
   const ev = [];
   a.steps++;
+  if (a.hold > 0) {
+    if (--a.hold === 0) land(a, ev);
+    return ev;
+  }
   heroStep(a, keys, ev);
   if (a.hold === 0 && a.over === null) foeStep(a, ev);
   drift(a.hero, a.room);
   drift(a.foe, a.room);
+  a.quiet++;
+  if (!a.foe.bold && a.foe.state !== 'dead' && a.quiet >= ticks(a.foe.moves.bold)) { a.foe.bold = true; ev.push({ kind: 'bold' }); }
   return ev;
 }
```
