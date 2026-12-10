# Step 970: core/arena.js: the two keep apart, no jump at the foe's strike, the foe walks back

Change `core/arena.js` only.

**Why:** design action-battle, addendum B (approved 7 Dec), changes 2 and 3. The author played the arena on the handheld: "Monsters
should attempt and attaclk and then walk back. So the two figures do not overlap." Today the foe's body jumps next to Rowan at the
end of its tell and stays there while it recovers, and two bodies may come as close as BODY (12 px), so at 2x the pictures overlap.

**What to do:**

1.  Export `BACK = 8`: the pixels beyond its reach that a foe walks back to after its strike.
2.  `newArena(o)` takes `o.space`, the least distance between the two bodies' centres: left out, `BODY`; not a finite number or
    less than `BODY` throws `bad space: <value>`. The arena keeps it as `a.space`. Document it in the JSDoc.
3.  Rowan's walk: a step that would bring him closer than `a.space` (and closer than he was) is undone, as it is today with
    `BODY`.
4.  The foe's approach: it walks at most `d - a.space` (today `d - BODY`).
5.  The end of the foe's tell: remove the jump (the three lines that move the foe's body to `BODY` from Rowan). The strike rolls
    as before; the body stays where its tell began. The screen draws the lunge (step 972).
6.  While the foe recovers: if it is closer than `reach + BACK` (its `moves.reach`, the shared reach), it walks straight away
    from Rowan at most `speed x STEP` a step, and never past `reach + BACK`; `clamp` keeps it inside the walls. The recover
    timer and the change to `approach` are as before.

**Not changed:** the dice, the reach, the tell, the round, the knockback, the bold count, `canPause`, every other file.

Test: `node plans/v2-arena-lunge/tests/step-970.mjs`

Reference:

```diff
--- a/core/arena.js
+++ b/core/arena.js
@@ -12,8 +12,10 @@
 export const STEP = 1 / 60;
 /** Steps the arena holds still while a die tumbles (0.32 s). */
 export const HOLD = 19;
-/** Two bodies never come closer than this, in pixels. */
+/** Two bodies never come closer than this, in pixels (the least `space` a game can set). */
 export const BODY = 12;
+/** Pixels beyond its reach that a foe walks back to after its strike (addendum B). */
+export const BACK = 8;
 const BLINK = 30;       // steps a body blinks after a hit (0.5 s): a look only
 const PUSH = 9;         // steps of knockback (0.15 s)
 const PUSH_PX = 8;      // pixels of knockback
@@ -52,7 +54,8 @@
  * @param {{room: {w: number, h: number, wall: number, hero: number[], foe: number[]},
  *   hero: {hp: number, maxHp: number, ac: number, attack: number, damage: string, moves: {speed: number, reach: number, swing: number, round: number}},
  *   foe: {hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>, moves: {speed: number, reach: number, enter: number, tell: number, recover: number, round: number, bold: number}},
- *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number}} o
+ *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number, space?: number}} o
+ *   space: the least distance between the two bodies' centres, in pixels (addendum B); left out, BODY.
  */
 export function newArena(o) {
   const room = o && o.room;
@@ -75,6 +78,8 @@
   }
   const flee = o.flee === undefined ? 0.6 : o.flee;
   if (!Number.isFinite(flee) || flee < 0 || flee > 1) throw new Error('bad flee: ' + JSON.stringify(flee));
+  const space = o.space === undefined ? BODY : o.space;
+  if (!Number.isFinite(space) || space < BODY) throw new Error('bad space: ' + JSON.stringify(o.space));
   const hp = spot(room.hero, room, 'arena room hero'), fp = spot(room.foe, room, 'arena room foe');
   // shared reach: both sides use the longer reach, so whenever Rowan can hit the foe, the foe can hit him (no hit-and-step-back)
   const reach = Math.max(H.moves.reach, F.moves.reach);
@@ -87,7 +92,7 @@
     x: fp.x, y: fp.y, state: 'enter', hp: F.hp, maxHp: F.hp, ac: F.ac, attack: { bonus: atk.bonus, damage: atk.damage },
     moves: { ...F.moves, reach }, round: 0, left: ticks(F.moves.enter), bold: false, blink: 0, push: null
   };
-  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
+  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, space, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
 }
 
 /** Whether the B menu may open now: not during a foe's tell, a hold, Rowan's swing or drink, or after the end. */
@@ -158,7 +163,7 @@
   const ox = h.x, oy = h.y;
   h.x += dx / n * v; h.y += dy / n * v;
   clamp(h, a.room);
-  if (dist(h, f) < BODY && dist(h, f) < len(ox - f.x, oy - f.y)) { h.x = ox; h.y = oy; }
+  if (dist(h, f) < a.space && dist(h, f) < len(ox - f.x, oy - f.y)) { h.x = ox; h.y = oy; }
   h.face = faceOf(dx, dy);
 }
 
@@ -174,22 +179,28 @@
       return;
     }
     if (d > f.moves.reach * 0.75) {
-      const v = Math.min(f.moves.speed * STEP, d - BODY);
+      const v = Math.min(f.moves.speed * STEP, d - a.space);
       if (v > 0) { f.x += (h.x - f.x) / d * v; f.y += (h.y - f.y) / d * v; clamp(f, a.room); }
     }
     return;
   }
   if (f.state === 'tell') {
     if (--f.left === 0) {
-      // the lunge: the foe closes to Rowan, wherever he has walked (the strike was committed when the tell began)
-      const d = dist(f, h);
-      if (d > BODY) { f.x = h.x + (f.x - h.x) / d * BODY; f.y = h.y + (f.y - h.y) / d * BODY; clamp(f, a.room); }
+      // the strike (committed when the tell began): the body stays where it is; the screen draws the lunge (addendum B)
       f.state = 'recover'; f.left = ticks(f.moves.recover); f.bold = false;
       roll(a, 'foe', ev);
     }
     return;
   }
-  if (f.state === 'recover') { if (--f.left === 0) f.state = 'approach'; }
+  if (f.state === 'recover') {
+    // it walks back from Rowan at its own speed, to BACK pixels beyond its reach or the room's edge (addendum B)
+    const d = dist(f, h), far = f.moves.reach + BACK;
+    if (d < far && d > 0) {
+      const v = Math.min(f.moves.speed * STEP, far - d);
+      if (v > 0) { f.x += (f.x - h.x) / d * v; f.y += (f.y - h.y) / d * v; clamp(f, a.room); }
+    }
+    if (--f.left === 0) f.state = 'approach';
+  }
 }
 
 function drift(b, room) {
```
