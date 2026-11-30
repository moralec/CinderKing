# Step 545: pages/hud.js part 1: the HUD's left panel (createHud: refresh, show)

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

Create `pages/hud.js` (part 1 of 2; about 80 lines in all). Import only `group`, `panel`, `label`, `bar`, `icon` from `./parts.js` and
`derive` from `../core/hero.js`. Export:

- `createHud(engine)`: returns `{refresh(), show(on)}`.
  - `refresh()`: a promise. Destroys everything the last refresh drew (keep it all in one `group`), then, unless hidden, draws the left
    panel from the hero's numbers now: `hero = engine.state.hero`; `d = derive(hero, engine.content.items, engine.content.srd.rules)`;
    HP is `hero.hp`, or `d.maxHp` when `hero.hp` is `null` (a new game).
    1. `panel` at `left.panel`.
    2. The heart `icon` at `left.heart`; the HP `bar` at `left.hp` with value HP and max `d.maxHp`, ink `inks.hp`, or `inks.hp_low`
       when HP / max is at most `inks.low`.
    3. The star `icon` at `left.star`; the level as text (`String(hero.level)`) with `label` at `left.level`, ink `inks.text`.
    4. The XP `bar`: it starts `left.xp.gap` after the level's text: `x = left.level[0] + engine.text.width(level text) + left.xp.gap`,
       and ends at `left.xp.right`: `[x, left.xp.y, left.xp.right - x, left.xp.h]`. Its value is `hero.xp` minus the XP of this level's
       start (`rules.level_xp[hero.level - 1]`), its max `d.xpNext` minus the same (`d.xpNext` `null` at the last level: max 0, a full
       bar); ink `inks.xp`; `{min: 1}` so a new level shows one pixel.
  - `show(on)`: `show(false)` destroys what the HUD drew and keeps it hidden (a `refresh` while hidden draws nothing); `show(true)`
    shows it again and returns `refresh()`. Walking shows the HUD; other modes hide it (their files call `show`).

**Acceptance test.** `node plans/v2-walk-b/tests/step-545.mjs` (seconds; Node, with stand-ins for draw and text, whose text is 6 px a
letter). Syntax first: `node --check pages/hud.js`.
