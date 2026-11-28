# Step 835: systems/battle.js: the shadows under Rowan and the foe (layouts.battle.shadows)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` is an ES
module with **named exports only** (no default export). It draws **only through the engine object** it is given (`engine.draw`,
`engine.text`, `engine.pages.parts`), so its tests run it in Node with stand-ins and in headless Chromium with the real drawing layer.
No colour or position in code: they come from `engine.content.layouts.battle`. Comments say why, briefly. Every file of the game
exists and is reviewed (cards V2CA to V2BR2): change only the file this step names, and keep everything else in it as it is.

**What the author approved** (card CK-161B): the battle picture `plans/v2-battle-look/assets/ref-battle.png` (2x). Under Rowan and
under the foe lies a small dark oval on the ground: the ground darkened by a quarter. The game draws neither today.

**The data** (`engine.content.layouts.battle.shadows`, already in `data/layouts.json`):

```json
"shadows": {"note": "...", "ink": "#000000", "alpha": 0.25,
  "hero": {"y": 164, "rows": [[28, 16], [22, 28], [19, 34], [18, 36], [18, 36], [19, 34], [22, 28], [28, 16]]},
  "foe":  {"y": 100, "rows": [[263, 26], [254, 44], [250, 52], [248, 56], [248, 56], [250, 52], [254, 44], [263, 26]]}}
```

Each shadow is one rectangle a row: row `i` of `rows` is `[x, w]`, drawn at `x`, `y + i`, `w` wide, 1 high.

**File.** `systems/battle.js` only, and in it only the drawing of the backdrop in `fight`.

**Do.** In `fight`, right after the backdrop's last rectangle (the near ground) and before the foe's portrait and Rowan are drawn,
draw Rowan's shadow, then the foe's: for each row, `engine.draw.rect('page', x, y + i, w, 1, colour, alpha)` with the colour of
`shadows.ink` as a number (as the backdrop's colours are: `parseInt(ink.slice(1), 16)`) and `shadows.alpha`. Keep each handle with
the backdrop's handles (`backdropHandles`), so the shadows are destroyed with the backdrop when the fight closes. The shadows are drawn
whatever the backdrop (a named one, or the default). Nothing else changes.

**Acceptance test.** `node plans/v2-battle-look/tests/step-835.mjs` (about half a minute: stand-ins, then headless Chromium against
the approved picture). Syntax first: `node --check systems/battle.js`.
