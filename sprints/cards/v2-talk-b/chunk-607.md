# Step 607: hook.js part 2: player, dialogueOpen, flags, quests, start, actions.setFlag, actions.setQuest

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D39 and APPENDIX-A A10).
`hook.js` imports nothing, uses no Phaser, and is used by no engine file: it is how the suite reads the game. Part 1 (card V2BA) made
`installHook(engine)` set `window.__game` to an object with the getters `ready`, `idle`, `mode`, `screen` and the function `drawn()`.

**File.** `hook.js` only. Change nothing else.

**Do.**

Add to the object `installHook` puts on `window.__game` (part 2; keep the five members of part 1 as they are). The hook now also uses
`engine.state` (read it **each time**: a load replaces the object), `engine.content.game`, `engine.talk.open()` and
`engine.walk.refresh()`. Getters, written in the object literal like part 1's, each returning **a new copy** (so changing what a test
got changes nothing in the game):

- `player`: `{x, y, map, facing}` from `engine.state.at`.
- `dialogueOpen`: `true` while the conversation box is open (`engine.talk.open()`; `false` when there is no `engine.talk`).
- `flags`: a copy of `engine.state.flags`.
- `quests`: a copy of `engine.state.quests` (`{"lost-things": {stage, done}}`), copied deep.
- `start`: a copy of `engine.content.game.start`, copied deep.
- `blocked(x, y)` (a function, not a getter): `true` when Rowan cannot step onto that cell of the current map: `engine.map.solid(x, y)`
  (walls, water, gates and solid things), or something solid there that is not Rowan himself (`engine.actors.at(x, y)` returns `{kind, id, solid}` or null: blocked when
  `solid` and `id !== 'rowan'`; skip this check without `engine.actors`).
  The suite finds its paths with it.

And `actions`, an object of set-ups for tests (A10: never the thing a test passes on). Each changes the state, then returns
`engine.walk.refresh()` (a promise: the people, things, blocks and light worked out again):

- `actions.setFlag(flag)`: adds `flag` to `engine.state.flags` unless it is already there.
- `actions.setQuest(id, stage)`: `stage` a whole number from 0: `engine.state.quests[id] = {stage, done: false}`; `'done'`: done,
  keeping the stage it had (0 when it was off); `'off'`: the quest is removed. Anything else throws
  `Error('unknown quest stage: "<stage>"')`.

**Acceptance test.** `node plans/v2-talk-b/tests/step-607.mjs` (seconds; Node, with a pretend `window` and engine). Syntax first:
`node --check hook.js`.
