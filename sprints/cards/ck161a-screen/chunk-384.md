# Step 384: js/screen.js: the screen size in one place; the canvas and the map camera read it

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the canvas and the map view read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/screen.js`, `index.html`, `js/main.js`, `js/scenes.js` only.

**Do.**

1. Create `js/screen.js` with exactly these two lines:

```
const SCREEN = { W: 256, H: 192, MAP: 144, PANEL: 144 };
// js/screen.js - card CK-161: the screen in one place. W x H the canvas; MAP the height of the map view (a status strip below it, when MAP < H); PANEL where the lower box of a full page or a battle starts
```

2. In `index.html`, add `<script src="js/screen.js"></script>` as the **first** script tag (on its own line, just before the tag that is first now): every other script reads `SCREEN`.

3. Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation):

In `js/main.js` (2 lines):

1. this line

```
  return { x: r.left + b.x * r.width / 256, y: r.top + b.y * r.height / 192 };
```

   becomes

```
  return { x: r.left + b.x * r.width / SCREEN.W, y: r.top + b.y * r.height / SCREEN.H };
```

2. this line

```
    type: Phaser.AUTO, parent: 'game', width: 256, height: 192, pixelArt: true,
```

   becomes

```
    type: Phaser.AUTO, parent: 'game', width: SCREEN.W, height: SCREEN.H, pixelArt: true,
```

In `js/scenes.js` (1 line):

1. this line

```
    cam.setViewport(0, 0, 256, 144);
```

   becomes

```
    cam.setViewport(0, 0, SCREEN.W, SCREEN.MAP);
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-384.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/screen.js` && `timeout 20 node --check js/main.js` && `timeout 20 node --check js/scenes.js`.
