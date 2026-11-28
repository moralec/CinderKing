# Step 791: data: the reader's layout and words (data/layouts.json "book", data/texts.json "book")

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours, numbers and words come from
`engine.content.layouts.book` and `engine.content.texts.book`. Errors are thrown as `Error` with a message naming the value. Comments
say why, briefly. Every file of the game exists and is reviewed (cards V2CA to V2PP2): change only the file this step names, and keep
everything else in it as it is.

**What the author asked** (27 Nov): the open-book reader of the approved mock-up (`dev/book-mock.html`, `dev/book-mock.js`: "this
mockup is approved"), with book 1 (12 chapters, "wire it in"), a picture on the left page at the start of every chapter. The mock-up's
code is in the build (`dev/book-mock.js`): read it, it is the picture this card must match, but do not import it (it is a dev page).

**Files.** `data/layouts.json` and `data/texts.json` only.

**Do.** `plans/v2-book-reader/assets/data-791.json` has two keys:

- `"layouts.book"`: replace the value of the key `"book"` of `data/layouts.json` with it, whole (the old book layout's keys
  `panel`, `title`, `text`, `list`, `foot` ... are all gone; nothing of the old value is kept);
- `"texts.book"`: replace the value of the key `"book"` of `data/texts.json` with it, whole.

Every other key of both files stays exactly as it is, in its place. Keep each file valid JSON in its present formatting style.

What the new layout holds (all game pixels; step 795-797 read them): `colours` (names of inks: `table`, `paper`, `shade` [3],
`edge`, `edge_dark`, `ink`, `brown`, `grey`, `foot`, `sheet`, `sheet_line`, `shadow`, `gilt`, `pale`, `table_ink`),
`covers` (each book's `[cover, dark]`), `shelf` (the shelf page), `icon`, the open book (`cover`, `pages`, `page_y`, `page_h`,
`text_y`, `rows`, `gap`, `foot_y`, `margin`, `cols`, `cap_cols`, `indent`, `cap_scale`, `shade_w`, `edges`, `spine`,
`title_y`, `ornament`, `ornament_dy`, `pic`, `hint`) and the page turn (`turn_ms`, `turn_w`, `shadow_alpha`).

**Acceptance test.** `node plans/v2-book-reader/tests/step-791.mjs` (seconds).
