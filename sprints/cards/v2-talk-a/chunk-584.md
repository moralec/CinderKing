# Step 584: systems/talk.js part 2: Rowan's replies with a cursor (choose)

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

Add to the object `createTalk(engine)` returns (part 2; keep `say` and `open` of part 1):

- `choose(ask, replies, who, mood)`: a promise of the **index** of the reply picked. `ask` is a page (a string of `who`'s, or
  `{text}`) or `null` (only the replies); `replies` a list of strings; `who` and `mood` as in `say` (the speaker of `ask`).
  1. `replies` empty: throw `Error('no replies to choose from')`; more than `measure.replies_max`: throw
     `Error('too many replies: <n>')`.
  2. Push a mode `{name: 'talk', press, busy() { return false; }}`; `open()` is true.
  3. Draw `ask` with part 1's page drawing, but give `fitPage` the `replies` (so the box is tall enough) and, after the rows, draw:
     - with `head = max(fit.face ? measure.face : 0, fit.rows.length * measure.row)`: the rule
       `rect(rule.x, top + measure.pad_top + head + rule.gap, rule.w, 1, rule.ink)`;
     - reply `i` at `text.write('box', reply_x, y(i), replies[i], {ink})`, where `y(i) = top + measure.pad_top + head +
       measure.pad_bottom + i * measure.reply`;
     - the cursor: `text.write('box', cursor.x, y(0), cursor.text, {ink})`, on the first reply.
     `ask` `null` is a page with no speaker and no words (`text` `''`: no rows, `head` 0).
  4. Keys: `down` moves the cursor to the next reply, from the last back to the first; `up` to the one before, from the first to
     the last (move the cursor's handle to `cursor.x, y(i)`). `a` picks the reply the cursor is on; `b` picks the **last** reply
     (the way to leave). Other keys do nothing. A key before the box is drawn does nothing.
  5. When one is picked: destroy everything drawn, pop the mode, `open()` false, resolve with the index (0 is the first reply).
     On an error: the same clean-up, and reject.
- `say` or `choose` while the box is already open throws `Error('the talk box is already open')`.

Orwyn's "How are you getting on, lad?" with three replies is exactly `ref-talk.png`: the box from y 113 to 236, the rule at y 187,
the replies at y 192, 206 and 220.

**Acceptance test.** `node plans/v2-talk-a/tests/step-584.mjs` (about 10 s: Node with stand-ins, then headless Chromium: the box
against `ref-talk.png` pixel by pixel but the letters, real ArrowDown, Space and Escape). Syntax first: `node --check systems/talk.js`.
