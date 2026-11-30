# Step 771: core/itemfacts.js part 1: what a thing is (facts)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. No story word, person or item id in code: words come from `content.texts`, numbers from `content.layouts`.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here and
reviewed: `core/state.js`, `core/bag.js`, `core/hero.js` (`derive(hero, items, rules)` -> `{ac, attack, damage, maxHp, ...}` where
`attack` is a number and `damage` a dice text like `"1d8+3"`), `core/shop-rules.js` (`sellPrice(item)`: half the price, rounded
down), `core/textfit.js` (`rows(text, cols, colsWide, besideRows)` -> `[{text, indent}]`).

**What the item card is** (the author's approved card, CK-42 / CK-55 / CK-121; the picture `plans/v2-items-card/assets/08-dagger-card.png`,
the old 256x192 screen at 4x): one page in four boxes. Box 1: the item's picture, its name, and a line `"Simple weapon · 2 gp"`.
Box 2: up to three rows of facts in sentences (`"1d4 piercing damage."`). Box 3: what it would change for Rowan, a table `ROWAN
NOW WITH IT` with marks up or down, or, for a quest thing, what it is for in Rowan's own words. Box 4: one plain sentence, the money
row and the keys. `core/itemfacts.js` works all of that out as plain data (this card's steps 771-773); `pages/itemcard.js` (step 774)
only draws it.

`content` is the Content (A1): `content.items` is ONE table id -> item (the SRD's weapons, armour, potions and the story's items),
`content.texts.card` the card's words (step 770; `T` below), `content.layouts.card` its numbers (`L` below, `L.cols` = 36 letters a
row), `content.layouts.items.icons` the picture by kind, `content.srd.rules` the rules. `state` is the State (A7): `state.hero`
(`{name, cls, level, hp, stats, worn: {slot: id}}`; `hp` is `null` until first hurt, meaning full), `state.bag` (`{id: count}`),
`state.gold` (kept to 1/100 gp). **Templates:** `fill(s, {k: v})` replaces each `{k}` in `s` by `String(v)` (write this little helper
in the file; do not export it). **An item's slot:** `item.slot`, or else its `kind` when the kind is `'weapon'`, `'armor'` or
`'shield'`, or else none (`null`). **Worn:** `id` is one of the values of `state.hero.worn`.

**File.** `core/itemfacts.js` (new). Change nothing else.

**Do.**

Create `core/itemfacts.js` (part 1 of 3). Import only `rows` from `./textfit.js` (later parts add `derive` from `./hero.js` and
`sellPrice` from `./shop-rules.js`). Export:

- `facts(id, state, content)` -> `{id, name, line, icon, act, facts}`. `item = content.items[id]`; an id not in the table throws
  `Error('unknown item: "<id>"')`.
  - `name`: `item.name`.
  - `icon`: `item.icon`, or else `content.layouts.items.icons[item.kind]`, or else `null` (a picture id like `'ui:potion'`).
  - `act`, what A on the card will do: `'off'` when the item is worn; else `'wield'` when its slot is `'weapon'`; else `'wear'` when it
    has another slot; else `'drink'` when it is **drinkable** (`kind` `'potion'` and `item.effect` has a string `heal`); else `'read'`
    when `item.read` is a string; else `null`.
  - `line`, under the name: when `item.cost_gp` is `undefined` or `null`: `T.quest` if `item.quest` is true, else the kind word
    alone. Otherwise `fill(T.line, {kind: <kind word>, price: Math.round(item.cost_gp * 100) / 100})`. **The kind word:** kind
    `'weapon'`: `fill(T.kind.weapon, {cat})` with `cat` = the first word of `item.category`, its first letter a capital (`"simple
    melee"` -> `"Simple"`); `'armor'`: `fill(T.kind.armor, {cat})` with `cat` = `item.category` with a capital (`"Light"`);
    `'shield'`: `T.kind.shield`; `'potion'`: `T.kind.potion`; any other kind: `T.kind.other`. (`"Simple weapon · 2 gp"`,
    `"Potion · 50 gp"`, `"Quest item"`.)
  - `facts`, at most **3** strings (keep the first three), by kind:
    - `'weapon'`: (1) `fill(T.damage, {dice: item.damage, type: item.damage_type})`; (2) the properties: `item.properties` without
      `'monk'` and `'ammunition'`, in their order; when they have `'thrown'` and the item has a `range`, that word becomes
      `fill(T.thrown, {near: range[0], far: range[1]})`; when there is no `'thrown'` but a `range`, `fill(T.range, {near, far})` is
      added at the end; if any are left, the row is them joined with `', '`, first letter a capital, then `'.'` (`"Finesse, light,
      thrown 20/60."`); (3) the weight rows (below).
    - `'armor'`: (1) the AC: `fill(T.ac_flat, {base})` when `item.ac.dex_bonus` is false, else `fill(T.ac_dex_max, {base, max:
      item.ac.max_dex})` when `item.ac.max_dex` is set, else `fill(T.ac_dex, {base})`; (2) `T.noisy` when
      `item.stealth_disadvantage`, else `T.quiet`; (3) `fill(T.weighs, {lb: item.weight}) + ' ' + (item.str_minimum ? fill(T.str,
      {n: item.str_minimum}) : T.no_str)`. No count for armour.
    - `'shield'`: `fill(T.shield, {n: item.ac_bonus ?? 2})`, `T.hand`, then the weight rows.
    - drinkable: `fill(T.heals, {dice, lo, hi})` where the heal text `"NdD+K"` (or `"NdD-K"`, or `"NdD"`) is written `dice` =
      `"NdD + K"` (`"NdD - K"`, `"NdD"`), `lo` = N + K and `hi` = N x D + K (`"2d4+2"` -> `"Heals 2d4 + 2 HP: 4 to 10."`; a heal
      text not of that form throws `Error('bad dice: "<text>"')`); then `T.used_up`; then the count row when there is a count.
    - anything else: the rows of `item.desc` (`rows(item.desc, L.cols, L.cols, 0)`, their `text`), or `[]` when it has no `desc`.
  - **The weight rows** (weapon, shield): `w = fill(T.weighs, {lb: item.weight})`. `n = state.bag[id] || 0` (how many in the bag; a
    worn one is not in the bag). When `n` is 0: one row `w`. Else `c = fill(T.count, {n: n < 10 ? T.numbers[n] : String(n)})`;
    when `w + ' ' + c` has at most `L.cols` letters it is one row, else two rows `w` and `c`. (`"Weighs 1 lb. One in the bag."`)
  - **The count row** (drinkable): `c` as above, when `n` is above 0.

**Acceptance test.** `node plans/v2-items-card/tests/step-771.mjs` (seconds). Syntax first: `node --check core/itemfacts.js`.
