# Step 460: core/story.js part 1: the talk that is true now (talkFor, repliesFor)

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

Create `core/story.js` (part 1 of 8; about 220 lines in all). Import `cond` from `./cond.js`. Exports for this step:

- `talkFor(pack, who, state)`: `pack.talks[who]` is a list of talks. Returns the **first** talk whose `when` is true (a talk with no
  `when` is always true), or `null` when none is true or `who` has no talks.
- `repliesFor(talk, state, quests)`: returns the talk's `replies` whose `when` is true (no `when` = true), **in their order**, as the
  same objects. A talk with no `replies` gives `[]`. `quests` is the pack's `quests` (optional, default `{}`): pass it to `cond`
  so a `chapter-N` condition can be answered.

Neither changes `state`.

**Acceptance test.** `node plans/v2-core-e/tests/step-460.mjs` (seconds). Syntax first: `node --check core/story.js`.
