# Step 467: core/story.js part 8: fights and triggers (encounterFor, triggersFor)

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

Add to `core/story.js` (part 8, the last; keep parts 1-7). Exports:

- `encounterFor(pack, mapId, zoneNames, state)`: `zoneNames` is the list of zone names Rowan stands in. The first entry of
  `pack.encounters` with `map === mapId`, a `zone` in `zoneNames` and a true `when`: return the entry itself; else `null`.
- `triggersFor(pack, kind, detail, state)`: the triggers of `pack.triggers` that match, in pack order:
  - `kind` `'enter'`, `detail` `{map, from}`: `on === 'enter'`, `map === detail.map`, and (no `from` on the trigger, or
    `from === detail.from`);
  - `kind` `'wear'`, `detail` `{item}`: `on === 'wear'` and `items` includes `detail.item`;
  - and its `when` is true, and it is not (`once` and `isUsed(state, trigger.id)`).
  Any other `kind` throws `Error('unknown trigger kind: "<kind>"')`. None: `[]`.

**Acceptance test.** `node plans/v2-core-e/tests/step-467.mjs` (seconds). Syntax first: `node --check core/story.js`.
