# Step 655: pages/items.js part 3: A wears or takes off gear; what a piece of gear would change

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

**The Items page** (`layouts.items`): `{panel: [8, 8, 304, 176], title: [20, 16], list: [20, 32, 280, 144], box: [4, 190, 312, 46],
lines: [[14, 197], [14, 209], [14, 221]], cols: 37}`: a cream panel with the title and the list, and under it a cream box with three
lines of words. Words (`texts.items`): `worn` `"Worn"`, `bag` `"Bag"`, `empty` `"Nothing here."`, `do` (`{potion: "A: drink",
weapon: "A: wield", armor: "A: wear", shield: "A: wear", off: "A: take off", note: "A: read", none: "Nothing to do with it."}`),
`drank` `"You drink it. HP {hp}/{max}."`, `compare` `"{what} {now} -> {then}"`, `ac` `"AC"`, `atk` `"Attack"`, `same` `"No change."`;
the title is `texts.menu.items` (`"Items"`). Items are `engine.content.items`: ONE table, id to item (`{id, name, kind, cost_gp,
...}`; a potion has `effect.heal`, a dice text like `"2d4+2"`; a note has `read`). **Can be worn**: an item with a `slot`, or whose
`kind` is `'weapon'`, `'armor'` or `'shield'`; its slot is `item.slot`, or else its `kind`.

**File.** `pages/items.js` only. Change nothing else.

**Do.**

Add to `openItems` (part 3; keep parts 1 and 2):

- **The second line: what a piece of gear changes.** Written with the first line (at opening, after every arrow, after A): for a
  **bag** row that can be worn, with `d = derive(hero, items, rules)` and `w = whatIf(hero, id, items, rules)`: for a weapon
  `what = T.atk`, `now = d.attack`, `dif = w.attack`; for anything else `what = T.ac`, `now = d.ac`, `dif = w.ac`. The line is
  `T.same` when `dif` is 0, else `T.compare` with `{what, now, then: now + dif}` (`"AC 12 -> 15"`). Any other row: `''`.
- `'a'` on a **bag** row that can be worn: `wear(engine.state, id, item)` (it puts back anything worn in that slot), then
  `engine.triggers.fire('wear', {item: id})`, then the entries built again (`setRows`) and the lines written again, and
  `engine.actors.setOutfit(outfit(hero, engine.content.items, engine.content.cast))` (Rowan's sheet follows what he wears).
- `'a'` on a **worn** row: `takeOff(engine.state, slot)` (its slot), the entries and lines again, and `setOutfit` as above. Taking
  off fires no trigger.

**Acceptance test.** `node plans/v2-pages-b/tests/step-655.mjs` (seconds). Syntax first: `node --check pages/items.js`.
