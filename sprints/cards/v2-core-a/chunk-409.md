# Step 409: core/rng.js: seeded random numbers (makeRng)

Feature: **engine v2** (code). The game is being rewritten as a small engine (design: CinderKing docs/designs/engine-v2/). Every file
of `core/` is plain JavaScript: an ES module with **named exports only** (no default export), no classes needed, **no browser
things** (no `window`, `document`, `Phaser`), so it runs in Node. Errors are thrown as `Error` with a message naming the value.
Comments say why, briefly.

**File.** `core/rng.js` only. Create the folder if it is missing. Change nothing else.

**Do.**

Create `core/rng.js` (about 40 lines). One export:

- `makeRng(seed)`: `seed` a whole number. Returns an object `{next(), int(n), roll(dice), chance(p), seed()}`:
  - `next()`: a number in [0, 1), from a small deterministic generator (for example mulberry32) driven by the seed; the same seed always gives the same sequence.
  - `int(n)`: a whole number 0..n-1 (uses `next`).
  - `roll(dice)`: a dice text like `'2d4+2'`, `'1d8'`, `'1d6-1'`, `'3d6'`: rolls each die with `int` and returns the total. Throws `Error('bad dice: "<text>"')` for anything else.
  - `chance(p)`: true with probability `p` (0..1), using `next`.
  - `seed()`: the generator's current internal state as a whole number, so a saved game can continue the same sequence: `makeRng(r.seed())` continues where `r` is.

**Acceptance test.** `node plans/v2-core-a/tests/step-409.mjs` (seconds). Syntax first: `node --check core/rng.js`.
