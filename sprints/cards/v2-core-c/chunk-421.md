# Step 421: core/textfit.js part 2: does a page fit the box (fitPage)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/textfit.js` only. Change nothing else.

**Do.**

Add to `core/textfit.js` (part 2; keep `rows`). Export:

- `fitPage(page, measure)`: `page` is `{name, text, replies, face}`: `name` the speaker shown on the first row (a string, or `null`
  for narration), `text` the words, `replies` a list of reply strings (may be empty or missing), `face` true when the speaker has a
  face picture. `measure` is the box numbers (the game passes `content.layouts.talk.measure`): `{cols_beside, cols_wide,
  rows_beside, row, reply, face, pad_top, pad_bottom, pad_replies, min_height, bottom, top_min}` (it may carry more; ignore them).
  Returns `{rows, face, height, top, fits}`.
  - **One drawing** (with the face, or without it):
    - with the face: the text rows are `rows(text, cols_beside, cols_wide, rows_beside - (name ? 1 : 0))` (the name takes one of
      the rows beside the face); without the face: `rows(text, cols_wide, cols_wide, 0)`.
    - `rows` of the result: the name first as `{text: name, indent: false}` when there is a name, then the text rows.
    - `head` = the larger of (`measure.face` when drawn with the face, else 0) and (number of rows x `measure.row`).
    - `height` = `pad_top + head + pad_bottom + n x reply + pad_replies` when there are `n` > 0 replies; with no replies it is the
      larger of `min_height` and `pad_top + head + pad_bottom`.
    - `top` = `measure.bottom - height`. The drawing fits when `top >= measure.top_min`.
  - **The answer:** draw with the face when `page.face` is true (else without it). If that fits, return it with `fits: true`. If it
    does not fit and it had the face, draw again without the face (the game drops the face): return that drawing (with
    `face: false`), and `fits` is whether that one fits. A page without a face that does not fit returns its drawing with
    `fits: false`.
  - `face` in the result is true only when the returned drawing has the face.

**Acceptance test.** `node plans/v2-core-c/tests/step-421.mjs` (seconds). Syntax first: `node --check core/textfit.js`.
