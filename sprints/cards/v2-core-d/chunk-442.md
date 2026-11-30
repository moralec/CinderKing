# Step 442: core/hero.js part 3: derive's attack and damage

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/hero.js` only. Change nothing else.

**Do.**

Add to `core/hero.js` (part 3; keep parts 1 and 2). `derive(hero, items, rules)` now returns all six fields:
`{maxHp, ac, attack, damage, xpNext, proficiency}`.

The hero is `state.hero`: `{level, xp, hp, cls, stats: {str, dex, con, int, wis, cha}, worn: {weapon, armor, shield, ...}}`
(`worn` maps a slot to an item id; a missing slot is empty). `items` maps an id to the item's data (the SRD's weapons and armour and
the story's items, one table). `rules` is `data/srd/rules.json` (`level_xp`, `proficiency_bonus`, `hit_die`). `hero.js` knows no item
id and holds no table: every number comes from `items` and `rules`.

Use the item helper and the raised scores of part 2. The weapon is `worn.weapon`; with no weapon, use a bare hand: damage text `'1'`,
no properties, no category.

- **Ability modifier** (rules.json `attack_ability`): a weapon whose `properties` include `'finesse'` uses the better of `mod(str)` and
  `mod(dex)`; a weapon whose `category` contains `'ranged'` uses `mod(dex)`; anything else, and the bare hand, uses `mod(str)`.
- **`attack`** (a number): ability modifier + `proficiency` + the `effect.attack_bonus` of every worn item.
- **`damage`** (a string): read the weapon's `damage` text as `NdM`, `NdM+k` or `NdM-k`, or a plain whole number (`'1'`: no dice).
  Add up `k` (the text's own bonus, or the plain number) + ability modifier + the `effect.damage_bonus` of every worn item. Then
  - with dice: `'NdM+k'` when the total is above 0, `'NdM'` when it is 0, `'NdM-k'` when below (`'1d8+3'`, `'1d4'`, `'1d4-1'`);
  - with no dice: the plain number `String(Math.max(1, total))` (a bare hand with STR 16 gives `'4'`; with STR 8, `'1'`).

**Acceptance test.** `node plans/v2-core-d/tests/step-442.mjs` (seconds). Syntax first: `node --check core/hero.js`.
