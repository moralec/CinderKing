# Step 390: js/partysheet.js: the character sheet reads SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the character sheet (Party) read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/partysheet.js`, `js/partypics.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/partysheet.js` (4 lines):

1. this line

```
  g.fillStyle(0x203020).fillRect(0, 0, 256, 192);
```

   becomes

```
  g.fillStyle(0x203020).fillRect(0, 0, SCREEN.W, SCREEN.H);
```

2. this line

```
  panel(g, 4, 4, 248, 184);
```

   becomes

```
  panel(g, 4, 4, SCREEN.W - 8, SCREEN.H - 8);
```

3. this line

```
  g.lineStyle(1, 0x203020).lineBetween(12, 66, 244, 66).lineBetween(12, 148, 244, 148);
```

   becomes

```
  g.lineStyle(1, 0x203020).lineBetween(12, 66, SCREEN.W - 12, 66).lineBetween(12, 148, SCREEN.W - 12, 148);
```

4. this line

```
  t.foot = txt(ui, 12, 153, '', IC.soft).setLineSpacing(3).setWordWrapWidth(232);
```

   becomes

```
  t.foot = txt(ui, 12, 153, '', IC.soft).setLineSpacing(3).setWordWrapWidth(SCREEN.W - 24);
```

In `js/partypics.js` (3 lines):

1. this line

```
    s.setTexture(p.key, p.frame).setScale(one ? 1.5 : 1.15).setPosition(one ? 26 : 22, one ? 168 : 160 + j * 19).setVisible(true);
```

   becomes

```
    s.setTexture(p.key, p.frame).setScale(one ? 1.5 : 1.15).setPosition(one ? 26 : 22, one ? SCREEN.PANEL + 24 : SCREEN.PANEL + 16 + j * 19).setVisible(true);
```

2. this line

```
  t.foot.setPosition(x, 153).setWordWrapWidth(244 - x);
```

   becomes

```
  t.foot.setPosition(x, SCREEN.PANEL + 9).setWordWrapWidth(SCREEN.W - 12 - x);
```

3. this line

```
  t.pics = [ui.add.sprite(22, 160, 'dun', 0).setVisible(false), ui.add.sprite(22, 179, 'dun', 0).setVisible(false)];
```

   becomes

```
  t.pics = [ui.add.sprite(22, SCREEN.PANEL + 16, 'dun', 0).setVisible(false), ui.add.sprite(22, SCREEN.PANEL + 35, 'dun', 0).setVisible(false)];
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-390.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/partysheet.js` && `timeout 20 node --check js/partypics.js`.
