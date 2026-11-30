# Step 465: core/story.js part 6: locked doors and the light (lockFor, lightFor)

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

Add to `core/story.js` (part 6; keep parts 1-5). Exports:

- `lockFor(pack, doorRef, state, noRoom)`: `doorRef` is `'map#door'`. The first lock of `pack.locks` with `door === doorRef` whose
  `when` is true: return its `line`. Otherwise, when `noRoom` is `true` (the door's map object has no `to`: a house with no room
  yet), return the line of `pack.doors[doorRef]`, else of `pack.doors['*']`; a door line may be a string or `{new: "<text>"}` (text
  not yet in the script): return the text. Otherwise `null` (also when `pack.doors` is missing). `noRoom` is optional (default false).
- `lightFor(pack, mapId, state)`: the `overlay` of the first entry of `pack.lights` with `map === mapId` whose `when` is true, or `null`.

**Acceptance test.** `node plans/v2-core-e/tests/step-465.mjs` (seconds). Syntax first: `node --check core/story.js`.
