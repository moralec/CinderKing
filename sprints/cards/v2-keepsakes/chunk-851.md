# Step 851: pages/items.js, the keepsake count in the box

Change `pages/items.js` only. Touch no other file.

The Items page's box has three lines (`lines[0..2]`); `writeBox()` sets them to `T.look`, `''`, `''`. On the Items page (NOT the
Gear page: the page knows which by `onlyGear`), when the bag holds at least one keepsake, the second line must show the count of
keepsakes found:

- `all` = how many items of `engine.content.items` (an object id -> item) have `kind === 'keepsake'`;
- `n` = how many different ids in `state.bag` are items of kind `'keepsake'`;
- if `!onlyGear && n > 0`: `lines[1].set(T.keepsakes.replace('{n}', n).replace('{all}', all))`, else `lines[1].set('')`.

`T` is `engine.content.texts.items`; `T.keepsakes` is in `data/texts.json` under "items" ("Keepsakes {n}/{all}"). Do this inside `writeBox()` (it is called when the page opens and when
the box goes back to the keys), so the count stays while the cursor moves. Change nothing else: the other two lines, the rows, the
pictures and the card stay as they are. (The keepsakes already come last in the list: `core/bag.js` rows, step 850.)

## Test

`node plans/v2-keepsakes/tests/step-851.mjs` (from the build folder). Exit 0 = pass.
