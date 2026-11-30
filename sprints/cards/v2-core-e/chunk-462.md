# Step 462: core/story.js part 3: things on a map (thingsOn, entryFor)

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

Add to `core/story.js` (part 3; keep parts 1-2). Also import `isUsed` from `./state.js`. Exports:

- `thingsOn(pack, mapId, state)`: for every thing of `pack.things` whose `at` is on map `mapId` (the part before `#`), in pack order,
  `{id, spot, sprite, solid}`: `spot` the part after `#`; `sprite` the thing's `sprite` when it has one and its `show` is true (no
  `show` = true), else `null`; `solid` the thing's `solid`, default `true`. A thing whose `show` is false is still listed (its sprite
  is `null`). No things on that map: `[]`.
- `entryFor(thing, state, quests)`: the **first** entry of `thing.says` whose `when` is true and that is not used up, or `null`. An
  entry with `once: true` is used up when `isUsed(state, thing.id)` is true. `quests` as in `repliesFor` (optional, default `{}`).

**Acceptance test.** `node plans/v2-core-e/tests/step-462.mjs` (seconds). Syntax first: `node --check core/story.js`.
