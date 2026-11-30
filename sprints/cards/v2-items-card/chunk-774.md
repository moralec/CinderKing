# Step 774: pages/itemcard.js: the item card, one page in four boxes (openItemCard)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`, words from `engine.content.texts`. Errors are thrown as
`Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/` (`state.js`, `bag.js`,
`hero.js`, `shop-rules.js`, `textfit.js`, `rng.js`, ...), `pages/parts.js` and `pages/hud.js` (card V2WB), and the base: `config.js`,
`gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`, `input.js` (card V2BA). All of them are written and reviewed: change only the file each step names.

**The page contract** (every page file): `open...(engine, args)` returns a promise resolved when the page closes. On opening it
pushes its own mode `{name: 'page:<name>', press(action)}` with `engine.input.push(mode)` and calls `engine.hud.show(false)` (when
`engine.hud` exists). It draws on the layer `'page'` only (the parts' default layer), and keeps **everything** it draws in ONE `group()`
of `pages/parts.js`. On closing: that group's `destroy()`, `engine.input.pop(mode)`, then, if `engine.input.top()` is the walking mode
(its `name` is `'walk'`) and `engine.hud` exists, `engine.hud.show(true)`; then the promise resolves. Keys come to `mode.press(action)`:
`'up'`, `'down'`, `'left'`, `'right'`, `'a'`, `'b'`, `'start'`.

**What a page draws with.** `pages/parts.js`: `group()` (`{add(handle), destroy()}`; `add` returns the handle), `panel(engine, [x, y, w,
h], {style})` (a box; the style's colour strings become numbers inside), `label(engine, [x, y], text, {ink, right})` (`{set(text),
destroy()}`; `ink` defaults to `layouts.parts.ink`; `right: true` puts the text's right edge at `x`), `list(engine, [x, y, w, h], rows, {gap})`
(`{index(), move(d), setRows(rows), destroy()}`: a cursor `layouts.parts.cursor` before the row under it, `layouts.parts.blank`
before the others; `move` wraps; `setRows` keeps the cursor inside the new rows), `icon(engine, [x, y], 'folder:name')` and
`portrait(engine, [x, y], who, mood)` (**promises** of `{destroy()}`: the picture loads first). And the drawing layer itself:
`engine.draw.rect(layer, x, y, w, h, colour, alpha)`, `engine.draw.box(layer, x, y, w, h, {fill, edge, alpha, radius})`,
`engine.draw.image(layer, key, x, y, {scale})` (colours as numbers: turn a layout's `'#rrggbb'` into one with `parseInt(s.slice(1), 16)`),
`engine.text.width(str)`, `engine.screen.loadImage(key, url)` (a promise). Every handle has `destroy()`. The approved pages are cream
panels: `layouts.parts.card` (`{fill: '#f8f8e8', edge: '#203020', alpha: 1, radius: 3}`), dark text `layouts.parts.ink`
(`'#203020'`), soft headings `layouts.parts.soft` (`'#587058'`). In the texts, `{name}` in a template is replaced by the value named.

**The item card the author approved** (CK-42, CK-55, CK-121: "Yes. This is awesome."; the picture
`plans/v2-items-card/assets/08-dagger-card.png`, the old 256x192 screen at 4x, and `10-potion-card.png`, `12-crypt-key-card.png`): on
a light green ground, four cream boxes one under another. Box 1: the item's picture at twice its size, its name, and under it its kind
and price in the soft ink. Box 2: up to three rows of facts. Box 3: the Rowan table (three column heads in the soft ink, three rows,
a mark at a row's right end: up in green, down in red), or Rowan's own words for a quest thing. Box 4: the sentence, the money row (in
red when Rowan cannot pay) and the keys. Every number is the old card's x1.25 (the screen grew from 256x192 to 320x240):
`layouts.card` = `{ground: '#b8d890', panels: [[5, 5, 310, 48], [5, 58, 310, 50], [5, 113, 310, 62], [5, 180, 310, 55]], icon:
[17, 13], icon_scale: 2, name: [62, 14], line: [62, 31], facts: [15, 65], gap: 12, cols: 36, head_y: 120, cols_x: [15, 95, 195],
rows_y: [133, 145, 157], mark_x: 295, foot: [[15, 188], [15, 203], [15, 218]], up: '#308030', down: '#c03828'}`; the marks' letters
are `texts.card.up` (`"↑"`) and `texts.card.down` (`"↓"`).

**What to draw is worked out already** by `core/itemfacts.js` (steps 771-773): `card(id, state, content, ctx, price)` returns
`{id, name, line, icon, act, facts, head, rows, marks, sentence, money, keys, can, red}`: `facts` up to three strings; `head` three
strings; `rows` three entries, each an array of three strings (one per column) or one string (across the box, `''` when empty);
`marks` three of `'up'`, `'down'`, `''`; `can` whether A does something; `red` whether the money row is red. The page only draws it.

**File.** `pages/itemcard.js` (new). Change nothing else.

**Do.**

Create `pages/itemcard.js`. Import only `group`, `panel`, `label` from `./parts.js` and `card` from `../core/itemfacts.js`. Export:

- `openItemCard(engine, {id, ctx = 'bag', price})`: an async function resolving to `true` when the player pressed A on a card that
  can do its thing, or `false` when the player pressed B. First `c = card(id, engine.state, engine.content, ctx, price)`: if it
  throws (an unknown item, a bad price), the promise rejects with that error **before** anything is pushed or drawn. Then the page
  contract with the mode `'page:card'`. `L` = `layouts.card`, `T` = `texts.card`, `W`/`H` = `engine.config.SCREEN.W`/`.H`. It draws,
  in this order, all in its one group:
  1. `engine.draw.rect('page', 0, 0, W, H, L.ground as a number, 1)`: the ground.
  2. The four boxes: `panel(engine, L.panels[i], {style: layouts.parts.card})` for i = 0..3.
  3. The picture, when `c.icon` is not `null`: `c.icon` is `'folder:name'`; `await engine.screen.loadImage(c.icon,
     'assets/<folder>/<name>.png')`, then `engine.draw.image('page', c.icon, L.icon[0], L.icon[1], {scale: L.icon_scale})`.
  4. `label` `c.name` at `L.name`; `c.line` at `L.line` in `layouts.parts.soft`.
  5. Each fact `c.facts[i]` at `[L.facts[0], L.facts[1] + i * L.gap]`.
  6. The heads: `c.head[j]` at `[L.cols_x[j], L.head_y]` in `layouts.parts.soft`, for j = 0..2 (skip a head that is `''`).
  7. The rows, i = 0..2, at `y = L.rows_y[i]`: an array: its three strings at `[L.cols_x[j], y]`; a string that is not `''`: at
     `[L.cols_x[0], y]`. Then the mark: `'up'`: `T.up` at `[L.mark_x, y]` in `L.up`; `'down'`: `T.down` at `[L.mark_x, y]` in
     `L.down`; `''`: nothing.
  8. Box 4: `c.sentence` at `L.foot[0]` (skip it when `''`), `c.money` at `L.foot[1]` (in `L.down` when `c.red`, else the default
     ink), `c.keys` at `L.foot[2]`.
- Keys (ignored until everything is drawn): `'a'`: when `c.can`, the page closes (the contract) and the promise resolves `true`;
  when not, nothing happens. `'b'`: the page closes and the promise resolves `false`. Any other key: nothing.

**Acceptance test.** `node plans/v2-items-card/tests/step-774.mjs` (about 30 s: Node with stand-ins, then the real game in headless
Chromium: the card is compared with the approved `08-dagger-card.png` at eleven points). Syntax first: `node --check pages/itemcard.js`.
