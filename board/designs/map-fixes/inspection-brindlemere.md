# Inspection: Brindlemere (27 Nov)

Map: `game-v2/assets/maps/brindlemere.png` + `-over.png` (from `art/machine/out/brindlemere/r05`), cut by
`python3 -I tools/maps/inspect_map.py game-v2/assets/maps/brindlemere.png game-v2/assets/maps/brindlemere-over.png` into 8 x 8
sections of 160 x 120 px (`sections/brindlemere/<col>-<row>.png`, 3x; tile ranges in `sections.json`). Read as 16 quads
(`quad-<c>-<r>.png`, 2 x 2 sections each, cut once). Checklist: 1 magenta/purple, 2 cut off or erased, 3 pixels bigger than the
world's, 4 floating/misaligned, 5 seams, 6 hidden under the over layer, 7 looks like hanging clothes.

## First pass (the map as exported from r04 + the new keyer, before the last fixes)

| Quad (tiles) | Check | What | Where (tiles) | Outcome |
|---|---|---|---|---|
| all woods | 1 | one bright magenta pixel left inside every beech and oak canopy (the old cut's speck, not reached from the outside) | every tree | **fixed**: `keyer.repair(..., specks=True)` on both trees, r05 rebuilt |
| 0-1, 0-2, 0-3, 1-3, 2-3, 3-1, 3-3 | 5 | the undergrowth strips on the map's border cells (a 44 x 16 crop of the oak canopy) end in straight cut lines: hard horizontal seams down the side woods and along the bottom | x 0-2 and 61-63, y 42-43 | **fixed**: the strip is masked to an ellipse in `r05/scripts/rekey.py`; re-inspected, no straight edges left |
| 1-2 (16-33, 24-37) | 6 | Orwyn's oak shield (spot `reeds` 29,29) sat under the reed clump's tops in the over layer | 29,29 | **fixed**: spot moved to 28,30 in `tools/maps/places/brindlemere.json` (no over pixel there); `shield-visible.png` |
| 0-2 (0-17, 24-37) | 4 | the woodpile by Hollis's hut hangs over the west road's edge (44 px picture in its 3-tile footprint at 3,33) | 3-5, 33 | left: a layout matter (mkplan L6 anchor), not art |
| 1-3 (16-33, 36-43) | 4 | the watermill's own water under the wheel stops about 2 px short of the stream | 26-27, 39 | left: the watermill picture vs the stream's cells (painting) |
| 2-1 (32-49, 12-25) | 4 | Fenn's doorstep is a dark outlined box (the store painting's step, outline drawn round it by the pixelate step) | 47, 19-20 | left: repaint the store's step (paint_vector) |
| 1-1 (16-33, 12-25) | 7 | Orwyn's cottage: two grey "fishing nets hung to dry" on the front wall; at 1x they read as hides or hanging cloth | 16-17, 17-18 | left for the author: the vector spec asks for the nets; drop them from `vectors/orwyn-cottage.json` and repaint if he reads them as washing |
| 3-3 (48-63, 36-43) | 2 | the waystation ruin's right half has no roof | 53-59, 35-40 | not a cut: the painting is roofless by design (`vectors/waystation-ruin.json`: "roofless walls ... one broken gable"); keyed again from the painting, it loses no pixel |
| 3-3 | 4 | the ruin's dirt path is a short stub ending in grass | 53-55, 41 | left: L3 path to the access cell only (mkplan) |
| 2-1 | 1 | the Kettle's cart: its wheels are dark red | 36-38, 19-20 | kept: red-painted wheels in Retro Diffusion's drawing (not a fringe: inside the wheel, not touching the outside) |
| 0-0, 1-0, 2-0, 3-0 | - | top woods: trees cut by the map's top edge | y 0-1 | by design (the woods run off the map) |
| all | 3 | no piece measures above 1.0 any more (pixsize.py); bench and signpost read 1.4 on the run-length measure only because they are flat planks (block test 1, native Retro Diffusion pictures) | - | - |

No washing line anywhere (the clothesline piece is not placed). No door hidden: all 11 doors are below their roofs, outside the over layer.

## Re-inspection after the fixes

Sections regenerated from the final export. Woods edges (0-1, 0-2, 0-3, 1-3, 2-3, 3-1, 3-3): rounded strips, no seams, no pink
pixels. Trees: no fringe, shadows dark and neutral. Shield cell 28,30: no over-layer pixel, shield drawn in game
(`shield-visible.png`). Remaining items: the "left" rows above.
