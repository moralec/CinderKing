# Step 396: js/battleview.js, js/battlefx.js: the battle screen's boxes, pictures and texts read SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the battle screen: the foe, Rowan, the commands and the log read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/battleview.js`, `js/battlefx.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/battleview.js` (16 lines):

1. this line

```
      me: [64, 96, 108, 28],
```

   becomes

```
      me: [SCREEN.W / 4, SCREEN.PANEL - 48, 108, 28],
```

2. this line

```
      menu: [176, 88, 76, 50],
```

   becomes

```
      menu: [SCREEN.W - 80, SCREEN.PANEL - 56, 76, 50],
```

3. this line

```
      log: [4, 142, 248, 48]
```

   becomes

```
      log: [4, SCREEN.PANEL - 2, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL]
```

4. this line

```
    V.back.fillStyle(0xb8d890).fillRect(0, 0, 256, 192);
```

   becomes

```
    V.back.fillStyle(0xb8d890).fillRect(0, 0, SCREEN.W, SCREEN.H);
```

5. this line

```
    V.back.fillEllipse(212, 80, 56, 8);
```

   becomes

```
    V.back.fillEllipse(SCREEN.W - 44, 80 + (SCREEN.H - 192) / 2, 56, 8);
```

6. this line

```
    V.back.fillEllipse(28, 120, 36, 8);
```

   becomes

```
    V.back.fillEllipse(SCREEN.W / 8 - 4, SCREEN.PANEL - 24, 36, 8);
```

7. this line

```
    V.bars.fillStyle(0x203020).fillRect(10, 21, 84, 4).fillRect(70, 113, 36, 4);
```

   becomes

```
    V.bars.fillStyle(0x203020).fillRect(10, 21, 84, 4).fillRect(SCREEN.W / 4 + 6, SCREEN.PANEL - 31, 36, 4);
```

8. this line

```
    V.foe = ui.add.sprite(212, 80, 'dun', 108).setScale(3).setOrigin(0.5, 1);
```

   becomes

```
    V.foe = ui.add.sprite(SCREEN.W - 44, 80 + (SCREEN.H - 192) / 2, 'dun', 108).setScale(3).setOrigin(0.5, 1);
```

9. this line

```
    V.me = ui.add.sprite(28, 120, 'dun', 88).setScale(2).setOrigin(0.5, 1);
```

   becomes

```
    V.me = ui.add.sprite(SCREEN.W / 8 - 4, SCREEN.PANEL - 24, 'dun', 88).setScale(2).setOrigin(0.5, 1);
```

10. this line

```
    V.meTxt = txt(ui, 70, 101, '');
```

   becomes

```
    V.meTxt = txt(ui, SCREEN.W / 4 + 6, SCREEN.PANEL - 43, '');
```

11. this line

```
    V.meHp = txt(ui, 166, 111, '').setOrigin(1, 0);
```

   becomes

```
    V.meHp = txt(ui, SCREEN.W / 4 + 102, SCREEN.PANEL - 33, '').setOrigin(1, 0);
```

12. this line

```
    V.cmd = ui.add.text(182, 94, '', { ...FONT, color: '#203020', lineSpacing: 6 }).setOrigin(0, 0);
```

   becomes

```
    V.cmd = ui.add.text(SCREEN.W - 74, SCREEN.PANEL - 50, '', { ...FONT, color: '#203020', lineSpacing: 6 }).setOrigin(0, 0);
```

13. this line

```
    V.log = ui.add.text(12, 148, '', { ...FONT, color: '#203020', lineSpacing: 2 });
```

   becomes

```
    V.log = ui.add.text(12, SCREEN.PANEL + 4, '', { ...FONT, color: '#203020', lineSpacing: 2 });
```

14. this line

```
    return Fit.rows(G.battle.log.slice(-6).join('\n'), 29).slice(-4);
```

   becomes

```
    return Fit.rows(G.battle.log.slice(-6).join('\n'), Math.floor((SCREEN.W - 24) / 8)).slice(-4);
```

15. this line

```
    V.bars.clear().fillStyle(0x203020).fillRect(10, 21, 84, 4).fillRect(70, 113, 36, 4)
```

   becomes

```
    V.bars.clear().fillStyle(0x203020).fillRect(10, 21, 84, 4).fillRect(SCREEN.W / 4 + 6, SCREEN.PANEL - 31, 36, 4)
```

16. this line

```
      .fillStyle(0x58a048).fillRect(10, 21, 84 * ehp, 4).fillRect(70, 113, 36 * hhp, 4);
```

   becomes

```
      .fillStyle(0x58a048).fillRect(10, 21, 84 * ehp, 4).fillRect(SCREEN.W / 4 + 6, SCREEN.PANEL - 31, 36 * hhp, 4);
```

In `js/battlefx.js` (2 lines):

1. this line

```
      BattleView.foe.setAlpha(1).setX(212);
```

   becomes

```
      BattleView.foe.setAlpha(1).setX(SCREEN.W - 44);
```

2. this line

```
      BattleView.me.setX(28);
```

   becomes

```
      BattleView.me.setX(SCREEN.W / 8 - 4);
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-396.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/battleview.js` && `timeout 20 node --check js/battlefx.js`.
