# One way to handle items, on every screen (mockup, 29 Nov, for the author's OK)

The author, 29 Nov: "all screens that have items you highlight behave the same. Look with options to go to the full screen. This
means the sellers screen too."

**The one behaviour (a shared part, pages/parts.js itemGrid + itemMenu, used by Gear, Items, Loot and the Shop):**

1. **Highlight:** the 26 px grid, gold outline on the cursor. The strip shows the short look: name (and price on the shop), one
   line, and for things he can wear the comparison with what he wears ("Dmg 1d4+3, was 1d8+3"). Keys: "A choose  B back".
2. **A:** a small options box over the corner of the strip. The screen's own action first, then **Look closer**, then Cancel:

| Screen | First option | Then |
|---|---|---|
| Loot | Take | Look closer, Cancel (TAKE ALL stays under the grid) |
| Shop, Buy tab | Buy for N | Look closer, Cancel |
| Shop, Sell tab (his bag) | Sell for N | Look closer, Cancel |
| Gear (fits grid) | Wear (or Take off, on the worn one) | Look closer, Cancel |
| Items | Drink / Read / Wear / Use, as fits | Look closer, Cancel |

3. **Look closer** opens the full item card (the v3 card approved 28 Nov: Story, Characteristics) in its look-only form; B on it
   returns to the same screen with the cursor where it was. The card no longer does the buying or wearing itself: the action lives
   in the options box, so it is in one place for every screen.
4. **B** in the box closes the box; B on the grid leaves the screen.

The Shop moves from today's text list to the grid, with BUY / SELL tabs (left/right on the tabs) and his silver at the top.
loot.png, shop.png, gear.png, three.png.

## Share as much as possible (the author, 29 Nov: "Logic here is to share as much as possible")

One part, `pages/itemscreen.js` `openItemScreen(engine, spec)`, owns everything the four screens have in common: the panel, the
grid(s) and cursor, the strip, the options box, Look closer (the item card, look-only), B to back out, keeping the cursor where it
was, redrawing after an action. A screen is only a **spec** (data and a few small functions):

- `title`, optional `tabs` (Shop: Buy / Sell), optional `side` lines (In my bag / Silver / AC Hit Dmg);
- `areas`: one or more grids (Loot, Shop, Items: one; Gear: the 12-place frame and the fits grid), each with its cells;
- `strip(cell)`: the two lines for the highlighted thing;
- `actions(cell)`: the options box's first entries (Take / Buy for 2 / Wear / Drink ...), each a function that changes the state;
  Look closer and Cancel are added by the part, always;
- optional `button` under a grid (Loot: TAKE ALL).

**Cards, in order (each one file, Qwen):**
1. `pages/itemscreen.js`: the part, with its own tests on a made-up spec.
2. `pages/itemcard.js`: a look-only mode (no action line, A and B both close).
3. `pages/loot.js`: the loot screen as a spec; searching a painted container opens it.
4. `pages/gear.js`: the Gear screen as a spec (replaces the V2GS card written earlier; core/bag.js fits/wear-into-place stays).
5. `pages/shop.js`: the seller as a spec, Buy / Sell tabs.
6. `pages/items.js`: the Items screen as a spec.

## Simpler still (the author, 29 Nov): "exactly the same screen 3 times with different titles: My bag, on sale, barrel etc. for the
## buy and sell we can have different entries in the conversation to buy or sell. The bag should not show anything equipped"

This replaces the tabs and the several-areas idea above. One screen, one grid, the same everywhere; only the title, the things in
the grid and the first option change:

| Opened by | Title | In the grid | First option |
|---|---|---|---|
| the menu, Items | My bag | what he carries and is **not** wearing | Drink / Read / Wear / Use |
| a seller's reply "I'd like to buy" | the seller's (e.g. "Fenn's store") | what is on sale | Buy for N |
| a seller's reply "I'd like to sell" | My bag | what he carries and is not wearing | Sell for N |
| searching a barrel, crate, sack | the container's name | what is inside | Take (and TAKE ALL under the grid) |

Worn things live only on the Gear screen, which keeps its own paper-doll page (its fits grid uses the same small parts).
Cards: 1 the screen (pages/itemscreen.js), 2 the card's look-only mode, 3 the four openers (bag, buy, sell, container), 4 Gear.
