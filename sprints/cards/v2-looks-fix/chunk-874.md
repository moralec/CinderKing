# Step 874: systems/talk.js, a layout with no `talk.game`

Change `systems/talk.js` only, in `drawPage`. When the page has no speaker but `layout.game` is missing (`G` is null), the rows must
be drawn exactly as a page with a speaker's rows are drawn (one `engine.text.write` per row, the layout's `ink`, brackets left as
they are), not through the game look. Today the rows' block tests `if (isGame)` and then reads `G.ink`, which throws when `G` is
null: test `isGame && G` there instead (the same test the box, the rule and the replies already use). Nothing else changes.

## Test

`node plans/v2-looks-fix/tests/step-874.mjs` (from the build folder). Exit 0 = pass.
