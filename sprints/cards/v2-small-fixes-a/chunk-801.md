# Step 801: core/textfit.js: rows are flush unless asked to hang (pages); the talk box still hangs

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2JF): change only the file this step names, and keep everything else in it as it is.

**The bug** (the author's screenshot `plans/v2-small-fixes-a/assets/book-reader.png`): in the book reader the blurb "A small
schoolbook with a cracked spine." wraps, and its second row "spine." starts one letter in. The cause is shared: `rows(text, cols,
colsWide, besideRows)` in `core/textfit.js` lays rows out the way the **talk box** wants them (each sentence starts a row; a long
sentence goes on in rows marked `indent: true`, each one letter shorter), and every page that wraps text calls the same `rows(text,
cols, cols, 0)` and moves a row marked `indent` right by its layout's `indent` (8 px). Pages want flush rows; the talk box wants its
hanging rows (they are checked against `tools/story/fit.py`'s golden pages). So `rows` gets a fifth argument.

**The file today** (`core/textfit.js`, D6): `rows(text, cols, colsWide, besideRows)` returns `[{text, indent}]`: blank text gives
`[]`; the text is cut into sentences (`/[^.!?]+[.!?]+["')]*|[^.!?]+$/g`, or the whole text as one piece when that finds nothing), a
piece starting with a lower-case letter joins the sentence before it; each sentence starts a new row; rows are numbered from 1 over
the whole text: rows 1..`besideRows` hold `cols` letters, later rows `colsWide`; a row that goes on a sentence (not its first row)
is `indent: true` and holds one letter less. `fitPage(page, measure)` calls `rows(text, cols, colsWide, besideRows)` and puts the
name row first.

**File.** `core/textfit.js` only. Keep `fitPage` as it is apart from the one call below. It imports nothing.

**Do.**

1. `rows(text, cols, colsWide, besideRows, hang = false)`: a fifth argument `hang`.
   - `hang` **false** (the default, every page): every row is `indent: false` and holds the whole width of its row number (`cols`
     for rows 1..`besideRows`, `colsWide` after), the following rows of a sentence included. Everything else stays: each sentence
     starts a row, the sentence pattern, joining a lower-case piece, blank text `[]`, a word longer than the row sits alone on its row.
   - `hang` **true**: exactly what `rows` returns today (following rows `indent: true` and one letter shorter).
2. `fitPage`: its call becomes `rows(text, cols, colsWide, besideRows, true)`, so the talk box's rows, heights and tops do not change.

Examples: `rows('A small schoolbook with a cracked spine.', 34, 34, 0)` is `[{text: 'A small schoolbook with a cracked', indent:
false}, {text: 'spine.', indent: false}]`; with `true` the second is `{text: 'spine.', indent: true}`. `rows('Aaaa bbbb cccc ddd.', 9,
9, 0)` is `['Aaaa bbbb', 'cccc ddd.']` (both flush; the second holds 9); with `true` `['Aaaa bbbb', 'cccc' (indent), 'ddd.' (indent)]`.
`rows('Aaaa bbbb cccc ddddddd ee.', 9, 12, 1)` is `['Aaaa bbbb', 'cccc ddddddd', 'ee.']`, all flush.

Do not change the pages: they keep adding their indent to a row marked `indent`, which is now never set for them.

**Acceptance test.** `node plans/v2-small-fixes-a/tests/step-801.mjs` (seconds; it also runs `node test/data-check.mjs`: every book
page, blurb and chronicle page still fits). Syntax first: `node --check core/textfit.js`.
