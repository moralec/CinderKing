# Step 393: the Journal, Save and Credits pages read SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the Journal, the Save page and the Credits read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/journalpage.js`, `js/savepage.js`, `js/credits.js`, `js/saveversion.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/journalpage.js` (4 lines):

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
  g.lineStyle(1, 0x203020).lineBetween(12, 52, 244, 52);
```

   becomes

```
  g.lineStyle(1, 0x203020).lineBetween(12, 52, SCREEN.W - 12, 52);
```

4. this line

```
  const top = txt(ui, 12, 10, 'JOURNAL', IC.soft), back = txt(ui, 244, 10, 'B: back', IC.soft).setOrigin(1, 0);
```

   becomes

```
  const top = txt(ui, 12, 10, 'JOURNAL', IC.soft), back = txt(ui, SCREEN.W - 12, 10, 'B: back', IC.soft).setOrigin(1, 0);
```

In `js/savepage.js` (4 lines):

1. this line

```
    panel(g, 4, 146, 248, 42);
```

   becomes

```
    panel(g, 4, SCREEN.PANEL + 2, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL - 6);
```

2. this line

```
  panel(g, 4, 146, 248, 42);
```

   becomes

```
  panel(g, 4, SCREEN.PANEL + 2, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL - 6);
```

3. this line

```
  SavePage.bottom1 = txt(ui, 12, 154, '', '#788078');
```

   becomes

```
  SavePage.bottom1 = txt(ui, 12, SCREEN.PANEL + 10, '', '#788078');
```

4. this line

```
  SavePage.bottom2 = txt(ui, 12, 170, '', '#788078').setVisible(false);
```

   becomes

```
  SavePage.bottom2 = txt(ui, 12, SCREEN.PANEL + 26, '', '#788078').setVisible(false);
```

In `js/credits.js` (1 line):

1. this line

```
  panel(g, 4, 4, 248, 136);
```

   becomes

```
  panel(g, 4, 4, SCREEN.W - 8, SCREEN.PANEL - 8);
```

In `js/saveversion.js` (1 line):

1. this line

```
      SaveVersion.note = txt(Title.box.scene, 208, 156,
```

   becomes

```
      SaveVersion.note = txt(Title.box.scene, SCREEN.W - 48, SCREEN.PANEL + 12,
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-393.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/journalpage.js` && `timeout 20 node --check js/savepage.js` && `timeout 20 node --check js/credits.js` && `timeout 20 node --check js/saveversion.js`.
