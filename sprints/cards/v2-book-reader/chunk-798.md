# Step 798: test/data-check.mjs: the books section checks the new shape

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

**File.** `test/data-check.mjs` only (the build's data check, written by Claude; given here whole).

**Do.** Make `test/data-check.mjs` exactly the file `plans/v2-book-reader/assets/data-check-798.mjs` (copy its text, change
nothing). Its books section now checks the reader's shape: each book lays out (`core/bookpages.js` `paginate`), has its cover
colours, its blurb fits the shelf, every chapter has a title and paragraphs, every picture is there at the size the data says and fits
the frame, the bookshelf opens books the pack has, and `data/books.json` is the pack's books; it prints `books checked: <n>`.

**Acceptance test.** `node plans/v2-book-reader/tests/step-798.mjs` (about a minute: the check on the build, then on copies of it
with one thing broken each).
