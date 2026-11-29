# Card V2OP: the item screen's four openers (three steps: pages/bag.js, pages/trade.js, pages/loot.js)

The author, 29 Nov: "I suggest exactly the same screen 3 times with different titles: My bag, on sale, barrel etc. for the buy and
sell we can have different entries in the conversation to buy or sell. The bag should not show anything equipped" and "Let's draw all
inline" (board/designs/inline-all, board/designs/item-grid "Simpler still"). Cards V2IS and V2IN landed the one screen
(pages/itemscreen.js); this card gives it its four uses, each a small spec in its own page:

| step | file | opener | title | things | A |
|---|---|---|---|---|---|
| 885 | pages/bag.js | `openBag(engine)` | MY BAG | carried, not worn; keepsakes last | drink / read / wear, as the item card's act; none for a keepsake |
| 886 | pages/trade.js | `openBuy(engine, {shop})` | the shop's name (FENN'S STORE) | the wares, "name … N gp", what it would change | buy, asks "Buy the X for N gp?"; short of gold: "Not enough gold." |
| 886 | pages/trade.js | `openSell(engine, {shop})` | MY BAG | carried, not worn, a shop pays for | sell, asks "Sell the X to Mabel for N gp?" |
| 887 | pages/loot.js | `openLoot(engine, {id, title, items})` | the container's name | what is left in it | take; TAKE ALL; closes when empty |

pages/items.js and pages/shop.js stay (old tests use them). Prices and the bag change only through core/shop-rules.js and core/bag.js.
The loot screen keeps what is taken in `state.used` (already saved and checked), so saves work as today.

**Data (install BEFORE queuing, from game-v2/):** `python3 ../sprints/cards/v2-item-openers/data-proposal/install.py` adds texts.bag,
texts.trade, texts.loot, texts.menu.bag and texts.menu_help.bag (only adds keys; 2-space indent; data-check stays clean).

**After landing (main session):** apply `data-proposal/main.js.diff` (imports; `engine.pages` gains openBag, openBuy, openSell,
openLoot; `open: shop` with `with.mode` "buy"/"sell" opens the new pages, without a mode the old shop; `open: loot`), then
`python3 …/install.py --after` (layouts.menu.entries: "items" becomes "bag", so the menu's Items entry opens My bag; its
word stays "Items": texts.menu.bag copies texts.menu.items). `data-proposal/STORY.md`: Mabel's two
replies and the container emit, for the compiler.

**Breaks by design after main.js.diff + --after:** r31-pages-real (the menu's entries list `["sheet","gear","items",…]`, and its key
walk through the old Items list; the steps after it run out of step), r45-item-card-real (its Items section: the old list and card
from the menu; the shop section after it then fails on the changed bag). Neither touches the new pages; both test the old Items flow
from the menu, which this card replaces. The suite (tests/run.mjs --v2): 55 pass before; after, 47 pass and 8 fail, all ui.items.*
(list, drink, equip, unequip, worn, sections, hint, compare). They describe the old Items page, with worn and bag in two groups and A
taking worn gear off. The author's "The bag should not show anything equipped" retires unequip, worn and sections (worn gear is on the
Gear page). list, drink, equip, hint and compare need rewriting for the grid in v2-status.json. That is the main session's call.

Screens from the wired reference: shot-1-bag.png, shot-2-buy.png, shot-2-buy-ask.png, shot-3-sell.png, shot-3-sell-ask.png,
shot-4-loot.png, shot-4-loot-all.png.
