# Step 395: js/mapscreen.js, js/mapblurb.js: the Map page reads SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the Map page and the line about a place read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/mapscreen.js`, `js/mapblurb.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/mapscreen.js` (1 line):

1. this line

```
  bg.fillStyle(0x101810).fillRect(0, 0, 256, 192);
```

   becomes

```
  bg.fillStyle(0x101810).fillRect(0, 0, SCREEN.W, SCREEN.H);
```

In `js/mapblurb.js` (2 lines):

1. this line

```
  MapScreen.blurb = txt(ui, 10, 153, '').setWordWrapWidth(236);
```

   becomes

```
  MapScreen.blurb = txt(ui, 10, SCREEN.PANEL + 9, '').setWordWrapWidth(SCREEN.W - 20);
```

2. this line

```
  panel(MapScreen.blurbG, 4, y, 248, 42);
```

   becomes

```
  panel(MapScreen.blurbG, 4, y, SCREEN.W - 8, 42);
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-395.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/mapscreen.js` && `timeout 20 node --check js/mapblurb.js`.
