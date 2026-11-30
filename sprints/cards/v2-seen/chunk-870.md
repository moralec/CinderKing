# Step 870: pages/reader.js and systems/battle.js, a chapter read and a fight ended are recorded

Change `pages/reader.js` and `systems/battle.js` only.

Both files add a record the same way: a small function in each file,

```js
function markSeen(state, id) {
  if (!state.seen.ids) state.seen.ids = [];
  if (!state.seen.ids.includes(id)) state.seen.ids.push(id);
}
```

1. `pages/reader.js`, `drawBook(turn, spread)`: when it draws a spread that is not turning (`turn` is not set), for each of the two
   pages on screen, `pages[page]` and `pages[page + 1]`: when the page exists, its `ch` is not `null`, and it is the last page of its
   chapter (the next page does not exist or has a different `ch`), call `markSeen(engine.state, 'book:' + bookId + '.' + (ch + 1))`.
   (Chapters are counted from 1: `book:book-hearth.1` is the Hearth Book's first chapter.)
2. `systems/battle.js`: `fight(foeId, opts)` keeps `opts.id` when given. At the start of `close()`, call
   `markSeen(engine.state, 'fight:' + (opts.id || foeId))` for the fight that is closing. Every ending closes the same way (won, lost,
   fled, the test hook's win), so each is recorded.

Nothing else changes; nothing reads `seen.ids` in the game.

## Test

`node plans/v2-seen/tests/step-870.mjs` (from the build folder; real game in headless Chromium). Exit 0 = pass.
