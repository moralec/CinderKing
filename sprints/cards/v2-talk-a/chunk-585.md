# Step 585: systems/talk.js part 3: a hint over the map (hint)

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

Add to the object `createTalk(engine)` returns (part 3; keep `say`, `choose` and `open`):

- `hint(text, ms)`: a short line over the map with no box ("It fits. Almost."), gone after a moment. A promise, resolved when the
  line is gone. `ms` is how long it stays; left out (or `null`), `engine.config.HINT_MS`.
  - `w = engine.text.width(text)`, `x = Math.floor((engine.config.SCREEN.W - w) / 2)` (centred across the screen), `y = hint.y`.
  - First its back: `rect('box', x - hint.pad, y - hint.pad, w + 2 * hint.pad, engine.config.FONT.size + 2 * hint.pad, hint.back,
    hint.alpha)` (the back colour as a number); then `text.write('box', x, y, text, {ink: hint.ink})`.
  - Wait `await engine.clock.after(ms)` (the game's clock, never `setTimeout`), then destroy both and resolve.
  - It takes no keys (no mode is pushed) and does not change `open()`; a hint while the box is open leaves the box as it is.

**Acceptance test.** `node plans/v2-talk-a/tests/step-585.mjs` (seconds: Node with a clock the test moves by hand, then headless
Chromium with the real clock). Syntax first: `node --check systems/talk.js`.
