# Step 464: core/story.js part 5: closed roads (gateFor, closedBlocks)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**What `core/story.js` is.** It reads a chapter pack (the chapter's story data: who stands where, what people say, the things Rowan
can use, gates, locks, lights, the journal) and answers "what is true now" with one rule: **the first entry whose `when` is true
wins**. A `when` is a condition string, a list of them, or missing (true); answer it with `cond(when, state, pack.quests)` from
`./cond.js`. `core/story.js` **never changes the state** and knows no person, quest, flag or map by name. A place is written
`"<map>#<spot>"` (e.g. `"brindlemere#reeds"`). A small Prologue pack to look at: `plans/v2-core-e/assets/prologue-pack.json`.

**File.** `core/story.js` only. Change nothing else.

**Do.**

Add to `core/story.js` (part 5; keep parts 1-4). Exports:

- `gateFor(pack, mapId, exitOrBlock, state)`: the first gate of `pack.gates` with `map === mapId` and (`exit === exitOrBlock` or
  `block === exitOrBlock`). A gate is **closed while its `until` condition is false**. Returns the gate's `line` while it is closed,
  else `null`; `null` too when there is no such gate.
- `closedBlocks(pack, mapId, state)`: the `block` names of this map's gates that are closed now, in pack order, each once. Gates with
  no `block` add nothing. None: `[]`.

**Acceptance test.** `node plans/v2-core-e/tests/step-464.mjs` (seconds). Syntax first: `node --check core/story.js`.
