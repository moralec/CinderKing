# Card V2CT: the Controls page (step 910)

The author, 30 Nov, on the title's Controls page (a plain table): "we need to make that controls page nicer"; "lets use the circular
A and B buttons like in the prologue" (the cream disc by the cover's "Continue..."); on the mock-up
(https://claude.ai/artifact/7Y4ucEkz2GfYDabpvyM4jm): "The design of the control panel is good".

| step | file | what |
|---|---|---|
| 910 | `pages/controls.js` (new), `pages/title.js` | `openControls(engine)`: the cover's frame (veil, ribbon, heading, rule), one row per button (its cream sign: a disc, a pill or the d-pad's cross; what it does; its keys as caps, keyboard then pad), "(B) Back" in the corner; the title's Controls opens it |

All words are `texts.controls_page`, all places `layouts.controls` (assets/controls.json); a new control is one more row.
`assets/controls-game.png` is the reference drawn in the real game.

**After landing (Claude):** the data goes into data/layouts.json and data/texts.json; the old `texts.controls` table is deleted
(openCredits keeps the credits).

**Test:** `tests/step-910.mjs` (the real game from the title, headless). It FAILS on the current tree and PASSES with the
reference (`controls.js.ref`, `title.diff`).
