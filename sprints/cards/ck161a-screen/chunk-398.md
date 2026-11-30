# Step 398: js/title.js, js/cover.js: the title and the chapter covers read SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the title screen and a chapter cover read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/title.js`, `js/cover.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/title.js` (4 lines):

1. this line

```
  g.fillStyle(0x101018).fillRect(0, 0, 256, 192);
```

   becomes

```
  g.fillStyle(0x101018).fillRect(0, 0, SCREEN.W, SCREEN.H);
```

2. this line

```
  cover.setCrop(0, 0, 160, 192);
```

   becomes

```
  cover.setCrop(0, 0, 160, SCREEN.H);
```

3. this line

```
  const tale = txt(ui, 208, 40, 'A tale\nof\n' + DB.world.meta.land, '#c8c8b8');
```

   becomes

```
  const tale = txt(ui, (160 + SCREEN.W) / 2, 40, 'A tale\nof\n' + DB.world.meta.land, '#c8c8b8');
```

4. this line

```
  const press = txt(ui, 208, 104, 'Press START', '#f8f8e8');
```

   becomes

```
  const press = txt(ui, (160 + SCREEN.W) / 2, 104, 'Press START', '#f8f8e8');
```

In `js/cover.js` (9 lines):

1. this line

```
  Cover.line.y = 184 - Cover.line.height;
```

   becomes

```
  Cover.line.y = SCREEN.H - 8 - Cover.line.height;
```

2. this line

```
  Cover.band.fillRect(4, Cover.line.y - 6, 248, 188 - Cover.line.y + 6);
```

   becomes

```
  Cover.band.fillRect(4, Cover.line.y - 6, SCREEN.W - 8, SCREEN.H - 4 - Cover.line.y + 6);
```

3. this line

```
  Cover.img = ui.add.image(0, 0, 'cover-prologue');
```

   becomes

```
  Cover.img = ui.add.image((SCREEN.W - 256) / 2, (SCREEN.H - 192) / 2, 'cover-prologue');
```

4. this line

```
    const shade = ui.add.rectangle(4, 4 + i * 3, 248, 3, 0x0c1420, 0.75 * (1 - i / 12));
```

   becomes

```
    const shade = ui.add.rectangle((SCREEN.W - 256) / 2 + 4, (SCREEN.H - 192) / 2 + 4 + i * 3, 248, 3, 0x0c1420, 0.75 * (1 - i / 12));
```

5. this line

```
  Cover.label = ui.add.text(14, 9, '', { ...FONT, fontSize: '8px', color: '#e0b060' });
```

   becomes

```
  Cover.label = ui.add.text((SCREEN.W - 256) / 2 + 14, (SCREEN.H - 192) / 2 + 9, '', { ...FONT, fontSize: '8px', color: '#e0b060' });
```

6. this line

```
  Cover.title = ui.add.text(14, 21, '', { ...FONT, fontSize: '12px', color: '#f8f0e0' });
```

   becomes

```
  Cover.title = ui.add.text((SCREEN.W - 256) / 2 + 14, (SCREEN.H - 192) / 2 + 21, '', { ...FONT, fontSize: '12px', color: '#f8f0e0' });
```

7. this line

```
  Cover.line = ui.add.text(14, 164, '', { ...FONT, fontSize: '8px', color: '#d8d0c0', wordWrap: { width: 214 }, lineSpacing: 3 });
```

   becomes

```
  Cover.line = ui.add.text(14, 164, '', { ...FONT, fontSize: '8px', color: '#d8d0c0', wordWrap: { width: SCREEN.W - 42 }, lineSpacing: 3 });
```

8. this line

```
  redCircle.fillCircle(240, 179, 5);
```

   becomes

```
  redCircle.fillCircle(SCREEN.W - 16, SCREEN.H - 13, 5);
```

9. this line

```
  Cover._aLetter = ui.add.text(237, 175, 'A', { ...FONT, fontSize: '8px', color: '#f8f0e0' });
```

   becomes

```
  Cover._aLetter = ui.add.text(SCREEN.W - 19, SCREEN.H - 17, 'A', { ...FONT, fontSize: '8px', color: '#f8f0e0' });
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-398.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/title.js` && `timeout 20 node --check js/cover.js`.
