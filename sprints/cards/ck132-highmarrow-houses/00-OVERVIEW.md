# Card run CK132 (Highmarrow V2.1): the houses repainted to match the wall and the keep

Highmarrow is on its 64 x 48 map since CK75 (V2.0), drawn from `assets/paint/highmarrow.png` and `assets/paint/highmarrow-over.png`.
The author approved new pictures for it (26 Nov, r14: "That works nicely"): the same town on the same grid, with the rows of houses
repainted in the wall's cream limestone and grey slate. **One card**, **light** (no gate chunk), from the build of the run before.
**Only two pictures change**: no code, no data, no grid.

| step | what the player gets | kind of step |
|---|---|---|
| 354 | in Highmarrow the houses are drawn in limestone and grey slate, like the wall and the keep; every road, door and person is where it was | **copies** (two pictures replaced) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck132-highmarrow-houses/tests/chunk-354.mjs` in the game folder (3 to 5 min). The test
checks the copies, then plays: up from Thornwood into the town and into the Loremistress's tower, with the arrow keys and A. A FAIL line
says what a player could not see or do. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold. **Touch only the two files the step names.**
- **The pictures are copied, never redrawn or edited.** `data/paint.json`, `data/highmarrow.json` and `js/highmarrow.js` do not change:
  the new pictures have the same names, the same size (1024 x 768) and the same grid.
