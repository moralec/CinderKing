# Step 773: core/itemfacts.js part 3: the money row and the keys (foot), and the whole card (card)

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

**File.** `core/itemfacts.js` only (it exists: `facts`, `table`). Keep parts 1 and 2 as they are. Change nothing else.

**The card has three ways in** (`ctx`): `'bag'` (from the Items or Gear page: A does the thing), `'buy'` (from a shop's Buy list: A
buys it at `price`), `'sell'` (from the shop's Sell list: A sells it for `price`). The same card, only box 4 changes.

**Do.**

Add to `core/itemfacts.js` (part 3 of 3). Add `sellPrice` from `./shop-rules.js` to the imports. Export:

- `foot(id, state, content, ctx = 'bag', price)` -> `{sentence, money, keys, can, red}`: box 4. `sentence` is `table(id, state,
  content).sentence`. `act` is `facts(id, state, content).act`. `gold = Math.floor(state.gold)` (gold is kept to 1/100 gp, shown
  whole). `red` is `false` unless said. `can` says whether A on the card does something.
  - `ctx` `'bag'`: `money` = `fill(T.worth, {price: Math.round(item.cost_gp * 100) / 100, sell: sellPrice(item)})` (`"Worth 2 gp;
    sells for 1."`); when `item.cost_gp` is `undefined` or `null`: `T.not_sale` if `item.quest` is true, else `T.no_price`.
    `keys` = `fill(T.keys_do, {act: T.acts[act]})` when `act` is not `null` (`"A wield  B back"`), else `T.keys_back`. `can` =
    `act !== null`, except a drink when Rowan's HP is full (`hp >= max` as in part 2): then `can` is `false` (the potion is kept).
  - `ctx` `'buy'`: `price` must be a number, else throw `Error('bad price: ' + JSON.stringify(price))`. When `state.gold <
    price`: `money` = `fill(T.short, {gold, n: price - gold})`, `keys` = `T.keys_poor`, `can` `false`, `red` `true`. Else `money` =
    `fill(T.gold_to, {gold, after: Math.floor(state.gold - price)})` (`"Gold 215 → 205"`), `keys` = `fill(T.keys_buy, {price})`,
    `can` `true`.
  - `ctx` `'sell'`: when the item is worn: `money` = `T.worn_sell`, `keys` = `T.keys_back`, `can` `false`. Else when it has no
    `cost_gp`: `money` as for `'bag'` (`T.not_sale` / `T.no_price`), `keys` `T.keys_back`, `can` `false`. Else `price` must be a
    number (the same error), `money` = `fill(T.gold_to, {gold, after: Math.floor(state.gold + price)})`, `keys` =
    `fill(T.keys_sell, {price})`, `can` `true`.
  - any other `ctx` throws `Error('unknown card context: "<ctx>"')`.
- `card(id, state, content, ctx = 'bag', price)` -> everything the page draws, one object: the fields of `facts` (`id, name, line,
  icon, act, facts`), of `table` (`head, rows, marks`) and of `foot` (`sentence, money, keys, can, red`).

**Acceptance test.** `node plans/v2-items-card/tests/step-773.mjs` (seconds). Syntax first: `node --check core/itemfacts.js`.
