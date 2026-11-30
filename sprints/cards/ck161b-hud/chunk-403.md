# Step 403: js/screen.js, js/hud.js: the map fills the screen; the old status strip goes

Feature: **screen** (code)

**The change.** Now the map fills the whole screen: `SCREEN.MAP` becomes 240 (20 x 15 tiles). The old strip's texts are not drawn any more; the HUD of steps 401-402 shows the same things.

**Files.** `js/hud.js`, `js/screen.js` only.

**Do.**

1. At the **end** of `js/hud.js`, add exactly this:

```

// the map fills the screen (SCREEN.MAP = SCREEN.H): the old status strip is not drawn (step 3 of the HUD)
UI_BUILD.push(ui => {
  ui.events.on('update', () => {
    if (SCREEN.MAP < SCREEN.H) return;
    for (const o of [Hud.zone, Hud.bar, Hud.hint, ui.hpLine, ui.counter]) if (o) o.setVisible(false);
  });
});
```

2. In `js/screen.js`, this:

```
MAP: 192, PANEL: 192
```

   becomes

```
MAP: 240, PANEL: 192
```

**Contract.** `SCREEN` is `{ W: 320, H: 240, MAP: 240, PANEL: 192 }`. The map view is 320 x 240. Nothing of the old strip is drawn (place line, HP line, level and gold line, START: menu). Conversations end 4 px above the bottom; the Start menu, the pages and the battle keep their lower box at y 192.

**Acceptance test.** `node plans/ck161b-hud/tests/chunk-403.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/hud.js` && `timeout 20 node --check js/screen.js`.
