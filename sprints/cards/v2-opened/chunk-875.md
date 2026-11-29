# Step 875: core/story.js, `sprite_used`

Change `core/story.js` only, in `thingsOn(pack, mapId, state)`. A thing may have `sprite_used` (a sprite key like `sprite`). When the
thing is shown and its id is in `state.used` (the list `markUsed` fills when a `once` entry has run), the returned `sprite` is
`t.sprite_used` instead of `t.sprite`. Otherwise nothing changes: no `sprite_used`, or not used, gives `t.sprite` exactly as now; a
thing whose show is false still gives `sprite: null` and `solid: false`. `solid` does not depend on `sprite_used`. Update the doc
comment above `thingsOn` to say so in one line.

## Test

`node plans/v2-opened/tests/step-875.mjs` (from the build folder). Exit 0 = pass.
