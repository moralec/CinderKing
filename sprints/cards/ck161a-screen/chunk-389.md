# Step 389: the Start menu and its side panels read SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the Start menu, its list on the right and the line under it read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/menu.js`, `js/menupage.js`, `js/menulook.js`, `js/pages.js`, `js/pack.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/menu.js` (2 lines):

1. this line

```
    panel(g, 4, 4, 164, 136); panel(g, 172, 4, 80, 80);
```

   becomes

```
    panel(g, 4, 4, SCREEN.W - 92, SCREEN.PANEL - 8); panel(g, SCREEN.W - 84, 4, 80, 80);
```

2. this line

```
    Menu.body = txt(ui, 12, 12, ''); Menu.opts = txt(ui, 180, 12, '').setLineSpacing(6);
```

   becomes

```
    Menu.body = txt(ui, 12, 12, ''); Menu.opts = txt(ui, SCREEN.W - 76, 12, '').setLineSpacing(6);
```

In `js/menupage.js` (1 line):

1. this line

```
  panel(g, 4, 4, 248, 136);
```

   becomes

```
  panel(g, 4, 4, SCREEN.W - 8, SCREEN.PANEL - 8);
```

In `js/menulook.js` (3 lines):

1. this line

```
  panel(g, 172, 4, 80, 112);
```

   becomes

```
  panel(g, SCREEN.W - 84, 4, 80, 112);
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
  MenuLook.text = txt(ui, 12, 154, '').setWordWrapWidth(232);
```

   becomes

```
  MenuLook.text = txt(ui, 12, SCREEN.PANEL + 10, '').setWordWrapWidth(SCREEN.W - 24);
```

In `js/pages.js` (1 line):

1. this line

```
  panel(Menu.box.list[0], 172, 4, 80, 126);
```

   becomes

```
  panel(Menu.box.list[0], SCREEN.W - 84, 4, 80, 126);
```

In `js/pack.js` (1 line):

1. this line

```
UI_BUILD.push(ui => { panel(Menu.box.list[0], 172, 4, 80, 98); const hp = txt(ui, 128, 154, '', '#f8f8e8').setOrigin(0.5); ui.hpLine = hp;
```

   becomes

```
UI_BUILD.push(ui => { panel(Menu.box.list[0], SCREEN.W - 84, 4, 80, 98); const hp = txt(ui, SCREEN.W / 2, SCREEN.MAP + 10, '', '#f8f8e8').setOrigin(0.5); ui.hpLine = hp;
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-389.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/menu.js` && `timeout 20 node --check js/menupage.js` && `timeout 20 node --check js/menulook.js` && `timeout 20 node --check js/pages.js` && `timeout 20 node --check js/pack.js`.
