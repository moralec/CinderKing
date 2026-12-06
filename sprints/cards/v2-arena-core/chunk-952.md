# Step 952: core/arena.js (new): newArena and step, the room, Rowan walking, the foe entering and walking to him

Create `core/arena.js`. No other file changes.

**Why:** the action battle (design action-battle) puts every fight in a small walled room where Rowan walks freely and one foe
comes at him. The rules of that room live in one pure file that the screen (a later card) only draws and feeds keys to. Pure means
the tests and the balance check run it in Node, and the same arena, keys and dice always give the same result. This step makes the
room, Rowan's walking and the foe's walking; steps 953-954 add the attacks and the end.

**What to do:**

1.  A comment at the top: what the file is (steps 952-954, design action-battle), what it copies (Solarus, behaviour only, GPLv3
    against this engine's MIT: the hero's states, an enemy that walks to the hero, attacks and recovers, knockback and blink;
    Tuxemon: a monster's moves as data), that there is no dodge, and that it is pure.
2.  Exports: `STEP = 1 / 60` (one step in seconds), `HOLD = 19` (steps the arena holds while a die tumbles, used from step 953),
    `BODY = 12` (two bodies never come closer, in pixels).
3.  `ticks(s)` (not exported) = `Math.max(1, Math.round(s * 60))`: seconds in the data become whole steps.
4.  `export function newArena(o)`: `o = { room, hero, foe, dice, boss, flee }`.
    -   `room = { w, h, wall, hero: [x, y], foe: [x, y] }` in pixels. Bodies stay within `wall .. w - wall` and `wall .. h - wall`.
    -   `hero = { hp, maxHp, ac, attack, damage, moves: { speed, reach, swing, round } }` (speed in px a second; reach in px;
        swing and round in seconds).
    -   `foe` is an SRD monster (`hp`, `ac`, `attacks[0] = { bonus, damage }`) with `moves: { speed, reach, enter, tell, recover,
        round, bold }`.
    -   `dice` has `int`, `roll` and `next` (core/rng.js); `boss` defaults to false; `flee` to 0.6 (0 to 1).
    -   **Shared reach:** both sides use the longer of the two reaches, `reach = Math.max(hero.moves.reach, foe.moves.reach)`,
        written into the copied `hero.moves` and `foe.moves`. Whenever Rowan can hit the foe, the foe can hit him, so hitting and
        stepping back out of a shorter reach does not work (the author's choice, 6 Dec).
    -   Every number is checked; a bad one throws `bad <what>: <value as JSON>`, where `<what>` is `arena room w` (`h`, `wall`;
        each at least 1), `arena room hero` / `arena room foe` (a spot that is not `[x, y]` inside the walls), `hero hp`,
        `hero maxHp` (at least 1), `hero ac`, `hero attack`, `hero damage` (not a string), `hero moves <k>` (more than 0),
        `foe hp`, `foe ac`, `foe attack` (missing, or bonus or damage wrong), `foe moves speed` (0 or more), `foe moves <k>`
        (more than 0), `flee`. No room is `bad arena room`; no dice is `no dice for the arena`.
    -   Returns a plain object: `{ room, hero, foe, dice, boss, flee, steps: 0, hold: 0, quiet: 0, pending: null, over: null }`,
        with `hero = { x, y, face, state: 'free', hp, maxHp, ac, attack, damage, moves, round: 0, left: 0, aim: false, blink: 0,
        push: null }` (`face` towards the foe: `left`/`right` when it is further across than up or down, else `up`/`down`) and
        `foe = { x, y, state: 'enter', hp, maxHp: hp, ac, attack: { bonus, damage }, moves, round: 0, left: ticks(enter),
        bold: false, blink: 0, push: null }`. It copies what it keeps; it never changes `o`.
5.  `export function step(a, keys)`: `keys = { dx, dy }`, each -1, 0 or 1 (anything else throws `bad keys dx: ...`). After the end
    (`a.over` set) it returns `[]` and changes nothing. Otherwise `a.steps += 1`, then Rowan, then the foe, then the knockback
    drift (below), and it returns the step's events (none yet).
    -   **Rowan** (`free`): `round` counts down to 0; with a direction he moves `speed * STEP` along it (a diagonal is the same
        length), stopped by the walls; a move that would bring him closer than `BODY` to the foe is undone; `face` is `left`/`right`
        when `dx` is not 0, else `up`/`down`.
    -   **The foe:** `round` counts down; `enter` counts `left` down and then becomes `approach`; `approach` walks towards Rowan at
        `speed * STEP` while it is further than `0.75 * reach`, never ending closer than `BODY`, stopped by the walls.
    -   **Drift:** for each body, `blink` counts down to 0 and a `push` `{dx, dy, left}` moves it `dx * 8 / 9`, `dy * 8 / 9`
        (walls stop it) and counts `left` down; at 0 `push` is `null`. (Nothing sets them before step 953.)
6.  Named exports only; no Phaser, `window`, `document`, clock or `Math.random`; no game name. Distances use `Math.sqrt`
    (exactly rounded in every browser), never `Math.hypot`, so the desktop and the handheld agree to the last bit.

Test: `node plans/v2-arena-core/tests/step-952.mjs`

Reference:

```diff
--- /dev/null
+++ b/core/arena.js
@@ -0,0 +1,149 @@
+/** core/arena.js – the one-against-one arena as data: positions, timers and dice, no drawing (design action-battle, steps 952-954). */
+
+// After Solarus (behaviour only: Solarus is GPLv3, this engine MIT): the hero's states (free, sword swinging), an enemy that walks to
+// the hero, attacks and recovers, and the knockback and blink after a hit. After Tuxemon: a monster's moves are data (`moves`).
+// There is no dodge. Every attack that reaches is settled by strike() (core/battle-rules.js): the d20 against AC decides, never the
+// movement. An attack is committed when it starts: Rowan's when A is pressed with the foe in his reach, the foe's when its tell starts.
+// Pure: step() advances the arena by one fixed step of 1/60 s; the same arena, keys and dice give the same events.
+
+
+/** One step of the arena, in seconds. */
+export const STEP = 1 / 60;
+/** Steps the arena holds still while a die tumbles (0.32 s). */
+export const HOLD = 19;
+/** Two bodies never come closer than this, in pixels. */
+export const BODY = 12;
+const BLINK = 30;       // steps a body blinks after a hit (0.5 s): a look only
+const PUSH = 9;         // steps of knockback (0.15 s)
+const PUSH_PX = 8;      // pixels of knockback
+
+const ticks = (s) => Math.max(1, Math.round(s * 60));
+// Math.sqrt is exactly rounded in every browser (hypot is not), so the desktop and the handheld agree to the last bit
+const len = (x, y) => Math.sqrt(x * x + y * y);
+const dist = (a, b) => len(a.x - b.x, a.y - b.y);
+
+function num(v, what, min) {
+  if (!Number.isFinite(v) || v < min) throw new Error('bad ' + what + ': ' + JSON.stringify(v));
+  return v;
+}
+
+function spot(p, room, what) {
+  if (!Array.isArray(p) || p.length !== 2) throw new Error('bad ' + what + ': ' + JSON.stringify(p));
+  const [x, y] = p;
+  if (!Number.isFinite(x) || !Number.isFinite(y) || x < room.wall || x > room.w - room.wall || y < room.wall || y > room.h - room.wall) {
+    throw new Error('bad ' + what + ': ' + JSON.stringify(p));
+  }
+  return { x, y };
+}
+
+function clamp(b, room) {
+  b.x = Math.min(room.w - room.wall, Math.max(room.wall, b.x));
+  b.y = Math.min(room.h - room.wall, Math.max(room.wall, b.y));
+}
+
+function faceOf(dx, dy) {
+  if (dx !== 0) return dx < 0 ? 'left' : 'right';
+  return dy < 0 ? 'up' : 'down';
+}
+
+/**
+ * A new arena.
+ * @param {{room: {w: number, h: number, wall: number, hero: number[], foe: number[]},
+ *   hero: {hp: number, maxHp: number, ac: number, attack: number, damage: string, moves: {speed: number, reach: number, swing: number, round: number}},
+ *   foe: {hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>, moves: {speed: number, reach: number, enter: number, tell: number, recover: number, round: number, bold: number}},
+ *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number}} o
+ */
+export function newArena(o) {
+  const room = o && o.room;
+  if (!room) throw new Error('bad arena room: ' + JSON.stringify(room));
+  for (const k of ['w', 'h', 'wall']) num(room[k], 'arena room ' + k, 1);
+  const H = o.hero, F = o.foe;
+  if (!H || !H.moves) throw new Error('bad hero: ' + JSON.stringify(H));
+  if (!F || !F.moves) throw new Error('bad foe: ' + JSON.stringify(F));
+  num(H.hp, 'hero hp', 1); num(H.maxHp, 'hero maxHp', 1); num(H.ac, 'hero ac', 0); num(H.attack, 'hero attack', -99);
+  if (typeof H.damage !== 'string') throw new Error('bad hero damage: ' + JSON.stringify(H.damage));
+  for (const k of ['speed', 'reach', 'swing', 'round']) num(H.moves[k], 'hero moves ' + k, Number.MIN_VALUE);
+  num(F.hp, 'foe hp', 1); num(F.ac, 'foe ac', 0);
+  const atk = F.attacks && F.attacks[0];
+  if (!atk || !Number.isFinite(atk.bonus) || typeof atk.damage !== 'string') throw new Error('bad foe attack: ' + JSON.stringify(atk));
+  num(F.moves.speed, 'foe moves speed', 0);
+  for (const k of ['reach', 'enter', 'tell', 'recover', 'round', 'bold']) num(F.moves[k], 'foe moves ' + k, Number.MIN_VALUE);
+  const dice = o.dice;
+  if (!dice || typeof dice.int !== 'function' || typeof dice.roll !== 'function' || typeof dice.next !== 'function') {
+    throw new Error('no dice for the arena');
+  }
+  const flee = o.flee === undefined ? 0.6 : o.flee;
+  if (!Number.isFinite(flee) || flee < 0 || flee > 1) throw new Error('bad flee: ' + JSON.stringify(flee));
+  const hp = spot(room.hero, room, 'arena room hero'), fp = spot(room.foe, room, 'arena room foe');
+  // shared reach: both sides use the longer reach, so whenever Rowan can hit the foe, the foe can hit him (no hit-and-step-back)
+  const reach = Math.max(H.moves.reach, F.moves.reach);
+  const hero = {
+    x: hp.x, y: hp.y, face: 'down', state: 'free', hp: H.hp, maxHp: H.maxHp, ac: H.ac, attack: H.attack, damage: H.damage,
+    moves: { ...H.moves, reach }, round: 0, left: 0, aim: false, blink: 0, push: null
+  };
+  hero.face = faceOf(Math.abs(fp.x - hp.x) >= Math.abs(fp.y - hp.y) ? Math.sign(fp.x - hp.x) : 0, Math.sign(fp.y - hp.y));
+  const foe = {
+    x: fp.x, y: fp.y, state: 'enter', hp: F.hp, maxHp: F.hp, ac: F.ac, attack: { bonus: atk.bonus, damage: atk.damage },
+    moves: { ...F.moves, reach }, round: 0, left: ticks(F.moves.enter), bold: false, blink: 0, push: null
+  };
+  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, steps: 0, hold: 0, quiet: 0, pending: null, over: null };
+}
+
+
+function heroStep(a, keys, ev) {
+  const h = a.hero, f = a.foe;
+  if (h.round > 0) h.round--;
+  const dx = keys.dx || 0, dy = keys.dy || 0;
+  if (dx === 0 && dy === 0) return;
+  const n = len(dx, dy), v = h.moves.speed * STEP;
+  const ox = h.x, oy = h.y;
+  h.x += dx / n * v; h.y += dy / n * v;
+  clamp(h, a.room);
+  if (dist(h, f) < BODY && dist(h, f) < len(ox - f.x, oy - f.y)) { h.x = ox; h.y = oy; }
+  h.face = faceOf(dx, dy);
+}
+
+function foeStep(a, ev) {
+  const h = a.hero, f = a.foe;
+  if (f.round > 0) f.round--;
+  if (f.state === 'enter') { if (--f.left === 0) f.state = 'approach'; return; }
+  if (f.state === 'approach') {
+    const d = dist(f, h);
+    if (d > f.moves.reach * 0.75) {
+      const v = Math.min(f.moves.speed * STEP, d - BODY);
+      if (v > 0) { f.x += (h.x - f.x) / d * v; f.y += (h.y - f.y) / d * v; clamp(f, a.room); }
+    }
+    return;
+  }
+}
+
+function drift(b, room) {
+  if (b.blink > 0) b.blink--;
+  if (b.push) {
+    b.x += b.push.dx * PUSH_PX / PUSH; b.y += b.push.dy * PUSH_PX / PUSH;
+    clamp(b, room);
+    if (--b.push.left === 0) b.push = null;
+  }
+}
+
+/**
+ * Advance the arena by one step (1/60 s).
+ * @param {object} a an arena from newArena
+ * @param {{dx?: number, dy?: number, a?: boolean, drink?: number, run?: boolean}} [keys] dx, dy: -1, 0 or 1; a: A pressed this step;
+ *   drink: the heal of a draught taken from the B menu; run: Run picked in the B menu
+ * @returns {Array<object>} what happened in this step
+ */
+export function step(a, keys) {
+  keys = keys || {};
+  for (const k of ['dx', 'dy']) {
+    if (keys[k] !== undefined && keys[k] !== -1 && keys[k] !== 0 && keys[k] !== 1) throw new Error('bad keys ' + k + ': ' + JSON.stringify(keys[k]));
+  }
+  if (a.over !== null) return [];
+  const ev = [];
+  a.steps++;
+  heroStep(a, keys, ev);
+  if (a.hold === 0 && a.over === null) foeStep(a, ev);
+  drift(a.hero, a.room);
+  drift(a.foe, a.room);
+  return ev;
+}
```
