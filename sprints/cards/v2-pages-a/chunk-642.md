# Step 642: pages/title.js part 1: the title page (openTitle)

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

**The title the author approved** (board/designs/screen-320/title.png, copied as `plans/v2-pages-a/assets/title.png`): the box art,
160x240, at the left of a dark screen; on the right a tagline in three centred rows, then the entries with a cursor. Its numbers are
`engine.content.layouts.title`:

```
{"back": "#101018", "art": {"icon": "ui:title", "at": [0, 0]},
 "tagline": {"x": 240, "y": 24, "row": 12, "ink": "#c8c8b8"},
 "list": {"x": 204, "y": 96, "row": 12, "ink": "#a2a29b"},
 "sparks": {"count": 12, "area": [8, 40, 144, 180], "size": 2, "ink": "#f8a040", "speed": 12, "every": 50}}
```

The words are `engine.content.texts.title`: `{new: 'New game', continue: 'Continue', credits: 'Credits', tagline: ['A tale', 'of',
'Aldermoor']}`. Whether there is a save: `hasSave(engine.storage)` of `core/store.js` (`engine.storage` is the storage object).

**File.** `pages/title.js` only. Change nothing else.

**Do.**

Create `pages/title.js` (part 1 of 2; about 100 lines in all). Import only `group`, `label`, `icon` from `./parts.js` and `hasSave`
from `../core/store.js`. Export:

- `openTitle(engine)`: the title page (mode name `'title'`), resolving to `'new'` or `'continue'`. It follows the page rules above
  (push the mode and hide the HUD first; one group; on closing pop the mode and show the HUD again only if the walking mode is then
  on top). It draws, in this order:
  1. The back: `engine.draw.rect('page', 0, 0, SCREEN.W, SCREEN.H, <back as a number>, 1)`.
  2. The art: `icon(engine, art.at, art.icon)` (await it).
  3. The tagline: each row `i` of `texts.title.tagline` with `label` at `[tagline.x - Math.floor(engine.text.width(row) / 2),
     tagline.y + i * tagline.row]`, ink `tagline.ink` (so it is centred on `tagline.x`).
  4. The entries: `['continue', 'new', 'credits']` when `hasSave(engine.storage)`, else `['new', 'credits']`; the cursor starts on
     the first. Entry `i` is a `label` at `[list.x, list.y + i * list.row]`, ink `list.ink`, its text `layouts.parts.cursor` (`'>'`)
     plus the entry's word for the entry under the cursor, `layouts.parts.blank` (`' '`) plus the word for the others.
  5. The sparks (something on the title moves, as the author's title must): `sparks.count` small squares, each
     `engine.draw.rect('page', x, y, sparks.size, sparks.size, <sparks.ink as a number>, 1)`, rising over the art. With `t` the
     milliseconds since the page opened (`engine.clock.now()` minus its value at opening) and `[ax, ay, aw, ah] = sparks.area`,
     spark `i` is at `x = ax + (i * 37) % aw`, `y = ay + ah - size - Math.floor(d)`, where
     `d = (t * sparks.speed / 1000 + i * (ah - size) / sparks.count) % (ah - size)`. While the page is open, every `sparks.every`
     ms (`await engine.clock.after(sparks.every)`; never `setTimeout`) move each spark (`handle.move(x, y)`) to its place for the
     time now. The loop stops when the page closes.
- Keys (the mode's `press`): `up` / `down` move the cursor one entry, wrapping from the last to the first and back, and write the
  entries again (`set` on their labels). `a` or `start` picks the entry under the cursor: `'new'` or `'continue'` closes the page
  and resolves to that word; `'credits'` opens the credits through the engine, `await engine.pages.openCredits(engine)`, and when
  they close the title is still there with the cursor where it was (keys pressed while the credits are open are not the title's).
  `b`, `left`, `right` do nothing.

**Acceptance test.** `node plans/v2-pages-a/tests/step-642.mjs` (seconds; Node, with stand-ins for the drawing layer (text 6 px a
letter), the input stack, the HUD, a storage object and a clock moved by hand). Syntax first: `node --check pages/title.js`.
