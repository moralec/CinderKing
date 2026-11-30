# Step 417: core/cond.js part 2: answer a condition (cond)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last card are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`.

**File.** `core/cond.js` only. Change nothing else.

**Do.**

Add to `core/cond.js` (part 2; keep `parse`). Export:

- `cond(when, state, quests)`: `when` is a condition string, a list of them (all must be true), `undefined`/`null` or `[]` (true).
  `state` is the game state (`flags`, `quests` `{id: {stage, done}}`, `used`, `gold`, `bag`, `hero.worn`); `quests` is the chapter
  pack's quests `{id: {kind, chapter}}`. Answers:
  - flag: in `state.flags`; `done:q`: `state.quests[q]` exists and `done`; `active:q`: exists and not done;
  - `stage:q:a-b`: exists, not done, `a <= stage <= b`;
  - `chapter-N`: some quest in `quests` with `kind === 'main'` and `chapter === N` exists in `state.quests` with stage > 0 or done;
  - `not:c`: the opposite of c; `has:i`: in the bag or worn (use `has` from `./bag.js`); `armed`: use `armed` from `./bag.js`;
  - `used:id`: in `state.used`; `gold:n`: `state.gold >= n`.
  Import only `has` and `armed` from `./bag.js`.

**Acceptance test.** `node plans/v2-core-b/tests/step-417.mjs` (seconds). Syntax first: `node --check core/cond.js`.
