# Step 392: js/itemslist.js, js/itemcard.js: the Items page and an item's card read SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the Items list and the card of one item read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/itemslist.js`, `js/itemcard.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/itemslist.js` (1 line):

1. this line

```
  panel(g, 4, 4, 248, 104);
```

   becomes

```
  panel(g, 4, 4, SCREEN.W - 8, 104);
```

In `js/itemcard.js` (7 lines):

1. this line

```
  g.fillStyle(IC.ground).fillRect(0, 0, 256, 192);
```

   becomes

```
  g.fillStyle(IC.ground).fillRect(0, 0, SCREEN.W, SCREEN.H);
```

2. this line

```
  panel(g, 4, 4, 248, 38);
```

   becomes

```
  panel(g, 4, 4, SCREEN.W - 8, 38);
```

3. this line

```
  panel(g, 4, 46, 248, 40);
```

   becomes

```
  panel(g, 4, 46, SCREEN.W - 8, 40);
```

4. this line

```
  panel(g, 4, 90, 248, 50);
```

   becomes

```
  panel(g, 4, 90, SCREEN.W - 8, 50);
```

5. this line

```
  panel(g, 4, 144, 248, 44);
```

   becomes

```
  panel(g, 4, SCREEN.PANEL, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL - 4);
```

6. this line

```
    marks.push(txt(ui, 236, 106 + 10 * k, '').setOrigin(0, 0));
```

   becomes

```
    marks.push(txt(ui, SCREEN.W - 20, 106 + 10 * k, '').setOrigin(0, 0));
```

7. this line

```
    foot.push(txt(ui, 12, 150 + 12 * k, ''));
```

   becomes

```
    foot.push(txt(ui, 12, SCREEN.PANEL + 6 + 12 * k, ''));
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-392.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/itemslist.js` && `timeout 20 node --check js/itemcard.js`.
