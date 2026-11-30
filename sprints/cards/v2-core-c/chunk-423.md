# Step 423: core/shop-rules.js part 2: buy and sell

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/shop-rules.js` only. Change nothing else.

**Do.**

Add to `core/shop-rules.js` (part 2; keep `wares` and `sellPrice`). The game state has `gold` (a number) and `bag` (`{id: count}`);
change them **only** through `core/bag.js`. Import exactly `count`, `add`, `remove` and `addGold` from `'./bag.js'` (they exist:
`count(state, id)` is how many are in the bag, worn things not counted; `add(state, id, n = 1)`; `remove(state, id, n = 1)` returns
true/false; `addGold(state, n)` returns false and changes nothing when the gold would go below 0). Export:

- `buy(state, id, items)`: the item's price is `items[id].cost_gp`. An id not in `items` throws `Error('unknown item: "<id>"')`;
  an item with no price throws `Error('not for sale: "<id>"')`. When `state.gold` is less than the price, return `{ok: false,
  why: 'gold'}` and change nothing. Otherwise take the price from the gold, add one of the item to the bag and return
  `{ok: true, why: null}`. Buying with exactly the price leaves 0 gold.
- `sell(state, id, items)`: returns `{ok, gold}`. It cannot be sold (return `{ok: false, gold: 0}`, change nothing) when there is
  none of it in the bag (a worn thing is not in the bag, so it cannot be sold), when it is not in `items`, or when `sellPrice` of it
  is 0 (no price). Otherwise remove one from the bag, add `sellPrice(item)` to the gold and return `{ok: true, gold: <that price>}`.

**Acceptance test.** `node plans/v2-core-c/tests/step-423.mjs` (seconds). Syntax first: `node --check core/shop-rules.js`.
