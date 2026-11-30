# Step 776: pages/items.js part 2 of 2: A opens the item card; A on the card does the thing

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

**The Items page today** (`pages/items.js`, card V2PB, reviewed): `openItems(engine)` and `openGear(engine)` share one inner builder
(`openPage(engine, modeName, title, onlyGear)`). It lists the bag (`rows` of `core/bag.js`: worn things first, then the bag, each
by name; `{id, name, count, worn, kind}`) under two headings ("Worn", "Bag"), says in the box under the list what A will do and
what a piece of gear would change, and A drinks, reads, wears or takes off at once. `layouts.items` = `{panel: [8, 8, 304, 176],
title: [20, 16], list: [20, 32, 280, 144], box: [4, 190, 312, 46], lines: [[14, 197], [14, 209], [14, 221]], cols: 37, gap: 16,
row_cols: 34, icon_dx: 8, icon_dy: -4, icons: {potion: 'ui:potion', shield: 'ui:shield'}}`; `texts.items` has `worn`, `bag`,
`empty`, `do`, `drank`, `compare`, `ac`, `atk`, `same` and (step 770) `look` `"A: look  B: back"`, `worn_mark` `"E"`,
`count_mark` `"x{n}"`.

**What the author approved** (CK-55 and CK-42; the pictures `plans/v2-items-card/assets/08-dagger-card.png`; the board's
`pack-shop-card-v3.png`): the list stays simple: each thing with its small picture and its name, `E` at the row's right end for
what Rowan wears, `xN` for a count above 1; no headings and no description under the list (the card is the one place that says what
a thing is); the box says the keys, `"A: look  B: back"`; A opens the item's card (step 774, `pages/itemcard.js`), and A on the
card does the thing. The author, 27 Nov: "Items should show the icons".

**After step 775** the list is simple (pictures, `E`, `xN`, no headings) and the box says `"A: look  B: back"`; A still does the
thing at once. **The card** (step 774): `openItemCard(engine, {id, ctx: 'bag'})` from `./itemcard.js` pushes its own mode
`'page:card'`, draws over the page, and resolves `true` when the player pressed A on a card that can do its thing, `false` on B.
`facts(id, state, content).act` from `../core/itemfacts.js` says what that thing is: `'drink'`, `'read'`, `'wield'`, `'wear'`,
`'off'` (it is worn) or `null`.

**File.** `pages/items.js` only. Keep part 1 (the rows, the pictures, the keys line). Change nothing else.

**Do.**

1. Import `openItemCard` from `./itemcard.js` and `facts` from `../core/itemfacts.js`.
2. `'a'` on a row: the page is **busy** (keys that reach it do nothing) while `ok = await openItemCard(engine, {id, ctx: 'bag'})`
   runs. When `ok` is `false`, nothing changes. When `ok` is `true`, by `act = facts(id, engine.state, engine.content).act`:
   - `'drink'`: as before: Rowan drinks it (`hero.hp` is `null` at full: set it to `derive(...).maxHp` first; the heal is
     `engine.rng.roll(item.effect.heal)`, `healHero`, one fewer in the bag), the rows again, and line 0 says `T.drank` with
     `{hp, max}`, lines 1 and 2 `''`.
   - `'read'`: the note's rows (`rows(item.read, L.cols, L.cols, 0)` of `core/textfit.js`, their `text`) on lines 0, 1, 2 (`''`
     for a line with no row).
   - `'wield'` or `'wear'`: `wear(engine.state, id, item)`, then `engine.triggers.fire('wear', {item: id})`, the rows again, and
     `engine.actors.setOutfit(outfit(hero, engine.content.items, engine.content.cast))`; the keys line again.
   - `'off'`: `takeOff(engine.state, <the slot it is worn in>)`, the rows again, `setOutfit` as above; the keys line again. No
     trigger.
   "The rows again" is what part 1 does after a change: the entries built again, `setRows`, the pictures drawn again (the cursor
   stays inside the rows).
3. Up or down (after moving the cursor) also puts the box back to the keys: line 0 `T.look`, lines 1 and 2 `''`.
4. `'b'` closes the page (as now), but not while the card is open (the card's own mode has the keys then; check `busy` anyway).
   The same on the Gear page.

**Acceptance test.** `node plans/v2-items-card/tests/step-776.mjs` (about 20 s: Node with stand-ins, then the real game in headless
Chromium with real keys: the card from the list against the approved picture, A to wield). Syntax first: `node --check pages/items.js`.
