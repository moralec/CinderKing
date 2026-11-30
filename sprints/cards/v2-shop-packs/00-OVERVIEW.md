# Engine v2, card SP (shop packs): whole-gold prices, packs for cheap things (steps 761-763)

The author's decision (27 Nov, docs/design-records/engine-v2.md): **a shop never shows a price under 1 gp.** A weapon (or anything)
cheaper than 1 gp simply costs 1 gp, one at a time ("Weapons like a club or quarterstaff should be 1gp"). A cheap thing that is
**not** a weapon may be sold as a **pack** ("Torch (x10)", 1 gp): buying gives the whole pack into the bag. Weapons are never sold in
packs. A pack's price is the pack times the unit price, kept to the hundredth, rounded **up** to a whole gp, and never under 1 gp
(ten torches at 0.01 gp are 0.1 gp, which is 1 gp). Mabel's stock after this card: Club 1 gp, Quarterstaff 1 gp, Torch (x10) 1 gp,
Rations (1 day) (x2) 1 gp; the rest at their SRD price.

Step 761 changes `core/shop-rules.js` (card V2CC, D9): `packPrice`, and `wares` and `buy` that know a pack. Step 762 changes
`pages/shop.js` (card V2PB, D28): a pack's row and question say "Name (xN)", and buying passes the pack on. Step 763 is data:
`data/shops.json` gets the two packs, and `test/data-check.mjs` reads a ware that is `{id, pack}`. Selling is **not** changed: one
item at a time at `sellPrice` (half the SRD price, rounded down), as today. These files exist already and are reviewed: change only
what each step says, and keep everything else as it is.

Step 761 and 763 are tested in Node. Step 762 is tested in headless Chromium on the real game (`main.js` on game-v2's own data,
through `test/review/_game.mjs` and the suite's harness and driver); the shop page's layout and words, which the real data does not
carry yet, come from `plans/v2-shop-packs/assets/shop-words.json` (the ones card V2PB used).
