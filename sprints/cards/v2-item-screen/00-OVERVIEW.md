# Card V2IS: the one item screen

The author, 29 Nov: "all screens that have items you highlight behave the same. Look with options to go to the full screen. This
means the sellers screen too", "Logic here is to share as much as possible", and, simplifying: "exactly the same screen 3 times with
different titles: My bag, On sale, Barrel etc. For buy and sell we can have different entries in the conversation to buy or sell.
The bag should not show anything equipped."

So there is **one** item screen, `pages/itemscreen.js`, with one layout: a title, one grid, side lines, the strip, the options box
(the screen's own actions, then Look closer, then Cancel) and an optional button under the grid (TAKE ALL). Every screen with things
in it is that screen with a different title, different things and different actions (a **spec**). No tabs, no second grid: the
Gear screen (Rowan and his twelve places) will be its own page later, reusing only small parts.

Design: board/designs/item-grid/NOTES.md and its mockups (loot.png). Reference screenshot: reference-shot.png (a barrel spec).

| Step | File | What |
|---|---|---|
| 880 | pages/itemcard.js | a look-only card, `ctx: 'look'`: no action on the keys line; A and B close it, resolving false |
| 881 | pages/itemscreen.js (new) | `openItemScreen(engine, spec)`: the one item screen |

880 goes first: 881's Look closer opens the look-only card.

**The specs, for the cards after this one** (not in this card):

| Screen | Title | Things | Actions | Opened from |
|---|---|---|---|---|
| My bag | "My bag" | the bag, nothing worn | Drink / Read / Wear / Use, as fits | the menu |
| On sale | the seller's | the seller's wares | "Buy for N" | a talk reply, "I'd like to buy" |
| Sell | "My bag" | the bag, nothing worn | "Sell for N" | a talk reply, "I'd like to sell" |
| A container | its name | what is inside | Take; TAKE ALL under the grid | A on a painted barrel, crate or sack |

**Data (Claude's, not this card's):** `data-proposal/layouts.itemscreen.json` and `texts.itemscreen.json`. **Install them into
game-v2 before this card is queued** (`cd game-v2 && python3 ../sprints/cards/v2-item-screen/data-proposal/install.py`): the
runner's copy needs them, because `test/data-check.mjs` (run by card v2-items-card's step 770) refuses code that reads data that is
not there. Installed alone they change nothing (nothing reads them yet) and data-check stays clean; checked. The tests set the same
values at runtime, so they do not depend on the install.

**Verified** in a scratch copy of game-v2 (29 Nov):
- today's code: step-880 fails (5: "unknown card context: look"), step-881 fails (no pages/itemscreen.js);
- today's code + step 880's reference: step-880 passes, step-881 fails;
- both references: both pass; data-check all good; still passing: v2-arrow-near 864, 865; v2-looks-fix 874; v2-items-card 770–777;
  test/review r27, r45, r52. (r30 fails on today's code too, before this card.)

**Not in this card:** the four screens' specs and wiring (talk replies to buy and sell, containers opening it, the menu's My bag),
retiring pages/items.js and pages/shop.js, the Gear page, icons for weapons and armour (only some things have pictures; a thing with
no icon shows as a filled place with no picture).
