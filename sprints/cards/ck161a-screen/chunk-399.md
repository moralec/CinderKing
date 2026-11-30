# Step 399: the opening, the ending and the dark veils read SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the opening (the chronicle), the ending and the dark veils read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/prologue.js`, `js/ending.js`, `js/defeatveil.js`, `js/openfix.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/prologue.js` (4 lines):

1. this line

```
  const veil = ui.add.rectangle(0, 0, 256, 192, 0x0c1420, 0.9).setOrigin(0);
```

   becomes

```
  const veil = ui.add.rectangle(0, 0, SCREEN.W, SCREEN.H, 0x0c1420, 0.9).setOrigin(0);
```

2. this line

```
  prompt.fillCircle(150, 180, 6);
```

   becomes

```
  prompt.fillCircle(SCREEN.W / 2 + 22, SCREEN.H - 12, 6);
```

3. this line

```
  const promptA = ui.add.text(147, 177, 'A', { ...FONT, fontSize: '8px', color: '#0c1420' });
```

   becomes

```
  const promptA = ui.add.text(SCREEN.W / 2 + 19, SCREEN.H - 15, 'A', { ...FONT, fontSize: '8px', color: '#0c1420' });
```

4. this line

```
  const promptText = ui.add.text(160, 177, 'Continue...', { ...FONT, fontSize: '8px', color: '#a8b0b8' });
```

   becomes

```
  const promptText = ui.add.text(SCREEN.W / 2 + 32, SCREEN.H - 15, 'Continue...', { ...FONT, fontSize: '8px', color: '#a8b0b8' });
```

In `js/ending.js` (5 lines):

1. this line

```
    bg.fillRect(0, 0, 256, 192);
```

   becomes

```
    bg.fillRect(0, 0, SCREEN.W, SCREEN.H);
```

2. this line

```
    const title = ui.add.text(128, 48, 'THE CINDER KING\nIS SLAIN', {
```

   becomes

```
    const title = ui.add.text(SCREEN.W / 2, 48, 'THE CINDER KING\nIS SLAIN', {
```

3. this line

```
    const end = ui.add.text(128, 88, 'THE END', {
```

   becomes

```
    const end = ui.add.text(SCREEN.W / 2, 88, 'THE END', {
```

4. this line

```
    const hint = ui.add.text(128, 128, 'START: credits', {
```

   becomes

```
    const hint = ui.add.text(SCREEN.W / 2, SCREEN.W / 2, 'START: credits', {
```

5. this line

```
    ui.msg.setWordWrapWidth(240);
```

   becomes

```
    ui.msg.setWordWrapWidth(SCREEN.W - 16);
```

In `js/defeatveil.js` (1 line):

1. this line

```
  veil = ui.add.rectangle(0, 0, 256, 192, 0x101018).setOrigin(0).setDepth(9).setVisible(false)
```

   becomes

```
  veil = ui.add.rectangle(0, 0, SCREEN.W, SCREEN.H, 0x101018).setOrigin(0).setDepth(9).setVisible(false)
```

In `js/openfix.js` (1 line):

1. this line

```
  Cover.black = ui.add.rectangle(0, 0, 256, 192, 0x000000).setOrigin(0).setDepth(6.95).setVisible(false);
```

   becomes

```
  Cover.black = ui.add.rectangle(0, 0, SCREEN.W, SCREEN.H, 0x000000).setOrigin(0).setDepth(6.95).setVisible(false);
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-399.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/prologue.js` && `timeout 20 node --check js/ending.js` && `timeout 20 node --check js/defeatveil.js` && `timeout 20 node --check js/openfix.js`.
