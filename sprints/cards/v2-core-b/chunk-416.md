# Step 416: core/cond.js part 1: parse a condition

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last card are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`.

**File.** `core/cond.js` only. Change nothing else.

**Do.**

Create `core/cond.js` (part 1 of 2; about 110 lines in all). It answers conditions; it never changes the state and knows no flag or
quest by name. Export for this step:

- `parse(text)`: returns `{form, id, a, b, inner}` (fields not used by a form are omitted) for these forms (DESIGN 5.1):
  - `chapter-<N>` -> `{form: 'chapter', a: N}`
  - `done:<quest>`, `active:<quest>` -> `{form: 'done' | 'active', id}`
  - `stage:<quest>:<n>` -> `{form: 'stage', id, a: n, b: n}`; `stage:<quest>:<a>-<b>` -> `{form: 'stage', id, a, b}`
  - `not:<condition>` -> `{form: 'not', inner: parse(condition)}`
  - `has:<item>`, `used:<id>` -> `{form: 'has' | 'used', id}`
  - `armed` -> `{form: 'armed'}`
  - `gold:<n>` -> `{form: 'gold', a: n}`
  - a plain flag `<name>` (lower-case letters, digits and hyphens, starting with a letter or digit) -> `{form: 'flag', id: name}`
  Ids are lower-case letters, digits and hyphens. Numbers are whole numbers. Anything else throws `Error('unknown condition: "<text>"')`.

**Acceptance test.** `node plans/v2-core-b/tests/step-416.mjs` (seconds). Syntax first: `node --check core/cond.js`.
