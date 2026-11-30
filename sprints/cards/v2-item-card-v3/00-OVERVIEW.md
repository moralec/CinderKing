# Card V2C3: item card v3 (one step, 899)

The author approved the look on 28 Nov (board/designs/item-card-v2) and said "yes go ahead" on 30 Nov. Today's card (card V2IS) still
shows the old green four-box layout with Rowan's line, the price and "what it changes for you". The v3 card is white boxes floating on
ochre parchment (#e3cf9f) with the item books' red for the name and headings, and three boxes only: Story, Characteristics, Special
features. No keys line (A selects, B goes back), no Rowan line, no price outside a shop.

| Step | File | What |
|---|---|---|
| 899 | pages/itemcard.js | the v3 look; Story scrolls with up/down; money line only in buy/sell; every caller keeps its promise |

**Before queuing:** run `data-proposal/install.py` from `game-v2/` (adds `layouts.card3`, `texts.card3`; nothing else changes).

**Queue entry:** round `V2C3`, folder `v2-item-card-v3`, steps `[899]`, check `node plans/v2-item-card-v3/tests/step-899.mjs`.

**After landing:** apply `review-tests.after-landing.diff` (r45 and r29 no longer expect the old "Not enough gold." keys line; the red
"N gp short." money line says it). Nothing else in the suite changes.

**Stories:** the card reads a new optional `story` field on an item. Until an item has one it shows the item's `desc` and, for a letter,
its written words ("It reads: ..."); an SRD weapon with neither shows an empty Story box (see `shots/after-rapier.png` against
`shots/after-rapier-with-story.png`, which uses the mockup's draft story). Writing the stories is data work, separate from this card.

**Files:** `chunk-899.md` (the spec), `itemcard.js.ref` (the reference), `tests/step-899.mjs`, `data-proposal/install.py`,
`review-tests.after-landing.diff`, `shots/before-*.png` and `shots/after-*.png` (the rapier, Father's note, the torches' Buy card).
