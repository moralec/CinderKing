# Step 411: core/state.js part 1: a new game state, flags and quests

Feature: **engine v2** (code). The game is being rewritten as a small engine (design: CinderKing docs/designs/engine-v2/). Every file
of `core/` is plain JavaScript: an ES module with **named exports only** (no default export), no classes needed, **no browser
things** (no `window`, `document`, `Phaser`), so it runs in Node. Errors are thrown as `Error` with a message naming the value.
Comments say why, briefly.

**File.** `core/state.js` only. Create the folder if it is missing. Change nothing else.

**Do.**

Create `core/state.js` (part 1 of 2; the whole file is about 140 lines). It makes and changes the one game state (the save
shape below); it never reads anything beyond what it is passed, never draws, never saves. Exports for this step:

- `newState(game, rules)`: `game` is the manifest (`game.start = {at: "map#spot", facing, gold, hero: {stats}}`); `rules` the SRD rules
  (not needed yet; accept and ignore). Returns exactly these keys:
  `{save: 2, saved: null, playtime: 0, at: {map, spot, x: null, y: null, facing}, hero: {level: 1, xp: 0, hp: null, stats: <a copy of game.start.hero.stats>, worn: {}}, bag: {}, gold: game.start.gold, flags: [], quests: {}, notes: {}, used: [], seen: {covers: [], lines: {}}, rng: 1}`
  where `map` and `spot` come from splitting `game.start.at` at `#`. (`hp` stays null: the hero rules fill it later.)
- `setFlag(state, flag)`: adds the flag to `state.flags` once (adding twice keeps one).
- `questStatus(state, id)`: `'off'` when the quest is not in `state.quests`, `'done'` when `state.quests[id].done`, else `'on'`.
- `questStage(state, id)`: the quest's `stage` number, 0 when off.
- `moveQuest(state, id, to)`: `to` is `'on'` (an off quest becomes `{stage: 1, done: false}`; an on quest is unchanged), `'advance'`
  (stage + 1; throws `Error('quest not on: "<id>"')` when the quest is off) or `'done'` (sets `done: true`, keeps the stage; an off
  quest becomes `{stage: 1, done: true}`). Returns `{first: boolean}`: true only when the stage went from 0 to 1.

**Acceptance test.** `node plans/v2-core-a/tests/step-411.mjs` (seconds). Syntax first: `node --check core/state.js`.
