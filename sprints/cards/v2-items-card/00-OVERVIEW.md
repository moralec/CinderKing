# Engine v2, card IC (the item card): one page per item, the simple list with pictures, the same card from the shop (steps 770-777)

The author, 27 Nov: "we are missing the items deep dive. remember we had that?", "the plan of little pages per item was still there,
just not coded / wired", "Items should show the icons". The designs are approved in the old game (board cards CK-42 "One item
card", CK-55 "Items page", CK-121 "quest items say what they are for"; the author, 23 Nov: "Yes. This is awesome."; 24 Nov: "This is
perfect"): the Items list stays simple (`E` for worn, `xN` for counts, each thing with its small picture), A opens the item's
**one-page card** (what it is, its facts, what it would change for Rowan: NOW / WITH IT with marks up or down, one plain sentence, the
money row, the keys; a quest thing says what it is for in Rowan's own words), A on the card does the thing, B goes back; **the same
card** from the shop (buy, sell). Pictures: `assets/08-dagger-card.png`, `10-potion-card.png`, `12-crypt-key-card.png`,
`14-shield-buy.png` (the old 256x192 screen at 4x). Every number of the old card is x1.25 for the 320x240 screen; the words are the
old game's own.

Step 770 is data (texts.card, layouts.card, the list's numbers and pictures by kind, two quest items' notes from the old
`world.json`, the SRD's thrown ranges). Steps 771-773 write `core/itemfacts.js` (new; pure, Node): `facts`, `table`, `foot`, `card`.
Step 774 writes `pages/itemcard.js` (new): `openItemCard(engine, {id, ctx, price})` draws the card and resolves `true` (A did it) or
`false` (B). Steps 775-776 change `pages/items.js` (the list; A opens the card), step 777 `pages/shop.js` (A opens the card; the
ask-twice goes). The other files exist and are reviewed: change only the file each step names.

**New files beyond APPENDIX-D** (to add to the spec): `core/itemfacts.js` (pure; imports `textfit.rows`, `hero.derive`,
`shop-rules.sellPrice`) and `pages/itemcard.js` (imports `parts` group/panel/label and `itemfacts.card`). `pages/items.js` and
`pages/shop.js` gain the import of `openItemCard` (and items.js `itemfacts.facts`).

Steps 770-773 are tested in Node on the build folder's own data (`tests/engine.mjs`, `tests/fakes.mjs`). Steps 774-777 also in
headless Chromium on the real game (`test/review/_game.mjs`, the suite's harness and driver), compared with the approved pictures
at points of the ground, the boxes and the gaps between them (`tests/pics.mjs`: a mock point is the new point / 1.25 x 4).
