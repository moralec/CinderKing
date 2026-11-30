# Step 761: core/shop-rules.js: whole-gp prices and packs (packPrice; wares and buy with a pack)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly.

**The rule** (the author, 27 Nov): a shop never shows a price under 1 gp. A thing cheaper than 1 gp costs 1 gp. A thing that is not a
weapon may be sold as a pack of N (N a whole number, 1 or more): the pack's price is N times the unit price, kept to the hundredth,
rounded up to a whole gp, and at least 1 gp. Weapons (`kind: 'weapon'`) are never sold in packs. Buying a pack puts all N in the bag.

**File.** `core/shop-rules.js` only. It exists (card V2CC): `wares`, `sellPrice`, `buy`, `sell`, importing `count`, `add`, `remove`,
`addGold` from `./bag.js`. Keep `sellPrice` and `sell` exactly as they are. Change nothing else.

**Do.**

1. Add an export `packPrice(cost, pack = 1)`: `pack` must be a whole number of 1 or more, else throw `Error('bad pack: ' +
   JSON.stringify(pack))`. Return `Math.max(1, Math.ceil(Math.round(cost * pack * 100) / 100))`. (The rounding to the hundredth comes
   first because `10 * 0.1` is `1.0000000000000002` in JavaScript and must give 1, not 2.) Examples: `packPrice(0.1)` 1,
   `packPrice(0.01, 10)` 1, `packPrice(0.5, 2)` 1, `packPrice(0.2, 5)` 1, `packPrice(2)` 2, `packPrice(10)` 10, `packPrice(0.5, 3)` 2,
   `packPrice(12.5)` 13.
2. `wares(shop, items)`: an entry of `shop.wares` is now either an item id (a string, a pack of 1) or an object `{id, pack}`. Return
   `[{id, name, price, pack}]` in the same order: `name` is the item's name (unchanged, no "(xN)": the page adds that), `pack` the
   pack (1 for a plain id), `price` is `packPrice(item.cost_gp, pack)`. Errors, in this order: an id not in `items` throws `unknown
   item: "<id>"` (as now); an item with no `cost_gp` throws `not for sale: "<id>"` (as now); a bad pack throws `bad pack: ...`; a
   weapon with a pack above 1 throws `Error('no packs of weapons: "<id>"')`.
3. `buy(state, id, items, pack = 1)`: the same errors as now for an unknown id or no price, and the two pack errors of `wares` (bad
   pack; a weapon with a pack above 1). The price is `packPrice(items[id].cost_gp, pack)`. When `state.gold` is less than the price,
   return `{ok: false, why: 'gold'}` and change nothing. Otherwise take the price from the gold (`addGold(state, -price)`), add `pack`
   of the item to the bag (`add(state, id, pack)`) and return `{ok: true, why: null}`. The gold is kept to the hundredth (bag.js does
   that): 15.37 gold buying a 1 gp pack leaves 14.37.

**Acceptance test.** `node plans/v2-shop-packs/tests/step-761.mjs` (seconds). Syntax first: `node --check core/shop-rules.js`.
