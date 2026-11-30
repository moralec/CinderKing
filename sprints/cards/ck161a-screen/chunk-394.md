# Step 394: the shop pages read SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of a shop: its list, the item, the prices read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/shoplist.js`, `js/shopview.js`, `js/shopprices.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/shoplist.js` (2 lines):

1. this line

```
    panel(g, 4, 4, 248, 104);
```

   becomes

```
    panel(g, 4, 4, SCREEN.W - 8, 104);
```

2. this line

```
    s.icon = ui.add.sprite(236, 80, 'dun', 0);
```

   becomes

```
    s.icon = ui.add.sprite(SCREEN.W - 20, 80, 'dun', 0);
```

In `js/shopview.js` (2 lines):

1. this line

```
    panel(g, 4, 4, 248, 88);
```

   becomes

```
    panel(g, 4, 4, SCREEN.W - 8, 88);
```

2. this line

```
    s.icon = ui.add.sprite(236, 80, 'dun', 0);
```

   becomes

```
    s.icon = ui.add.sprite(SCREEN.W - 20, 80, 'dun', 0);
```

In `js/shopprices.js` (1 line):

1. this line

```
  for (let k = 0; k < 6; k++) rows.push(txt(ui, 244, 21 + 10 * k, '').setOrigin(1, 0));
```

   becomes

```
  for (let k = 0; k < 6; k++) rows.push(txt(ui, SCREEN.W - 12, 21 + 10 * k, '').setOrigin(1, 0));
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-394.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/shoplist.js` && `timeout 20 node --check js/shopview.js` && `timeout 20 node --check js/shopprices.js`.
