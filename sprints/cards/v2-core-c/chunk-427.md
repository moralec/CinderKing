# Step 427: core/battle-rules.js part 3: the spoils and the balance check (spoils, simulate)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/battle-rules.js` only. Change nothing else.

**Do.**

Add to `core/battle-rules.js` (part 3; keep `newFight` and `act`). Import exactly `makeRng` from `'./rng.js'` (it exists:
`makeRng(seed)` gives an rng; the same seed gives the same rolls). Export:

- `spoils(foe, rng, rate)`: what a won fight gives. `rate` defaults to 0.1 (the current game's gold rate). Returns `{xp, gold,
  items}`: `xp` = `foe.xp`; `gold` = `Math.max(1, Math.round(foe.xp * rate))`; `items` = a copy of `foe.items` when the foe data has
  that list, else `[]`. (`rng` is taken for random drops later; it may be unused now.)
- `simulate(heroNow, foe, n, seed)`: the balance check. One rng `makeRng(seed)` for all; `n` fights one after another, each a
  `newFight(heroNow, foe, rng)` played with `{type: 'attack'}` only until it is over. Returns `{won, lost, rounds}`: `won` and
  `lost` the number of fights of each end, `rounds` the **average** `fight.round` of the `n` fights (not rounded). The same seed
  gives the same answer.

**Acceptance test.** `node plans/v2-core-c/tests/step-427.mjs` (seconds). Syntax first: `node --check core/battle-rules.js`.
