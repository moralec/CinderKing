# Step 762: pages/shop.js: a pack's row says "Name (xN)"; buying gives the whole pack

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `pages/` is an ES module
with **named exports only**; it draws only through the engine object it is given (no `Phaser`, no `window`, no `document`). No story
word in code: words come from `engine.content.texts`. Comments say why, briefly.

**What is there.** `pages/shop.js` exists (card V2PB) and works: `openShop(engine, {shop})` lists `wares(shopData, items)` as priced
rows (`pricedRow(name, price, L.cols)`), the first A on a row asks (`T.ask` with `{name, price}`), the second buys
(`buy(engine.state, w.id, items)`; `T.bought` with `{name}` or `T.poor`), Right shows the Sell list, Left goes back. `core/shop-rules.js`
now (step 761) gives each ware `{id, name, price, pack}`: `price` is a whole number of gp for the whole pack, `pack` is 1 for a single
thing; and `buy(state, id, items, pack)` takes the pack and puts all of it in the bag.

**File.** `pages/shop.js` only. Change nothing else; the Sell list stays as it is.

**Do.**

1. Add a small helper (not exported) `wareName(w)`: `w.name + ' (x' + w.pack + ')'` when `w.pack > 1`, else `w.name`. Example:
   `{name: 'Torch', pack: 10}` gives `"Torch (x10)"`; `{name: 'Club', pack: 1}` gives `"Club"`.
2. Use `wareName(w)` instead of `w.name` in the three places of the Buy list: the priced rows (both where the rows are first made and
   in `switchToBuy`), the question (`T.ask` `{name: wareName(w), price: w.price}`) and the bought line (`T.bought` `{name: wareName(w)}`).
3. The second A buys with the pack: `buy(engine.state, w.id, items, w.pack)`.

So a row reads `"Torch (x10)"` padded to `L.cols - 1` letters then `"1"`; the question `"Buy Torch (x10) for 1 gp?"`; buying it
takes 1 gp and adds 10 torches to the bag.

**Acceptance test.** `node plans/v2-shop-packs/tests/step-762.mjs` (about 20 s: the real game in headless Chromium). Syntax first:
`node --check pages/shop.js`.
