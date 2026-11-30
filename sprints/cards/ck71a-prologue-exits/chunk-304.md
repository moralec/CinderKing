# Step 304: Rowan turns back toward the town

Feature: **world** (one file)

**The change.** The author: "Rowan steps back." At a closed exit Rowan turns away from the road and faces the town while its line is
read (walking right into the east exit, he faces left).

**Files.** `js/closed.js`.

**Provides (exact names).** `Closed.BACK = { up: 'down', down: 'up', left: 'right', right: 'left' }`.

**Do.**
1. Add `BACK: { up: 'down', down: 'up', left: 'right', right: 'left' }` to the object `Closed`.
2. In the `Ctl.step` wrap of step 303, change `G.facing = dir` to `G.facing = Closed.BACK[dir]` (keep the `showFacing()` call after it).
   Nothing else.

**Contract.** At each of the four closed exits the line shows, Rowan stays on his tile, and he faces the opposite of the arrow
pressed (`G.facing`); after A closes the line he still faces the town.

**Acceptance test.** `node plans/ck71a-prologue-exits/tests/chunk-304.mjs` (about 4 min).
