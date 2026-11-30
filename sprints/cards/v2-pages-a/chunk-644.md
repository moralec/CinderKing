# Step 644: pages/menu.js part 1: the Start menu (openMenu)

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

**The menu the author approved** (board/designs/screen-320/ref-menu.png, copied as `plans/v2-pages-a/assets/ref-menu.png`): over the
map, a cream panel in the top right with the entries and a cursor, and along the bottom a box with one line saying what the entry
under the cursor is. Its numbers are `engine.content.layouts.menu`; the cream panel's style is `layouts.parts.card`:

```
{"panel": [236, 3, 81, 84], "list": [245, 11, 64, 70], "gap": 14,
 "entries": ["sheet", "gear", "items", "journal", "save"],
 "help": {"panel": [3, 193, 314, 44], "at": [12, 202]}}
```

The words: `texts.menu[entry]` is the entry's name on the list (`sheet: 'Party'`, `gear: 'Gear'`, `items: 'Items'`, `journal:
'Quest'`, `save: 'Save'`); `texts.menu_help[entry]` its line (`sheet: 'Your character sheet.'`). **Each entry opens a page through
the engine**, never by importing it: entry `e` is the function `engine.pages['open' + <e with its first letter in capitals>]`
(`sheet` -> `engine.pages.openSheet`, `journal` -> `engine.pages.openJournal`), called with the engine and awaited.

**File.** `pages/menu.js` only. Change nothing else.

**Do.**

Create `pages/menu.js` (part 1 of 3; about 160 lines in all). Import only `group`, `panel`, `label`, `list` from `./parts.js` (parts
2 and 3 add their own imports). Export:

- `openMenu(engine)`: the Start menu (mode name `'page:menu'`), following the page rules above; resolves to `undefined`.
  1. First check the entries: an entry of `menu.entries` with no `texts.menu[entry]` or no function `engine.pages[<its open name>]`
     throws an `Error` naming the entry, before anything is pushed or drawn.
  2. Draw (all in the group): `panel` at `menu.panel` with `{style: layouts.parts.card}`; `list` at `menu.list` with the entries'
     names (`texts.menu[entry]`, in the order of `menu.entries`) and `{gap: menu.gap}`; `panel` at `menu.help.panel`, card style; a
     `label` at `menu.help.at` with `texts.menu_help[entry]` of the entry under the cursor (`''` when it has none).
  3. Keys: `up` / `down` move the list's cursor (`list.move(-1)` / `list.move(1)`; it wraps) and `set` the help line to the new
     entry's. `a` opens the entry's page: destroy everything the menu drew, `await engine.pages[<open name>](engine)` (while that
     page is open its own mode is on top, so the menu gets no keys), then draw the menu again with the cursor on the same entry
     (and its help line). Keys that reach the menu while a page it opened is still open do nothing. `b` or `start` closes the menu.

**Acceptance test.** `node plans/v2-pages-a/tests/step-644.mjs` (seconds; Node, with stand-ins for the drawing layer, the input
stack, the HUD and the pages). Syntax first: `node --check pages/menu.js`.
