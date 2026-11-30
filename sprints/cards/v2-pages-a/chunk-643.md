# Step 643: pages/title.js part 2: the credits (openCredits)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33), mostly through the shared parts of
`pages/parts.js`: no `Phaser`, no `window`, no `document`, so its tests can run it in Node with stand-ins and in headless Chromium
with the real drawing layer. No story word, person, item or place coordinate in code; positions and colours come from
`engine.content.layouts`, words from `engine.content.texts`. Errors are thrown as `Error` with a message naming the value. Comments
say why, briefly. Files from earlier cards are here: `core/` (`state.js`, `bag.js`, `hero.js`, `story.js`, `textfit.js`, `store.js`,
...), the base (`config.js`, `gfx/`, `input.js`), `systems/` (`map.js`, `actors.js`, `walk.js`, `talk.js`, `runner.js`) and
`pages/parts.js`, `pages/hud.js`.

**Every page** (APPENDIX-D D23-D30) exports `open...(engine, args)`, an async function that:
1. pushes its own **mode** `{name, press(action)}` with `engine.input.push(mode)` (only the top mode gets the keys `up`, `down`,
   `left`, `right`, `a`, `b`, `start`), and hides the HUD: `engine.hud.show(false)` (when `engine.hud` is there);
2. draws on the layer `'page'`, keeping **everything it draws in one `group()`** of `pages/parts.js`;
3. returns a promise that resolves when the page closes. Closing: `group.destroy()`, `engine.input.pop(mode)`, then, if the mode now
   on top (`engine.input.top()`) is the walking mode (its `name` is `'walk'`) and `engine.hud` is there, `engine.hud.show(true)`;
   then resolve.

**The parts used here** (`pages/parts.js`, card V2WB; every part takes a last argument `opts` with `layer`, default `'page'`):
`group()` -> `{add(handle), destroy()}`; `panel(engine, [x, y, w, h], {style})` (a box; `style` like `layouts.parts.card`, colours
as `'#rrggbb'` strings, it converts them); `label(engine, [x, y], text, {ink, right})` -> `{set(text), destroy()}`;
`icon(engine, [x, y], 'folder:name')` -> a promise of `{destroy()}` (the picture `assets/<folder>/<name>.png`, drawn whole, top-left
at `x, y`); `list(engine, [x, y, w, h], rows, {gap, visible})` -> `{index(), move(d), setRows(rows), destroy()}` (rows of text in
`layouts.parts.ink`, the one under the cursor starting with `layouts.parts.cursor`, the others with `layouts.parts.blank`; `move`
wraps). And the drawing layer itself: `engine.draw.rect(layer, x, y, w, h, colour, alpha)` (colour a **number**: turn
`'#101018'` into `parseInt('101018', 16)`), returning a handle with `move(x, y)`, `show(on)`, `destroy()`; `engine.text.width(str)`
(pixels). The screen size is `engine.config.SCREEN` (`{W, H}`).

**The credits** are rows of text kept in `engine.content.texts.credits` (a list of strings, each already one row; `''` is an empty
row). They must name the SRD 5.1 with its full credit sentence, the font, Phaser and the tiles (the suite's `credits.mjs` checks
them). Their numbers are `engine.content.layouts.credits`:

```
{"back": "#101018", "ink": "#c8c8b8", "x": 8, "y": 8, "row": 10, "cols": 38, "visible": 22}
```

**File.** `pages/title.js` only. Change nothing else.

**Do.**

Add to `pages/title.js` (part 2; keep `openTitle` as it is; the import line may also take `label` and `group`, which it already has).
Export:

- `openCredits(engine)`: the credits page (mode name `'page:credits'`), following the page rules above. Resolves to `undefined`.
  1. First check the rows: a row of `texts.credits` longer than `credits.cols` letters throws an `Error` naming that row, before
     anything is pushed or drawn.
  2. Draw the back, `engine.draw.rect('page', 0, 0, SCREEN.W, SCREEN.H, <back as a number>, 1)`, then `credits.visible` labels:
     label `i` at `[credits.x, credits.y + i * credits.row]`, ink `credits.ink`, showing row `top + i` of the credits (`''` past the
     last row). `top` starts at 0.
  3. Keys: `down` shows one row further (`top + 1`), `up` one row back (`top - 1`), `top` always kept between 0 and
     `Math.max(0, rows - visible)` (so a short list never scrolls); the labels are written again with `set`. `a` or `b` closes the
     page. Nothing else does anything.

The title's Credits entry (part 1) already opens this page through `engine.pages.openCredits`.

**Acceptance test.** `node plans/v2-pages-a/tests/step-643.mjs` (about 15 s: Node with stand-ins, then headless Chromium with the real
drawing layer: the title compared with the approved picture `title.png`, the credits opened with the keys). Syntax first:
`node --check pages/title.js`.
