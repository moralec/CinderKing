# Step 650: pages/sheet.js part 1: the character sheet: portrait, name, level, gold (openSheet)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`, words from `engine.content.texts`. Errors are thrown as
`Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/` (`state.js`, `bag.js`,
`hero.js`, `shop-rules.js`, `textfit.js`, `rng.js`, ...), `pages/parts.js` and `pages/hud.js` (card V2WB), and the base: `config.js`,
`gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`, `input.js` (card V2BA).

**The page contract** (every page file): `open...(engine, args)` returns a promise resolved when the page closes. On opening it
pushes its own mode `{name: 'page:<name>', press(action)}` with `engine.input.push(mode)` and calls `engine.hud.show(false)` (when
`engine.hud` exists). It draws on the layer `'page'` only (the parts' default layer), and keeps **everything** it draws in ONE `group()`
of `pages/parts.js`. On closing: that group's `destroy()`, `engine.input.pop(mode)`, then, if `engine.input.top()` is the walking mode
(its `name` is `'walk'`) and `engine.hud` exists, `engine.hud.show(true)`; then the promise resolves. Keys come to `mode.press(action)`:
`'up'`, `'down'`, `'left'`, `'right'`, `'a'`, `'b'`, `'start'`.

**What a page draws with.** `pages/parts.js`: `group()` (`{add(handle), destroy()}`; `add` returns the handle), `panel(engine, [x, y, w,
h], {style})` (a box; the style's colour strings become numbers inside), `label(engine, [x, y], text, {ink, right})` (`{set(text),
destroy()}`; `ink` defaults to `layouts.parts.ink`; `right: true` puts the text's right edge at `x`), `list(engine, [x, y, w, h], rows)`
(`{index(), move(d), setRows(rows), destroy()}`: a cursor `layouts.parts.cursor` before the row under it, `layouts.parts.blank`
before the others; `move` wraps; `setRows` keeps the cursor inside the new rows), `icon(engine, [x, y], 'folder:name')` and
`portrait(engine, [x, y], who, mood)` (**promises** of `{destroy()}`: the picture loads first). And the drawing layer itself:
`engine.draw.rect(layer, x, y, w, h, colour, alpha)`, `engine.draw.box(layer, x, y, w, h, {fill, edge, alpha, radius})`,
`engine.draw.image(layer, key, x, y)` (colours as numbers: turn a layout's `'#rrggbb'` into one with `parseInt(s.slice(1), 16)`),
`engine.text.width(str)`, `engine.screen.loadImage(key, url)` (a promise). Every handle has `destroy()`. The approved pages are cream
panels: `layouts.parts.card` (`{fill: '#f8f8e8', edge: '#203020', alpha: 1, radius: 3}`), dark text `layouts.parts.ink`
(`'#203020'`), soft headings `layouts.parts.soft` (`'#587058'`). In the texts, `{name}` in a template is replaced by the value named.

**The sheet the author approved** (card CK-161B; the picture `plans/v2-pages-b/assets/ref-party.png`, 640x480 = the 320x240 screen at
2x): a cream panel on dark green; Rowan's 64x64 portrait framed top left; his name and class, his level, the gold with a coin; the XP
and HP bars (step 651); two aligned columns of numbers (step 652). Its numbers are `engine.content.layouts.sheet` (the card's
`assets/game/data/layouts.json`), its words `engine.content.texts.sheet`.

**File.** `pages/sheet.js` only. Change nothing else.

**Do.**

Create `pages/sheet.js` (part 1 of 3; about 80 lines in all). Import only `group`, `panel`, `label`, `icon`, `portrait` from
`./parts.js` and `derive`, `mod` from `../core/hero.js` (later steps use them). Export:

- `openSheet(engine)`: an async function; it follows the page contract with the mode `'page:sheet'`. `L` = `layouts.sheet`, `T` =
  `texts.sheet`, `hero` = `engine.state.hero`, `W`/`H` = `engine.config.SCREEN.W`/`.H`. It draws, in this order, all in its group:
  1. `engine.draw.rect('page', 0, 0, W, H, L.back as a number, 1)`: the dark green behind the panel.
  2. `panel(engine, L.panel, {style: layouts.parts.card})`: the cream panel `[5, 5, 310, 230]`.
  3. The portrait's square and frame: `engine.draw.box('page', L.portrait[0] - 1, L.portrait[1] - 1, 66, 66, {fill: L.portrait_back,
     edge: L.frame, alpha: 1, radius: 0})` (colours as numbers): a 64x64 dark square with a 1 px frame round it.
  4. `await portrait(engine, L.portrait, engine.content.cast.hero.id, 'calm')`: Rowan's face over the square.
  5. `label` the name `T.title` with `{name: hero.name, cls: hero.cls}` (`"Rowan, Ranger"`) at `L.name`, and `T.level` with
     `{level: hero.level}` (`"Level 1"`) at `L.level`.
  6. The gold, **always rounded down**: `gold = String(Math.floor(engine.state.gold))` (gold is kept to 1/100 gp but shown whole).
     `label` it right-aligned (`{right: true}`) at `[W - L.gold.right, L.gold.y]`; then `await icon(engine, [W - L.gold.right -
     engine.text.width(gold) - L.gold.coin_dx, L.gold.coin_y], 'ui:coin')`.
- Keys: only `'b'` closes the sheet (the page contract's closing). Keys pressed before the drawing has finished are ignored.

**Acceptance test.** `node plans/v2-pages-b/tests/step-650.mjs` (seconds; Node, with stand-ins for the drawing layer, input and HUD
whose text is 6 px a letter). Syntax first: `node --check pages/sheet.js`.
