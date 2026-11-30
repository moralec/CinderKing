# Step 546: pages/hud.js part 2: the HUD's right panel (the place and the gold)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`. Errors are thrown as `Error` with a message naming the
value. Comments say why, briefly. Files from earlier cards are here: `core/` (`tiled.js`, `content.js`, `state.js`, `story.js`,
`hero.js`, `clock.js`, ...), `systems/map.js` and `systems/actors.js` (card V2WA), and the base: `config.js`, `gfx/screen.js`,
`gfx/text.js`, `gfx/draw.js`, `gfx/fx.js`, `input.js` (card V2BA).

**The HUD the author approved** (card CK-161, 27 Nov; the picture `plans/v2-walk-b/assets/ref-hud-top.png`): two panels in the top
corners, two rows each, each row with a 7x7 pixel icon. Top left: a heart and the HP bar; a star, the level and the XP bar. Top
right: a pin and the place's name; a coin and the gold. Its numbers are `engine.content.layouts.hud`:

```
{"left": {"panel": [4, 4, 112, 34], "heart": [9, 9], "hp": [20, 10, 90, 6], "star": [9, 23], "level": [20, 22],
          "xp": {"y": 25, "h": 4, "gap": 5, "right": 110}},
 "right": {"right": 4, "y": 4, "h": 34, "pad": 22, "pin": [5, 9], "coin": [5, 23], "name": [16, 8], "gold": [16, 22]},
 "inks": {"hp": "#58a048", "hp_low": "#c84830", "low": 0.3, "xp": "#58a0d8", "text": "#f8f8e8", "gold": "#f8e070"}}
```

It draws only with `pages/parts.js` (`group`, `panel`, `label`, `bar`, `icon`; written by steps 542-544), always on the layer
`'hud'` (`{layer: 'hud'}` as the parts' `opts`). The icons are `'ui:heart'`, `'ui:star'`, `'ui:pin'`, `'ui:coin'`.

**File.** `pages/hud.js` only. Change nothing else.

**Do.**

Add the right panel to what `refresh()` draws in `pages/hud.js` (part 2; keep the left panel and `show` as they are). After the left
panel, in the same group:

- `name` = `engine.map.current().name` (the map's name); `gold` = `String(Math.floor(engine.state.gold))`.
- The panel is as wide as the longer of the two texts plus `right.pad`: `w = Math.max(engine.text.width(name),
  engine.text.width(gold)) + right.pad`, and its right edge is `right.right` from the screen's: `x = engine.config.SCREEN.W - right.right - w`.
  Draw `panel` at `[x, right.y, w, right.h]`.
- The pin `icon` at `[x + right.pin[0], right.pin[1]]`, the coin `icon` at `[x + right.coin[0], right.coin[1]]`.
- `label` the name at `[x + right.name[0], right.name[1]]` in `inks.text`, and the gold at `[x + right.gold[0], right.gold[1]]` in
  `inks.gold`.

**Acceptance test.** `node plans/v2-walk-b/tests/step-546.mjs` (about 10 s: Node with stand-ins, then headless Chromium with the real
drawing layer, compared at eleven points with the approved picture `ref-hud-top.png`). Syntax first: `node --check pages/hud.js`.
