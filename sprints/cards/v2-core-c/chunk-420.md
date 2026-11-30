# Step 420: core/textfit.js part 1: lay words out as rows (rows)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/textfit.js` only. Change nothing else.

**Do.**

Create `core/textfit.js` (part 1 of 2; about 130 lines in all). It lays the words of a conversation page out as rows of letters, the
way the box draws them. It never draws and imports nothing. Export for this step:

- `rows(text, cols, colsWide, besideRows)`: returns a list of rows `[{text, indent}]`.
  - `cols`: how many letters fit in a row beside the face; `colsWide`: how many fit in a row under the face (or with no face);
    `besideRows`: how many rows sit beside the face. Rows number 1, 2, 3...; while fewer than `besideRows` rows have been made, the
    next row holds `cols` letters, after that it holds `colsWide`.
  - **Sentences.** Cut the text into sentences: a sentence is a run of characters that are not `.`, `!` or `?`, then one or more of
    `.!?`, then any closing `"`, `'` or `)` (the rule is the pattern `[^.!?]+[.!?]+["')]*|[^.!?]+$`, global). Trim each piece; drop
    empty ones. A piece that starts with a lower-case letter `a-z` is joined back onto the sentence before it with one space ("On the
    house... this once." stays one sentence). If the pattern finds nothing, the whole text is one piece.
  - **Each sentence starts a new row** with `indent: false`. Put its words (split on spaces) on the row one by one: a word joins the
    row when the row is empty or when `row + " " + word` has at most `limit` letters; otherwise the row is finished and the word
    starts the next row, which is a **continuation row** with `indent: true`.
  - `limit` for a row is `cols` or `colsWide` (by its number, above), **minus 1 for a continuation row** (it is indented by one
    letter). A word longer than the limit still goes on its own row (never cut a word).
  - Empty text gives `[]`.
  - Example: `rows("Rats. Big ones, by the sound of it.", 22, 29, 4)` gives `[{text: "Rats.", indent: false}, {text: "Big ones,
    by the sound", indent: false}, {text: "of it.", indent: true}]`.

**Acceptance test.** `node plans/v2-core-c/tests/step-420.mjs` (seconds). Syntax first: `node --check core/textfit.js`.
