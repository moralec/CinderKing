# Step 994: an arena attack is decided when it lands

Change `core/arena.js`, `core/content.js` and `systems/arena.js` only.

**The test's set-up (not to change):** part 1 drives `core/arena.js` with scripted dice (`v2-arena-core/tests/_arena.mjs`, read from the
card folder when `plans/` lacks it); part 2 opens CinderKing's own folder as the game over this build's engine. Both are there and
work; a failure is in the two files. Do not create `data/` and do not write files under `plans/`.

**Why:** addendum F (approved 9 Dec): "if you are not close enough strike always misses. And this should be for both." So that
walking back during a tell does not beat every foe (the author's pick the same day): a foe may chase during its tell, and its strike
reaches a little further than its reach.

**What to do:**
* `core/arena.js` heroStep: when the swing ends (`--h.left === 0`), roll for the hero if the foe is not dead and `dist(h, f) <=
  h.moves.reach`; else push `{kind: 'miss', by: 'hero'}`. The press of A stays as now (its `swing` or `short` event, the round).
* `core/arena.js` foeStep: when the tell ends, roll for the foe if `dist(f, h) <= f.moves.reach`; else push `{kind: 'miss', by: 'foe'}`.
  The foe recovers either way, as now.
* `core/arena.js` newArena: the foe's `moves.chase` (true or false; left out, false; else throw) and `moves.overreach` (pixels, 0 or
  more; left out, 0; else throw), kept in `foe.moves`. During the tell, a foe with `chase` walks towards Rowan at its speed, never
  inside `space` (as it approaches). Its strike rolls when `dist(f, h) <= f.moves.reach + f.moves.overreach`.
* `core/content.js`, battle.json moves (each entry): `chase`, when given, true or false (a ContentError naming `moves.<id>.chase`);
  `overreach`, when given, a number 0 or more (`moves.<id>.overreach`).
* Rewrite the header comment's "There is no dodge ... committed when it starts" to say an attack is decided when it lands.
* `systems/arena.js` told(): a `miss` event logs `'<by> miss (out of reach)'`, plays `miss`, shows the big word `T.miss` when
  `L.word`; for the foe, its picture lunges `L.lunge` pixels towards Rowan (as at a strike).

**Test:** `node plans/v2-arena-reach/tests/step-994.mjs`

## Reference diff

```diff
--- i/core/arena.js
+++ w/core/arena.js
@@ -2,8 +2,11 @@
 
 // After Solarus (behaviour only: Solarus is GPLv3, this engine MIT): the hero's states (free, sword swinging), an enemy that walks to
 // the hero, attacks and recovers, and the knockback and blink after a hit. After Tuxemon: a monster's moves are data (`moves`).
-// There is no dodge. Every attack that reaches is settled by strike() (core/battle-rules.js): the d20 against AC decides, never the
-// movement. An attack is committed when it starts: Rowan's when A is pressed with the foe in his reach, the foe's when its tell starts.
+// Every attack that reaches is settled by strike() (core/battle-rules.js): the d20 against AC. Addendum F (approved 9 Dec): an attack
+// is decided when it lands, not when it starts: Rowan's at the end of his swing, the foe's at the end of its tell; in reach then, it
+// rolls; out of reach, it misses with no die (a `miss` event). Landed or missed, it has cost that side its round. So that walking
+// back during a tell does not beat every foe (addendum F, 9 Dec): a foe with moves.chase keeps coming during its tell, and its
+// strike reaches moves.overreach pixels beyond the reach (the lunge).
 // Pure: step() advances the arena by one fixed step of 1/60 s; the same arena, keys and dice give the same events.
 
 import { strike } from './battle-rules.js';
@@ -53,7 +56,7 @@
  * A new arena.
  * @param {{room: {w: number, h: number, wall: number, hero: number[], foe: number[]},
  *   hero: {hp: number, maxHp: number, ac: number, attack: number, damage: string, moves: {speed: number, reach: number, swing: number, round: number}},
- *   foe: {hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>, moves: {speed: number, reach: number, enter: number, tell: number, recover: number, round: number, bold: number}},
+ *   foe: {hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>, moves: {speed: number, reach: number, enter: number, tell: number, recover: number, round: number, bold: number, chase?: boolean, overreach?: number}},
  *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number, space?: number, hold?: number}} o
  *   space: the least distance between the two bodies' centres, in pixels (addendum B); left out, BODY.
  *   hold: the steps a roll holds the fight still, a whole number, at least HOLD (addendum D); left out, HOLD.
@@ -73,6 +76,9 @@
   if (!atk || !Number.isFinite(atk.bonus) || typeof atk.damage !== 'string') throw new Error('bad foe attack: ' + JSON.stringify(atk));
   num(F.moves.speed, 'foe moves speed', 0);
   for (const k of ['reach', 'enter', 'tell', 'recover', 'round', 'bold']) num(F.moves[k], 'foe moves ' + k, Number.MIN_VALUE);
+  // addendum F: chase, whether it keeps coming during its tell (left out, false); overreach, pixels its strike reaches beyond the reach
+  if (F.moves.chase !== undefined && typeof F.moves.chase !== 'boolean') throw new Error('bad foe moves chase: ' + JSON.stringify(F.moves.chase));
+  if (F.moves.overreach !== undefined) num(F.moves.overreach, 'foe moves overreach', 0);
   const dice = o.dice;
   if (!dice || typeof dice.int !== 'function' || typeof dice.roll !== 'function' || typeof dice.next !== 'function') {
     throw new Error('no dice for the arena');
@@ -94,7 +100,7 @@
   hero.face = faceOf(Math.abs(fp.x - hp.x) >= Math.abs(fp.y - hp.y) ? Math.sign(fp.x - hp.x) : 0, Math.sign(fp.y - hp.y));
   const foe = {
     x: fp.x, y: fp.y, state: 'enter', hp: F.hp, maxHp: F.hp, ac: F.ac, attack: { bonus: atk.bonus, damage: atk.damage },
-    moves: { ...F.moves, reach }, round: 0, left: ticks(F.moves.enter), bold: false, blink: 0, push: null
+    moves: { ...F.moves, reach, chase: !!F.moves.chase, overreach: F.moves.overreach || 0 }, round: 0, left: ticks(F.moves.enter), bold: false, blink: 0, push: null
   };
   return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, space, holdLen: hold, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
 }
@@ -133,7 +139,12 @@
   const h = a.hero, f = a.foe;
   if (h.round > 0) h.round--;
   if (h.state === 'swing') {
-    if (--h.left === 0) { h.state = 'free'; if (h.aim) roll(a, 'hero', ev); }
+    if (--h.left === 0) {
+      h.state = 'free';
+      // addendum F: decided as the swing lands: the foe within reach now, it rolls; else a miss with no die
+      if (f.state !== 'dead' && dist(h, f) <= h.moves.reach) roll(a, 'hero', ev);
+      else ev.push({ kind: 'miss', by: 'hero' });
+    }
     return;
   }
   if (h.state === 'still') {
@@ -189,10 +200,17 @@
     return;
   }
   if (f.state === 'tell') {
+    // addendum F: a foe that chases keeps coming at its own speed during its tell, never inside `space`
+    if (f.moves.chase) {
+      const d = dist(f, h), v = Math.min(f.moves.speed * STEP, d - a.space);
+      if (v > 0) { f.x += (h.x - f.x) / d * v; f.y += (h.y - f.y) / d * v; clamp(f, a.room); }
+    }
     if (--f.left === 0) {
-      // the strike (committed when the tell began): the body stays where it is; the screen draws the lunge (addendum B)
+      // the strike: the body stays where it is; the screen draws the lunge (addendum B). Addendum F: decided now, as it lands:
+      // Rowan within reach and its overreach, it rolls; else a miss with no die. Either way the foe recovers.
       f.state = 'recover'; f.left = ticks(f.moves.recover); f.bold = false;
-      roll(a, 'foe', ev);
+      if (dist(f, h) <= f.moves.reach + f.moves.overreach) roll(a, 'foe', ev);
+      else ev.push({ kind: 'miss', by: 'foe' });
     }
     return;
   }
--- i/core/content.js
+++ w/core/content.js
@@ -467,6 +467,9 @@
       for (const k of ['enter', 'tell', 'recover', 'bold']) field(k, Number.MIN_VALUE, 'must be a number of seconds, more than 0');
       // a foe's own time between strikes (addendum B): it wins over the pace from its speed
       if (m.round !== undefined) num(m.round, battlePath, `${at}.round`, Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
+      // addendum F: chase, true or false (it keeps coming during its tell); overreach, pixels its strike reaches beyond the reach
+      if (m.chase !== undefined && typeof m.chase !== 'boolean') throw ContentError(`${battlePath}: ${at}.chase must be true or false (got ${JSON.stringify(m.chase)})`, battlePath, `${at}.chase`);
+      if (m.overreach !== undefined) num(m.overreach, battlePath, `${at}.overreach`, 0, Infinity, 'must be a number of pixels, 0 or more');
       if (m.frames !== undefined) frameSet(m.frames, at + '.frames', ['walk', 'tell', 'hurt'], ['strike', 'recoil']);
       // the shape of its lunge (addendum C): arc, how high the picture rises on the way (below 0: it dips); lift, how far above
       // the ground it is always drawn (a flyer); room pixels, each 0 when left out
--- i/systems/arena.js
+++ w/systems/arena.js
@@ -466,6 +466,15 @@
       if (L.hpbar) { bars[e.who] = { kind: 'hit', from: shown[e.who], to: e.hp, max: on.maxHp, i: 0, n: ticks(L.hpbar.drain) }; flash[e.who] = ticks(L.hpbar.flash); }
       shown[e.who] = e.hp;
       if (e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
+    } else if (e.kind === 'miss') {
+      // addendum F: an attack that lands out of reach: the miss sound and the big word, no die and no hold; a foe's lunges at the air
+      log.push(`${e.by} miss (out of reach)`);
+      play('miss');
+      if (L.word) showWord(T.miss, 'miss');
+      if (e.by === 'foe' && L.lunge) {
+        const d = Math.sqrt((a.hero.x - a.foe.x) ** 2 + (a.hero.y - a.foe.y) ** 2) || 1;
+        lunge.foe = { dx: (a.hero.x - a.foe.x) / d, dy: (a.hero.y - a.foe.y) / d, px: L.lunge, i: 0, n: HOLD - SHOW };
+      }
     } else if (e.kind === 'over') {
       if (e.result === 'lost') play('lose');
     } else if (e.kind === 'drink') {
```
