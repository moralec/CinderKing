# Step 415: core/state.js: a quest switched on starts at stage 0 (fix)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last card are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`.

**File.** `core/state.js` only. Change nothing else.

**Do.**

Change `moveQuest` in `core/state.js` to the engine's quest rule (DESIGN 5.1): **a quest switched on starts at stage 0**, and each
advance adds one. Keep every other export as it is.

- `moveQuest(state, id, 'on')`: an off quest becomes `{stage: 0, done: false}`; an on quest is unchanged. Returns `{first: false}`.
- `moveQuest(state, id, 'advance')`: stage + 1; throws `Error('quest not on: "<id>"')` when the quest is off. Returns `{first: true}`
  only when the stage went from 0 to 1, else `{first: false}`.
- `moveQuest(state, id, 'done')`: sets `done: true` and keeps the stage; an off quest becomes `{stage: 0, done: true}`. Returns `{first: false}`.
- `questStatus` and `questStage` stay as they are (an on quest at stage 0 is `'on'` with stage 0).

**Acceptance test.** `node plans/v2-core-b/tests/step-415.mjs` (seconds). Syntax first: `node --check core/state.js`.
