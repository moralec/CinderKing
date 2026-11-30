# Step 385: js/ui.js: the message box, its arrow and the strip read SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the message box (one page of text) and the dark strip under the map read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/ui.js`, `js/battlebox.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/ui.js` (7 lines):

1. this line

```
    this.box.fillStyle(0xf8f8e8).fillRoundedRect(4, 96, 248, 44, 4);
```

   becomes

```
    this.box.fillStyle(0xf8f8e8).fillRoundedRect(4, SCREEN.MAP - 48, SCREEN.W - 8, 44, 4);
```

2. this line

```
    this.box.lineStyle(2, 0x203020).strokeRoundedRect(4, 96, 248, 44, 4);
```

   becomes

```
    this.box.lineStyle(2, 0x203020).strokeRoundedRect(4, SCREEN.MAP - 48, SCREEN.W - 8, 44, 4);
```

3. this line

```
    this.msg = this.add.text(12, 102, '', { ...FONT, color: '#203020', wordWrap: { width: 232 }, lineSpacing: 4 })
```

   becomes

```
    this.msg = this.add.text(12, SCREEN.MAP - 42, '', { ...FONT, color: '#203020', wordWrap: { width: SCREEN.W - 24 }, lineSpacing: 4 })
```

4. this line

```
    this.tri.fillTriangle(240, 130, 234, 122, 246, 122);
```

   becomes

```
    this.tri.fillTriangle(SCREEN.W - 16, SCREEN.MAP - 14, SCREEN.W - 22, SCREEN.MAP - 22, SCREEN.W - 10, SCREEN.MAP - 22);
```

5. this line

```
    this.add.rectangle(128, 168, 256, 48, 0x203020);
```

   becomes

```
    this.add.rectangle(SCREEN.W / 2, SCREEN.MAP + 24, SCREEN.W, SCREEN.H - SCREEN.MAP, 0x203020);
```

6. this line

```
    const dpadX = 28, dpadY = 168;
```

   becomes

```
    const dpadX = 28, dpadY = SCREEN.MAP + 24;
```

7. this line

```
    this.counter = this.add.text(128, 168, '', { ...FONT, color: '#f8f8e8' }).setOrigin(0.5);
```

   becomes

```
    this.counter = this.add.text(SCREEN.W / 2, SCREEN.MAP + 24, '', { ...FONT, color: '#f8f8e8' }).setOrigin(0.5);
```

In `js/battlebox.js` (2 lines):

1. this line

```
    ui.msg.y = 102 + dy;
```

   becomes

```
    ui.msg.y = SCREEN.PANEL - 42 + dy;
```

2. this line

```
    ui.msg.y = 102;
```

   becomes

```
    ui.msg.y = SCREEN.PANEL - 42;
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-385.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/ui.js` && `timeout 20 node --check js/battlebox.js`.
