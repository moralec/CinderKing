# Step 440: core/hero.js part 1: mod, and derive's level numbers (max HP, next level, proficiency)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/hero.js` only. Change nothing else.

**Do.**

Create `core/hero.js` (part 1 of 6; about 170 lines in all). It works out the hero's numbers by the SRD 5.1 rules. Imports: none.

The hero is `state.hero`: `{level, xp, hp, cls, stats: {str, dex, con, int, wis, cha}, worn: {weapon, armor, shield, ...}}`
(`worn` maps a slot to an item id; a missing slot is empty). `items` maps an id to the item's data (the SRD's weapons and armour and
the story's items, one table). `rules` is `data/srd/rules.json` (`level_xp`, `proficiency_bonus`, `hit_die`). `hero.js` knows no item
id and holds no table: every number comes from `items` and `rules`.

Exports for this step:

- `mod(score)`: the ability modifier, `Math.floor((score - 10) / 2)` (8 -> -1, 10 -> 0, 15 -> 2, 16 -> 3).
- `derive(hero, items, rules)`: returns an object. For this step it must have these three fields (parts 2 and 3 add `ac`, `attack`,
  `damage` to the same object):
  - `maxHp`: the hit die is `rules.hit_die[hero.cls]` (Ranger 10); throw `Error('unknown class: "<cls>"')` when there is none.
    Level 1: die + `mod(con)`. Each level after the first adds `Math.max(1, die / 2 + 1 + mod(con))`. So
    `maxHp = die + mod(con) + (level - 1) * Math.max(1, die / 2 + 1 + mod(con))`. Gear never changes it; use `hero.stats.con` as it is.
  - `xpNext`: `rules.level_xp[hero.level]` (the XP total needed for the next level: level 1 -> 300, level 4 -> 6500); `null` when the
    list has no entry (level 20).
  - `proficiency`: `rules.proficiency_bonus[hero.level - 1]` (+2 at levels 1-4, +3 at level 5).

The test checks these against the golden numbers of the current build (plans/v2-core-d/assets/hero-golden.json).

**Acceptance test.** `node plans/v2-core-d/tests/step-440.mjs` (seconds). Syntax first: `node --check core/hero.js`.
