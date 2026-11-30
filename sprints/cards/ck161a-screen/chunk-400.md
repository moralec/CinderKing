# Step 400: js/screen.js: the screen becomes 320 x 240

Feature: **screen** (code)

**The change.** Steps 384-399 made every screen read `SCREEN`. Now the screen grows: 320 x 240 (exactly twice on the handheld's 640 x 480), the map view 320 x 192 (20 x 12 tiles) above the status strip, the lower boxes of the pages and the battle from y 192. The boxes, menus and pages follow by themselves.

**File.** `js/screen.js` only.

**Do.** In `js/screen.js` this line

```
const SCREEN = { W: 256, H: 192, MAP: 144, PANEL: 144 };
```

becomes

```
const SCREEN = { W: 320, H: 240, MAP: 192, PANEL: 192 };
```

**Contract.** The canvas is 320 x 240. A conversation row holds up to 37 letters (Orwyn's "How are you getting on, lad?" on one line). On the map, in the Start menu and in a battle no text runs off the screen.

**Acceptance test.** `node plans/ck161a-screen/tests/chunk-400.mjs` (4 to 8 min). Syntax first: `timeout 20 node --check js/screen.js`.
