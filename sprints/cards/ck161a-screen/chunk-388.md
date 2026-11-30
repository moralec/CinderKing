# Step 388: js/talkbox.js: the conversation box reads SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the conversation box with the face and the replies read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/talkbox.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/talkbox.js` (7 lines):

1. this line

```
  FACE: 48, LH: 11, GAP: 14, IND: 8, CW: 8, BOTTOM: 140,   // face square, row height, reply spacing, indent of a wrapped row, letter width, box bottom
```

   becomes

```
  FACE: 48, LH: 11, GAP: 14, IND: 8, CW: 8, BOTTOM: SCREEN.MAP - 4,   // face square, row height, reply spacing, indent of a wrapped row, letter width, box bottom
```

2. this line

```
    const FX = 9, F = Talk.FACE, TX = key ? FX + F + 7 : 12, TW = 244 - TX
```

   becomes

```
    const FX = 9, F = Talk.FACE, TX = key ? FX + F + 7 : 12, TW = SCREEN.W - 12 - TX
```

3. this line

```
    g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, 248, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4)
```

   becomes

```
    g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, SCREEN.W - 8, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, SCREEN.W - 8, h, 4)
```

4. this line

```
      g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, 244, y0 + 6 + head + 3)
```

   becomes

```
      g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, SCREEN.W - 12, y0 + 6 + head + 3)
```

5. this line

```
    const said = Talk.rows(w.said, 244 - TX, 232, beside - (w.name ? 1 : 0))
```

   becomes

```
    const said = Talk.rows(w.said, SCREEN.W - 12 - TX, SCREEN.W - 24, beside - (w.name ? 1 : 0))
```

6. this line

```
    g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, 248, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4)
```

   becomes

```
    g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, SCREEN.W - 8, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, SCREEN.W - 8, h, 4)
```

7. this line

```
      g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, 244, y0 + 6 + head + 3)
```

   becomes

```
      g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, SCREEN.W - 12, y0 + 6 + head + 3)
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-388.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/talkbox.js`.
