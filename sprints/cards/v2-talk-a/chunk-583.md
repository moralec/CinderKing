# Step 583: systems/talk.js part 1: the conversation box, page by page (createTalk, say, open)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` is an ES
module with **named exports only** (no default export). It draws **only through the engine object** it is given (`engine.draw`,
`engine.text`, `engine.screen`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its tests can run it
in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person or screen number in code: every
position, size and colour comes from `engine.content.layouts.talk`. Errors are thrown as `Error` with a message naming the value.
Comments say why, briefly. Files from earlier cards are here: `core/` (cards V2CA to V2CE and V2WA: `textfit.js`, `clock.js`, ...),
the base (`config.js`, `gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`, `gfx/fx.js`, `input.js`; card V2BA), `systems/runner.js`.

**The drawing layer, as used here** (pages D31-D33, D35). Every part goes on the layer `'box'`. `engine.draw.box(layer, x, y, w, h,
{fill, edge, radius})` (a panel with a 1 px edge inside its size), `engine.draw.rect(layer, x, y, w, h, colour, alpha)` and
`engine.draw.image(layer, key, x, y)` draw with the **top-left corner** at `x, y` (colours are **numbers**: `0xf8f8e8`) and return a
handle with `destroy()`. `engine.text.write(layer, x, y, str, {ink})` writes one row in the 8 px font, top-left at `x, y` (`ink` a
number or a `'#rrggbb'` string), and returns a handle `{set(str), move(x, y), show(on), destroy()}`; `engine.text.width(str)` is its
width in pixels. `engine.screen.loadImage(key, url)` returns a promise, resolved when the picture can be drawn. `engine.input` is the
stack of modes: `push(mode)`, `pop(mode)`; a mode is `{name, press(action), busy()}` and only the top mode gets the presses
(`up`, `down`, `left`, `right`, `a`, `b`, `start`).

**The layout** (`engine.content.layouts.talk`, read off `ref-talk.png`; colours there are `'#rrggbb'` strings, turn them into
numbers for `draw` with `parseInt(s.slice(1), 16)`):
`box` `{x: 4, w: 312, fill, edge, radius: 4}`; `ink` (text and the face's edge); `face` `{x: 9, y: 6, back}`; `text_x` 80 (rows
beside the face), `wide_x` 12 (rows under the face or with no face), `text_y` 7, `indent` 8; `rule` `{x: 12, w: 296, gap: 3, ink}`;
`reply_x` 16; `cursor` `{x: 7, text: '▶'}`; `hint` `{y, pad, ink, back, alpha}`; `measure` (what `fitPage` reads: `rows_beside` 6, `row`
11, `reply` 14, `face` 64, `pad_top` 6, `pad_bottom` 8, `replies_max` 4, `bottom` 236, ...).

**The cast** (`engine.content.cast`, APPENDIX-A A3): `who` `'rowan'` is `cast.hero`; any other `who` is `cast.people[who]`
(`{name, short, portrait, moods}`). The name shown is `short` when there is one, else `name`. A portrait file is `portrait + '-' +
mood + '.png'` (64 x 64). A person with no `portrait` has no face.

**File.** `systems/talk.js` only. Change nothing else.

**Do.**

Create `systems/talk.js` (part 1 of 3; about 200 lines in all). It draws the conversation box and takes its keys; it never chooses
what is said and never changes the state. Import only `fitPage` from `../core/textfit.js` (`fitPage(page, measure)` takes
`{name, text, replies, face}` and returns `{rows: [{text, indent}], face, height, top, fits}`). Export:

- `createTalk(engine)`: returns `{say, open}` (later steps add `choose` and `hint` to the same object).
- `say(pages, who, mood)`: a promise, resolved when the last page is turned with A. `pages` is a list; a page is a string (the
  words of `who`) or `{text}` (narration). `who` is a cast id, `'rowan'` or `null`; `mood` a mood or `null`.
  1. An empty list resolves at once (nothing drawn, no mode pushed).
  2. Push a mode `{name: 'talk', press, busy() { return false; }}` on `engine.input`; `open()` is true from now.
  3. For each page in turn: **draw it** (below), then wait until `press('a')` comes; then destroy every handle of that page and go
     on. Other keys do nothing; an A pressed before the page is drawn does nothing.
  4. After the last page: pop the mode; `open()` is false. If anything throws on the way (an unknown person, a page that does not
     fit), destroy what is drawn, pop the mode, set `open()` false, and reject with that error.
- `open()`: `true` while the box is shown, else `false`.

**Drawing one page** (write it as an inner function: step 584 draws the replies with it too):

- The speaker: for a string page with a `who`, the cast entry (`who` not in the cast: throw `Error('unknown person: "<who>"')`).
  A `{text}` page, or a string page with `who` `null`, has **no speaker**: no name and no face.
- The face: when the speaker has a `portrait`: `moods = speaker.moods` (or `['calm']` when missing); the mood is `mood`, or
  `moods[0]` when `mood` is `null`; a mood not in `moods` throws `Error('no mood "<mood>" for "<who>"')`.
- `fit = fitPage({name, text, replies, face}, layout.measure)`: `name` the speaker's name or `null`, `text` the page's words,
  `replies` `[]` here, `face` true when there is a face. If `fit.fits` is false throw `Error('page does not fit the box: "<text>"')`.
  If `fit.face` is true, `await engine.screen.loadImage(key, url)` (any key of your own, e.g. `'face:orwyn:calm'`; `url` the
  portrait file) before drawing.
- With `top = fit.top`, `h = fit.height`, `style = {fill, edge, radius}` from `layout.box` (colours as numbers), draw in this
  order, all on `'box'`:
  1. The frame, two boxes (a 2 px edge): `box(box.x - 1, top - 1, box.w + 2, h + 2, style)` then `box(box.x, top, box.w, h, style)`.
  2. When `fit.face`: `rect(face.x - 1, top + face.y - 1, measure.face + 2, measure.face + 2, ink)`, then `rect(face.x, top +
     face.y, measure.face, measure.face, face.back)`, then `image(key, face.x, top + face.y)` (the whole portrait, its own size).
  3. Each row `i` of `fit.rows` (the name, when there is one, is row 0): `text.write('box', x, top + text_y + i * measure.row,
     row.text, {ink})`, where `x` is `text_x` when `fit.face` and `i < measure.rows_beside`, else `wide_x`; plus `indent` when
     `row.indent` is true.
- Keep every handle, so the page can be destroyed whole.

Orwyn's "How are you getting on, lad?" (calm): the box from y 157 to 236, his face at 9, 164, "Orwyn" at 80, 165 and the line at
80, 176.

**Acceptance test.** `node plans/v2-talk-a/tests/step-583.mjs` (about 10 s: Node with stand-ins, then headless Chromium with the
real drawing layer: the portrait whole at 9, top + 6, the 2 px edge, the rows where the page says, a real Space turns the page).
Syntax first: `node --check systems/talk.js`.
