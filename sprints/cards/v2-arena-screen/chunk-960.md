# Step 960: systems/arena.js (new): the fight's input and its first picture

Create `systems/arena.js`.

**Why:** `core/arena.js` (card V2AC) holds the arena's rules and state but draws nothing and reads no data. The screen needs two
things first: the `newArena` input built from the game's data, and the fight drawn as it opens. The engine names no foe or place:
every number and picture comes from the game folder (battle.json `arena` and `moves`, backdrops.json `arenas`, layouts.json `arena`,
all checked by card V2AD). Nothing calls this file yet (card V2AM does), so the game does not change.

**What to do:**

1.  `export function arenaInput(content, spec)`, pure. `spec = {foeId, foe, hero: {hp, maxHp, ac, attack, damage}, dice, boss,
    backdrop}` (`foe` is the SRD monster). It throws when `battle.arena`, `battle.moves.default` or `backdrops.arenas.default` is
    missing. It returns `{input, picture, frames}`:
    -   `input.room` a copy of `arena.room`; `input.hero` the spec's hero with `moves: {...arena.hero, round: arena.round}`;
        `input.foe` `{hp, ac, attacks}` of the monster with `moves: {...moves.default, ...moves[foeId], round: arena.round}` without
        `frames`; `input.dice` the spec's; `input.boss` `!!spec.boss`; `input.flee` `arena.flee` when it is given.
    -   `picture`: `arenas.bosses[foeId]`, else `arenas[backdrop]` (not `bosses` or `note`), else `arenas.default`; its `picture` path.
    -   `frames`: the merged moves' `frames`, or `null`.
2.  `export function createArena(engine)` returning `{open, view, close, active}`. `open(spec)` throws if a fight is open; makes
    `newArena(input)`; loads and draws, on `layouts.arena.layer`: the picture at (0, 0) first; Rowan's sprite (his outfit's sheet,
    `core/hero.js outfit`, at `layouts.arena.hero.scale`, the stand frame of his facing) with his feet on his body's spot; the foe:
    its frame sheet's first walk frame at scale 1, or, with no frames, its battle portrait (`battle.portraits`) at
    `layouts.arena.foe.scale`, bobbing 2 px every 15 steps, its feet on its spot; the two HP bars (`pages/parts.js bar`,
    `layouts.arena.bars.hero` and `.foe`). A body's foot is its centre's y plus half of `BODY`. It pushes an input mode named
    `battle`, as the menu battle's is (its `press` does nothing yet) and returns a promise resolved with the result when the fight ends (step 961).
3.  `view()`: null when no fight is open, else `{steps, hold, over, canPause, boss, hero: {x, y, hp, maxHp, state, face},
    foe: {x, y, hp, maxHp, state, bold}, log, lastRoll}`. `close()`: destroys every handle, pops the mode if it is on top, forgets
    the fight.

**Not changed:** every other file.

Test: `node plans/v2-arena-screen/tests/step-960.mjs`

Reference:

```diff
--- /dev/null
+++ b/systems/arena.js
@@ -0,0 +1,111 @@
+// systems/arena.js — the arena's screen (design action-battle, piece 5; card V2AS). core/arena.js keeps the rules and the state;
+// this file builds its input from the game's data, draws the fight, turns the frames' time into fixed steps of 1/60 s, reads the
+// keys and draws what each step's events say. The engine names no foe or place: every number and picture is in the game folder
+// (battle.json arena and moves, backdrops.json arenas, layouts.json arena, texts.json battle).
+// What it copies: Solarus's hero and enemy states (free, sword swinging; walk to the hero, attack, recover) as core/arena.js
+// already does; nothing of Solarus's or Tuxemon's code (both GPLv3; the engine is MIT).
+import { newArena, step, canPause, BODY } from '../core/arena.js';
+import { outfit } from '../core/hero.js';
+
+const BOB_EVERY = 15;    // steps between the two heights of a still portrait
+
+/**
+ * The newArena input for a fight, from the game's data (design action-battle, piece 5). Pure.
+ * spec: {foeId, foe (the SRD monster), hero: {hp, maxHp, ac, attack, damage}, dice, boss, backdrop}.
+ * Both sides take battle.json arena.round; the foe's moves are moves.default with moves[foeId] over it, field by field, without
+ * `frames`; the picture is arenas.bosses[foeId], else arenas[backdrop], else arenas.default.
+ * @returns {{input: object, picture: string, frames: object|null}}
+ */
+export function arenaInput(content, spec) {
+  const A = content.battle.arena, M = content.battle.moves, AR = content.backdrops.arenas;
+  if (!A || !M || !M.default || !AR || !AR.default) {
+    throw new Error('no arena data: battle.json arena and moves.default, backdrops.json arenas.default');
+  }
+  const { frames, ...moves } = { ...M.default, ...(M[spec.foeId] || {}) };
+  const own = (k) => k && k !== 'bosses' && k !== 'note' && AR[k] ? AR[k] : null;
+  const picture = (AR.bosses && AR.bosses[spec.foeId]) || own(spec.backdrop) || AR.default;
+  const input = {
+    room: { ...A.room },
+    hero: { ...spec.hero, moves: { ...A.hero, round: A.round } },
+    foe: { hp: spec.foe.hp, ac: spec.foe.ac, attacks: spec.foe.attacks, moves: { ...moves, round: A.round } },
+    dice: spec.dice,
+    boss: !!spec.boss,
+  };
+  if (A.flee !== undefined) input.flee = A.flee;
+  return { input, picture: picture.picture, frames: frames || null };
+}
+
+/**
+ * createArena(engine) -> {open(spec), update(ms), stepN(n, keys), view(), close()}
+ * open(spec): draws the fight and resolves with 'won', 'lost' or 'fled' when it is over (the screen stays until close()).
+ * update(ms): every frame (main.js), the frame's time: the steps it holds, at most 4. stepN(n, keys): the test hook's stepping.
+ */
+export function createArena(engine) {
+  const content = engine.content, cast = content.cast, L = content.layouts.arena, T = content.texts.battle;
+  const parts = engine.pages.parts;
+  let a = null, done = null, frames = null, foeSize = null, portrait = null;
+  let h = {};             // the handles
+  let log = [], lastRoll = null;
+
+  const ink = (s) => parseInt(String(s).slice(1), 16);
+  const fs = () => (frames ? 1 : L.foe.scale);
+  // a body's centre is its (x, y) in the room; the room is drawn at the screen's (0, 0), so a room pixel is a screen pixel
+  function heroAt() {
+    const s = L.hero.scale;
+    return [Math.round(a.hero.x - cast.frame.w * s / 2), Math.round(a.hero.y + BODY / 2 - cast.frame.feet * s)];
+  }
+  function foeAt() {
+    const s = fs(), [w, hh] = foeSize, bob = portrait !== null && a.foe.state !== 'dead' ? (Math.floor(a.steps / BOB_EVERY) % 2) * 2 : 0;
+    return [Math.round(a.foe.x - w * s / 2), Math.round(a.foe.y + BODY / 2 - hh * s) - bob];
+  }
+
+  async function open(spec) {
+    if (a) throw new Error('an arena fight is already open');
+    const built = arenaInput(content, spec);
+    a = newArena(built.input);
+    frames = built.frames; log = []; lastRoll = null;
+    const layer = L.layer;
+    await engine.screen.loadImage(built.picture, built.picture);
+    h.picture = engine.draw.image(layer, built.picture, 0, 0);
+    // Rowan, in his outfit's sheet, standing towards the foe
+    const sheet = cast.hero.sheets[outfit(engine.state.hero, content.items, cast)];
+    await engine.screen.loadSheet(sheet, sheet, cast.frame.w, cast.frame.h);
+    h.heroSheet = sheet;
+    h.hero = engine.draw.sprite(layer, sheet, cast.frame.stand[a.hero.face], ...heroAt(), { scale: L.hero.scale });
+    // the foe: its frames (battle.json moves.<id>.frames), else its still portrait, bobbing 2 px
+    if (frames) {
+      await engine.screen.loadSheet(frames.sheet, frames.sheet, frames.size[0], frames.size[1]);
+      foeSize = frames.size; portrait = null;
+      h.foe = engine.draw.sprite(layer, frames.sheet, frames.walk[0], ...foeAt());
+    } else {
+      const P = content.battle.portraits, e = P.monsters[spec.foeId];
+      if (!e) throw new Error('no portrait: "' + spec.foeId + '"');
+      await engine.screen.loadSheet(P.sheet, P.sheet, P.size, P.size);
+      foeSize = [P.size, P.size]; portrait = e.frame;
+      h.foe = engine.draw.sprite(layer, P.sheet, e.frame, ...foeAt(), { scale: L.foe.scale });
+    }
+    h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
+    h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
+    h.mode = { name: 'battle', press() {} };
+    engine.input.push(h.mode);
+    return new Promise((resolve) => { done = resolve; });
+  }
+
+
+  function view() {
+    if (!a) return null;
+    const side = (s) => ({ x: s.x, y: s.y, hp: s.hp, maxHp: s.maxHp, state: s.state });
+    return { steps: a.steps, hold: a.hold, over: a.over, canPause: canPause(a), boss: a.boss,
+      hero: { ...side(a.hero), face: a.hero.face }, foe: { ...side(a.foe), bold: a.foe.bold }, log: [...log], lastRoll };
+  }
+
+  /** Take the screen down (the caller ends the fight: card V2AM). */
+  function close() {
+    if (!a) return;
+    for (const k of Object.keys(h)) if (h[k] && typeof h[k].destroy === 'function') h[k].destroy();
+    if (engine.input.top() === h.mode) engine.input.pop(h.mode);
+    h = {}; a = null; done = null;
+  }
+
+  return { open, view, close, active: () => !!a };
+}
```
