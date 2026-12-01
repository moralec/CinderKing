# R5 design, review 1: cross-checked against R3 and R4

1 Dec 2026. R5 had no separate cold review. Its review is the cross-check its drafter made against the R3 and R4 drafts, recorded
here as findings X1-X5. A fresh reviewer reads R5's content when it is built (docs/designs/second-refactor/PLAN.md, stage 8).

| # | Severity | Finding | Fix |
|---|---|---|---|
| X1 | blocker | R4a (draft 1) breaks `lift.sample.play`, which finds the chest by `open: loot` in its `says` | R4 draft 2: containers expanded by the compiler, `says` unchanged byte for byte |
| X2 | should-fix | R4b must say the compiler copies `face`/`walk` from `staging.places`, and its check (`emit_engine.py:2502`) must accept them | R4 draft 2, D9 |
| X3 | should-fix | R4b D9 had Wren wandering in the yard, but her only place is the hall | R4 draft 2, D10: no wanderer in any game |
| X4 | should-fix | R3 step 5 hand-edited `sample-hall.tmj`, which `board/designs/sample-coast/write_tmj.py` generates; a rerun would undo it | R3 draft 2, D7: `write_tmj.py` learns the properties |
| X5 | nit | `write_tmj.py` hard-codes `game-v2/test/sample-game`, which R1b moves | whichever of R1b and R5 lands second updates it (R1b lands last, so R1b) |
