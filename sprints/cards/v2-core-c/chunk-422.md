# Step 422: core/shop-rules.js part 1: the wares and the selling price

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/shop-rules.js` only. Change nothing else.

**Do.**

Create `core/shop-rules.js` (part 1 of 2; about 90 lines in all). The rules of a shop: what it sells, at what price, and what a
thing sells back for. It never draws and never asks for a confirm (the shop page does). Items are data: `items` is a table from an
item id to its data, and an item's price is its `cost_gp` field (gold pieces, from the SRD; `null` or missing = not for sale).
Export for this step:

- `wares(shop, items)`: `shop` is one shop of `content.shops`, `{keeper, wares: [item ids]}`. Returns `[{id, name, price}]` in the
  order of `shop.wares`, with `name` and `price` (= `cost_gp`) from the item's data. An id that is not in `items` throws
  `Error('unknown item: "<id>"')`; an item with no price throws `Error('not for sale: "<id>"')`.
- `sellPrice(item)`: half the item's `cost_gp`, rounded down (`Math.floor`). An item with no price gives 0.

This step imports nothing yet.

**Acceptance test.** `node plans/v2-core-c/tests/step-422.mjs` (seconds). Syntax first: `node --check core/shop-rules.js`.
