# Step 386: js/data.js: the touch buttons' places read SCREEN

Feature: **screen** (code)

**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, `js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes the lines of the touch buttons (hidden on the map) read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces (256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.

**Files.** `js/data.js`, `js/rules.js`, `js/nobuttons.js` only.

**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):

In `js/data.js` (2 lines):

1. this line

```
  up:{x:28,y:153}, down:{x:28,y:183}, left:{x:13,y:168}, right:{x:43,y:168},
```

   becomes

```
  up:{x:28,y:SCREEN.MAP+9}, down:{x:28,y:SCREEN.MAP+39}, left:{x:13,y:SCREEN.MAP+24}, right:{x:43,y:SCREEN.MAP+24},
```

2. this line

```
  a:{x:236,y:160}, b:{x:212,y:176}
```

   becomes

```
  a:{x:SCREEN.W-20,y:SCREEN.MAP+16}, b:{x:SCREEN.W-44,y:SCREEN.MAP+32}
```

In `js/rules.js` (1 line):

1. this line

```
BTN.start = { x:128, y:183 };
```

   becomes

```
BTN.start = { x:SCREEN.W/2, y:SCREEN.MAP+39 };
```

In `js/nobuttons.js` (1 line):

1. this line

```
      || (c.type === 'Text' && c.y > 144 && ['A', 'B', 'START'].includes(c.text))
```

   becomes

```
      || (c.type === 'Text' && c.y > SCREEN.MAP && ['A', 'B', 'START'].includes(c.text))
```

**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word (spaces at the start of a line may differ).

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-386.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/data.js` && `timeout 20 node --check js/rules.js` && `timeout 20 node --check js/nobuttons.js`.
