# Card run CK141: the bag works, and the Gear page shows the new Rowan

The author, 26 Nov: "a small fix in the inventory (not working) and the items (showing the old rowan icon)". Found in the build of CK133:
a new game starts with an empty bag, and A on Items then blanks the whole menu (the menu stays open but invisible); with things in the bag
the Items list is drawn straight over the map with no panel (dark ink on the map, hard to read); the Gear page shows the old bare-chested
dungeon figure (`'dun'` frame 88) instead of Rowan. **One card**, **light**, three small code steps from the build of the run before.

| step | what the player gets | kind of step |
|---|---|---|
| 357 | A on Items with nothing in the bag says "The bag is empty." and the menu stays on screen | one line of **code** (`js/packpage.js`) |
| 358 | the Items list sits on its cream panel, readable | one line of **code** (`js/itemslist.js`) |
| 359 | the Gear page shows Rowan in what he wears (his outfit sheet, standing facing down) | three lines of **code** (`js/gearpage.js`) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck141-bag-fixes/tests/chunk-NNN.mjs` in the game folder (3 to 5 min). The test plays a
new game with the keys (START, the arrows, A, B) and reads the screen. A FAIL line says what a player could not see or do. Syntax first:
`timeout 20 node --check js/<file>.js`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold. **Touch only the file your step names**, and change only the lines it gives.
