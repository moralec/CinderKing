# Step 461: core/story.js part 2: plain lines in turn (lineFor)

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

Add to `core/story.js` (part 2; keep part 1). Export:

- `lineFor(talk, n)`: `talk` is a talk with `turn: true` (plain lines: no replies, one `greet` page a press, in turn); `n` is the
  person's turn number (0 the first time). Returns `{page, mood, next}`: `page` is `talk.greet[n % talk.greet.length]` (as it is: a
  string or an object), `mood` is `talk.mood` or `null`, `next` is `(n + 1) % talk.greet.length` (the caller stores it; after the
  last line it starts again at 0). Throws `Error('not a plain-lines talk: ...')` when `talk.turn` is not true.

**Acceptance test.** `node plans/v2-core-e/tests/step-461.mjs` (seconds). Syntax first: `node --check core/story.js`.
