# Step 790: data: book 1's 12 chapters in the reader's new shape, and the bookshelf opens the shelf (data/books.json, data/story/P.json)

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

**Files.** `data/books.json` and `data/story/P.json` only. Both are made by the story compiler (`tools/story/compile.py P --emit
engine`, Python, outside this build) and are given here whole.

**Do.** Make `data/books.json` exactly the file `plans/v2-book-reader/assets/books-790.json`, and `data/story/P.json` exactly the
file `plans/v2-book-reader/assets/P-790.json` (byte for byte: copy each asset's text, change nothing). What changed in them:

- every chapter of the three books is `{title, paras: [paragraph, ...]}` (it was `{title, pages}`); book 1, *A Child's History of
  Aldermoor*, has its 12 approved chapters, each with `pic`: `{src: "assets/books/<slug>.png", w, h}` (the pictures are already in
  `assets/books/`);
- the bookshelf of Rowan's house (`things`, id `bookshelf`) says `[{"do": [{"open": "book", "with": {"shelf": ["book-aldermoor",
  "book-wardens-greenway", "book-hearth"]}}]}]`: the reader's own shelf page picks the book (steps 795-797), no "Which book?" box.

The reader of today cannot read the new shape; steps 795-797 rewrite it. Nothing else changes.

**Acceptance test.** `node plans/v2-book-reader/tests/step-790.mjs` (about a minute: it also runs the compiler and its tests and
checks they write these same two files).
