# Step 391: js/gearpage.js: the Gear page reads SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the Gear page read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/gearpage.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/gearpage.js` (19 lines):

1. this line

```
  g.fillStyle(IC.ground).fillRect(0, 0, 256, 192);
```

   becomes

```
  g.fillStyle(IC.ground).fillRect(0, 0, SCREEN.W, SCREEN.H);
```

2. this line

```
  panel(g, 4, 4, 248, 136);
```

   becomes

```
  panel(g, 4, 4, SCREEN.W - 8, SCREEN.PANEL - 8);
```

3. this line

```
  panel(g, 4, 144, 248, 44);
```

   becomes

```
  panel(g, 4, SCREEN.PANEL, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL - 4);
```

4. this line

```
  g.fillEllipse(128, 72, 36, 7).fillStyle(0xc8d4bc);
```

   becomes

```
  g.fillEllipse(SCREEN.W / 2, 72, 36, 7).fillStyle(0xc8d4bc);
```

5. this line

```
    const sx = 128 - 4 * wl;
```

   becomes

```
    const sx = SCREEN.W / 2 - 4 * wl;
```

6. this line

```
  this.t.b0.setText(b0).setColor(IC.soft).setPosition(12, 150);
```

   becomes

```
  this.t.b0.setText(b0).setColor(IC.soft).setPosition(12, SCREEN.PANEL + 6);
```

7. this line

```
  this.t.b1.setText(top[0][1]).setColor(b1dim ? IC.soft : IC.ink).setPosition(b0x, 150);
```

   becomes

```
  this.t.b1.setText(top[0][1]).setColor(b1dim ? IC.soft : IC.ink).setPosition(b0x, SCREEN.PANEL + 6);
```

8. this line

```
  this.t.b2.setText(top[1]).setPosition(12, 162);
```

   becomes

```
  this.t.b2.setText(top[1]).setPosition(12, SCREEN.PANEL + 18);
```

9. this line

```
  this.t.b3.setText(top[2]).setPosition(12, 174);
```

   becomes

```
  this.t.b3.setText(top[2]).setPosition(12, SCREEN.PANEL + 30);
```

10. this line

```
  g.fillStyle(IC.ground).fillRect(0, 0, 256, 192);
```

   becomes

```
  g.fillStyle(IC.ground).fillRect(0, 0, SCREEN.W, SCREEN.H);
```

11. this line

```
  panel(g, 4, 4, 248, 136);
```

   becomes

```
  panel(g, 4, 4, SCREEN.W - 8, SCREEN.PANEL - 8);
```

12. this line

```
  panel(g, 4, 144, 248, 44);
```

   becomes

```
  panel(g, 4, SCREEN.PANEL, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL - 4);
```

13. this line

```
  const hero = ui.add.sprite(128, 48, 'dun', 88).setScale(3);
```

   becomes

```
  const hero = ui.add.sprite(SCREEN.W / 2, 48, 'dun', 88).setScale(3);
```

14. this line

```
    const l = txt(ui, k >= 4 ? 194 : 8, y + 6, '', IC.soft);
```

   becomes

```
    const l = txt(ui, k >= 4 ? SCREEN.W - 62 : 8, y + 6, '', IC.soft);
```

15. this line

```
  const b0 = txt(ui, 12, 150, '', IC.soft);
```

   becomes

```
  const b0 = txt(ui, 12, SCREEN.PANEL + 6, '', IC.soft);
```

16. this line

```
  const b1 = txt(ui, 12, 150);
```

   becomes

```
  const b1 = txt(ui, 12, SCREEN.PANEL + 6);
```

17. this line

```
  const b2 = txt(ui, 12, 162);
```

   becomes

```
  const b2 = txt(ui, 12, SCREEN.PANEL + 18);
```

18. this line

```
  const b3 = txt(ui, 12, 174);
```

   becomes

```
  const b3 = txt(ui, 12, SCREEN.PANEL + 30);
```

19. this line

```
  panel(Menu.box.list[0], 172, 4, 80, 136);
```

   becomes

```
  panel(Menu.box.list[0], SCREEN.W - 84, 4, 80, SCREEN.PANEL - 8);
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-391.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/gearpage.js`.
