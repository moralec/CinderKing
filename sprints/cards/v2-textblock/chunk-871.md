# Step 871: pages/parts.js, textBlock: a heading with its rule, and wrapped text

Change `pages/parts.js` only. Add a named export (the others stay as they are):

```js
textBlock(engine, rect, heading, text, opts) -> { rows, cut, destroy() }
```

`rect` is `[x, y, w, h]`. `opts` (may be missing) has `layer` (default `'page'`), `gap` (the height of a row, default
`engine.content.layouts.parts.row`), `char` (the width of a letter, default 8) and `style`, `{heading, rule, ink}`, three colours as
`'#rrggbb'`; a missing one is `engine.content.layouts.parts.ink`.

1. The heading: `engine.text.write(layer, x, y, heading, { ink: style.heading, right: false })`.
2. The rule under it: `engine.draw.rect(layer, x, y + gap - 2, w, 1, hexToNum(style.rule), 1)`.
3. The text, in rows of at most `cols = Math.floor(w / char)` letters, the first row at `y + gap + 2` and each next one `gap` lower,
   each written with `engine.text.write(layer, x, rowY, row, { ink: style.ink, right: false })`.
   - Rows are filled word by word: a word goes on the row when the row with it is at most `cols` letters (words are separated by
     one space); otherwise it starts the next row. A single word longer than `cols` is cut into pieces of `cols` letters.
   - A `\n` in the text ends the row there. Two `\n` in a row leave an empty row: it counts as a row but nothing is written.
   - The rows that fit: `max = Math.floor((h - gap - 2) / gap)`. When there are more rows than `max`, only the first `max` are
     written and the last of them ends with `...`: its text cut to at most `cols - 3` letters (trailing spaces removed), then `...`.
4. Return `rows` (the number of rows shown, empty rows included), `cut` (true when rows were left out) and `destroy()`, which
   destroys every handle it made.

A missing or empty `text` draws the heading and the rule only (`rows` 0).

## Test

`node plans/v2-textblock/tests/step-871.mjs` (from the build folder). Exit 0 = pass.
