# Step 443: core/hero.js part 4: whatIf (what wearing an item would change)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/hero.js` only. Change nothing else.

**Do.**

Add to `core/hero.js` (part 4; keep parts 1-3). Export:

- `whatIf(hero, itemId, items, rules)`: what `derive` would give if `itemId` were worn in its slot (replacing what is there), as
  differences from now: `{ac, attack, damage}`, each `after - before`. The shop and the Gear page show these.
  - The slot: the item's `slot` if it has one; else its `kind` when that is `'weapon'`, `'armor'` or `'shield'`. Anything else throws
    `Error('cannot wear: "<id>"')`. (Use the item helper, so an unknown id throws `unknown item`.)
  - `damage` is the difference of the **average** damage: for `NdM+k` the average is `N * (M + 1) / 2 + k`; a plain number is
    itself. (Bare hand `'4'` to rapier `'1d8+3'`: 7.5 - 4 = 3.5.)
  - The hero passed in must be left exactly as it was (work on a copy of `worn`).

**Acceptance test.** `node plans/v2-core-d/tests/step-443.mjs` (seconds). Syntax first: `node --check core/hero.js`.
