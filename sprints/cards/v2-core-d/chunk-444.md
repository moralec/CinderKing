# Step 444: core/hero.js part 5: grantXp and healHero

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/hero.js` only. Change nothing else.

**Do.**

Add to `core/hero.js` (part 5; keep parts 1-4). Exports:

- `grantXp(hero, n, rules)`: `n` must be a whole number 0 or more, else throw `Error('bad xp: <n>')`. Adds `n` to `hero.xp`. Then,
  while `rules.level_xp[hero.level]` exists and `hero.xp` is at least that much, `hero.level` goes up by one. If any level was gained,
  `hero.hp` becomes the new maximum (the `maxHp` rule of part 1; it needs only the hero and `rules`). Returns the number of levels
  gained (0, 1, or more when a big reward skips levels).
- `healHero(hero, amount, maxHp)`: `amount` is `'full'` or a whole number above 0; anything else throws `Error('bad heal: "<amount>"')`.
  `'full'` sets `hero.hp` to `maxHp`; a number adds it, never above `maxHp`. A `hero.hp` of `null` (a brand-new state) counts as 0.
  Returns the HP actually restored (new hp - old hp; 0 when already full).

**Acceptance test.** `node plans/v2-core-d/tests/step-444.mjs` (seconds). Syntax first: `node --check core/hero.js`.
