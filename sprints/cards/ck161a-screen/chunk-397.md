# Step 397: js/battlebg.js: the land behind a fight reads SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the land behind a fight (sky, hills, ground, shadows) read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/battlebg.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/battlebg.js` (7 lines):

1. this line

```
  g.fillStyle(hex(b.sky[0])).fillRect(0, 0, 256, 32)
```

   becomes

```
  g.fillStyle(hex(b.sky[0])).fillRect(0, 0, SCREEN.W, 32)
```

2. this line

```
  g.fillStyle(hex(b.sky[1])).fillRect(0, 32, 256, top - 32)
```

   becomes

```
  g.fillStyle(hex(b.sky[1])).fillRect(0, 32, SCREEN.W, top - 32)
```

3. this line

```
    pts.push({ x: Math.round(k * 256 / 15), y: top - b.ridge[k] })
```

   becomes

```
    pts.push({ x: Math.round(k * SCREEN.W / 15), y: top - b.ridge[k] })
```

4. this line

```
  pts.push({ x: 256, y: top })
```

   becomes

```
  pts.push({ x: SCREEN.W, y: top })
```

5. this line

```
  g.fillStyle(hex(b.ground[1])).fillRect(0, top, 256, 32)
```

   becomes

```
  g.fillStyle(hex(b.ground[1])).fillRect(0, top, SCREEN.W, 32)
```

6. this line

```
  g.fillStyle(hex(b.ground[0])).fillRect(0, top + 32, 256, 144 - top - 32)
```

   becomes

```
  g.fillStyle(hex(b.ground[0])).fillRect(0, top + 32, SCREEN.W, SCREEN.PANEL - top - 32)
```

7. this line

```
  g.fillStyle(0x000000, 0.25).fillEllipse(212, 80, 56, 8).fillEllipse(28, 120, 36, 8)
```

   becomes

```
  g.fillStyle(0x000000, 0.25).fillEllipse(SCREEN.W - 44, 80 + (SCREEN.H - 192) / 2, 56, 8).fillEllipse(SCREEN.W / 8 - 4, SCREEN.PANEL - 24, 36, 8)
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-397.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/battlebg.js`.
