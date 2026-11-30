# Step 651: pages/sheet.js part 2: the XP and HP bars and the two rules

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

**The sheet's numbers** (`layouts.sheet`, read off `ref-party.png`): `xp: {label: [92, 48], bar: [116, 49, 100, 6], value: [224, 48],
ink: '#58a0d8'}`, `hp: {label: [92, 62], bar: [116, 63, 100, 6], value: [224, 62], ink: '#58a048', low_ink: '#c84830', low: 0.3}`,
`bar_back: '#d0d4c4'`, `bar_edge: '#203020'`, `rules: {x: 14, w: 292, ys: [90, 192]}`. The approved bars have a light back, so the
sheet draws them itself with `engine.draw` (not `parts.bar`, whose back is the HUD's dark one).

**File.** `pages/sheet.js` only. Change nothing else.

**Do.**

Add to what `openSheet` draws (part 2; keep part 1 as it is), after the gold, in the same group:

- `d = derive(hero, engine.content.items, engine.content.srd.rules)` (`{maxHp, ac, attack, damage, xpNext}`), `rules` =
  `engine.content.srd.rules`.
- **A bar** `B` (`L.xp` or `L.hp`) filled by `part` (kept between 0 and 1) in `ink`: with `[x, y, w, h] = B.bar`, first
  `engine.draw.box('page', x - 1, y - 1, w + 2, h + 2, {fill: L.bar_back, edge: L.bar_edge, alpha: 1, radius: 0})` (the light back
  inside a 1 px frame), then, when `fw = Math.round(w * part)` is above 0, `engine.draw.rect('page', x, y, fw, h, ink, 1)` (colours as
  numbers).
- **XP:** `label` `T.xp` at `L.xp.label`. `start = rules.level_xp[hero.level - 1]`, `next = d.xpNext`; the bar's part is `(hero.xp -
  start) / (next - start)` (`next` `null`, the last level: 1); ink `L.xp.ink`. The value `hero.xp + '/' + next` (`"0/300"`), or just
  `String(hero.xp)` when `next` is `null`, with `label` at `L.xp.value`.
- **HP:** `label` `T.hp` at `L.hp.label`. `hp = hero.hp`, or `d.maxHp` when `hero.hp` is `null` (a new game is at full HP). The part
  is `hp / d.maxHp`; ink `L.hp.low_ink` when the part is at most `L.hp.low`, else `L.hp.ink`. The value `hp + '/' + d.maxHp` at
  `L.hp.value`.
- **Two rules** across the panel: for each `y` of `L.rules.ys`, `engine.draw.rect('page', L.rules.x, y, L.rules.w, 1,
  layouts.parts.ink as a number, 1)`.

**Acceptance test.** `node plans/v2-pages-b/tests/step-651.mjs` (seconds). Syntax first: `node --check pages/sheet.js`.
