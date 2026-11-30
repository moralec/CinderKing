# Step 387: js/statusbar.js: the status strip reads SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the status strip: place, HP, level, gold read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/statusbar.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/statusbar.js` (6 lines):

1. this line

```
Hud.box = [136, 166, 112, 8];
```

   becomes

```
Hud.box = [SCREEN.W - 120, SCREEN.MAP + 22, 112, 8];
```

2. this line

```
  Hud.zone = txt(ui, 8, 152, '', '#f8f8e8');
```

   becomes

```
  Hud.zone = txt(ui, 8, SCREEN.MAP + 8, '', '#f8f8e8');
```

3. this line

```
  ui.hpLine.setOrigin(0, 0).setPosition(8, 166);
```

   becomes

```
  ui.hpLine.setOrigin(0, 0).setPosition(8, SCREEN.MAP + 22);
```

4. this line

```
  ui.counter.setOrigin(0, 0).setPosition(8, 180);
```

   becomes

```
  ui.counter.setOrigin(0, 0).setPosition(8, SCREEN.H - 12);
```

5. this line

```
  Hud.hint = txt(ui, 248, 180, 'START: menu', '#a8c0a0').setOrigin(1, 0);
```

   becomes

```
  Hud.hint = txt(ui, SCREEN.W - 8, SCREEN.H - 12, 'START: menu', '#a8c0a0').setOrigin(1, 0);
```

6. this line

```
        .fillStyle(0x587058).fillRect(0, 144, 256, 1)
```

   becomes

```
        .fillStyle(0x587058).fillRect(0, SCREEN.MAP, SCREEN.W, 1)
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-387.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/statusbar.js`.
