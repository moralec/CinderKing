# Step 441: core/hero.js part 2: derive's armour class (ac)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/hero.js` only. Change nothing else.

**Do.**

Add to `core/hero.js` (part 2; keep part 1). `derive(hero, items, rules)` now also returns `ac`.

The hero is `state.hero`: `{level, xp, hp, cls, stats: {str, dex, con, int, wis, cha}, worn: {weapon, armor, shield, ...}}`
(`worn` maps a slot to an item id; a missing slot is empty). `items` maps an id to the item's data (the SRD's weapons and armour and
the story's items, one table). `rules` is `data/srd/rules.json` (`level_xp`, `proficiency_bonus`, `hit_die`). `hero.js` knows no item
id and holds no table: every number comes from `items` and `rules`.

**Finding an item.** Write one small helper (not exported) used by every later part: the data for id `x` is `items[x]`; throw
`Error('unknown item: "<x>"')` when it is missing. If that data has `base` (the id of another item), the result is the base item's
fields with this item's own fields on top (`{...items[base], ...items[x]}`), so a magic chain shirt has the chain shirt's `ac`.

**Raised scores.** A worn item whose `effect.set_ability` is like `{"dex": 18}` raises that score to the value when the value is
higher. Use these raised scores for `ac` (and, in part 3, attack and damage); `maxHp` keeps the hero's own scores.

**`ac`** (rules.json `armor_class`):
- no armour worn: `10 + mod(dex)`;
- armour worn (`worn.armor`): its `ac.base`, plus `mod(dex)` when `ac.dex_bonus` is true, but at most `ac.max_dex` when that is given
  (chain shirt: 13 + min(2, 2) = 15; leather: 11 + 2 = 13);
- a worn shield (`worn.shield`) adds its own `ac_bonus` (2);
- then add `effect.ac_bonus` of every worn item, in any slot (a ring of protection: `effect: {ac_bonus: 1}`).

**Acceptance test.** `node plans/v2-core-d/tests/step-441.mjs` (seconds). Syntax first: `node --check core/hero.js`.
