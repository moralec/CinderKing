# Step 445: core/hero.js part 6: outfit (which of Rowan's sheets to draw)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/hero.js` only. Change nothing else.

**Do.**

Add to `core/hero.js` (part 6; keep parts 1-5). Export:

- `outfit(hero, items, cast)`: the key of the hero's sprite sheet for what he wears. `cast` is `data/cast.json`; the rule is in
  `cast.hero.outfits`, e.g. `{"armor": {"none": 0, "light": 1, "medium": 2, "heavy": 3}, "shield": 4}`.
  - The number: `outfits.armor.none` with no armour, else `outfits.armor[<the worn armour's category>]` (leather is `'light'`, a
    chain shirt `'medium'`); plus `outfits.shield` when a shield is worn. A category not in `outfits.armor` throws
    `Error('unknown armour weight: "<category>"')`.
  - The key is `cast.hero.id + '-' + number` (`'rowan-0'` to `'rowan-7'`). When `cast.hero.sheets` is given and has no such key, throw
    `Error('no sheet: "<key>"')`.
  - Use the item helper (an armour with `base` takes its base's category).

**Acceptance test.** `node plans/v2-core-d/tests/step-445.mjs` (seconds). Syntax first: `node --check core/hero.js`.
