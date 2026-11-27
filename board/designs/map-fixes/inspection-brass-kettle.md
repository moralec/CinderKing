# Inspection: the Brass Kettle (27 Nov)

`sections/brass-kettle/` (2 x 3 sections, the room is 288 x 224 px; `quad-0-0.png`, `quad-0-1.png`). Map from
`art/machine/out/brass-kettle/r03`. Checklist as in `inspection-brindlemere.md`.

| Section | Check | What | Where (tiles) | Outcome |
|---|---|---|---|---|
| 1-0 | 3 | the cellar stairs: Retro Diffusion returned them as 16 px art drawn in 4 x 4 blocks; the old fit halved that, so each drawn pixel covered 2 map px | 15-16, 1-2 | **left**: no native source exists; regenerate the stairs at 32 px or more (machine: `run.py` piece with `"piece": "new"`) |
| 0-0 | 4 | a dark square at the right end of the bar counter | 10, 2-3 | left: part of the counter picture (counter-keeper-3), present before the keyer; repaint the counter or crop it |
| all | 1 | pink rims on kegs, stools, barrel, wall shelf; tables' purple shadow | - | **fixed**: keyed / repaired; table shadows now neutral dark |
| 0-0 | 1 | the tankard shelf on the back wall still has a few warm-pink pixels at its edge (no original kept; repaired from the old cut) | 6-7, 0-1 | left: minor; regenerate if visible in play |
| all | 3 | pieces shrunk by nearest neighbour; now box-reduced once at the same size | - | **fixed** (except the stairs above) |
| - | 6, 7 | the cellar door/stairs not under the over layer; no hanging clothes (the cloak is on a peg) | - | - |
