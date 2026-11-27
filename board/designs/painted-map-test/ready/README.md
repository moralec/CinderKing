# Brindlemere painted, ready for the game (27 Nov)

The author on w1, 27 Nov: "This is so much better omg." This is w1 made ready to replace the current map. **Nothing in `game-v2`
changed** and nothing was committed. It goes in only after the author has looked.

![map](brindlemere-painted-1x.png)

| File | What it shows |
|---|---|
| `brindlemere-painted-1x.png` | The patched map at game size, 1024 x 704. |
| `patch-sheep-3x.png`, `patch-stream-3x.png`, `patch-bench-3x.png` | The three patches, before and after, at 3x. |
| `walk-grid-2x.png` | The new walk grid on the painting at 2x. Red is solid, blue water, yellow a door, green a door's out cell, cyan an exit, orange the gate's block, white dots the story's spots. Wheat zones are outlined in yellow. |
| `in-game-*.png` | The trial copy of the game in headless Chrome: `pond`, `chapel`, `rowan-door` and `east-gate`. Also `behind-tree` (Rowan at 7,23, hidden under the magpie tree's crown) and `reeds-spot` (Rowan on the shield's cell). |

## Cost

Three Gemini 3.1 Flash Image calls at 1K, one per patch: **$0.206** in all (`art/machine/out/brindlemere/p01-painted/cost.jsonl`).
w1 itself cost $0.154 earlier. Nothing was painted by hand.

## 1. The three patches

Gemini has no mask input, so each patch was a masked repaint in two machine steps (`p01-painted/scripts/patch_w1.py`):

1. A crop of w1's 4K painting around the flaw was repainted in one call. The call used w1's model and w1's style anchor (the v3
   painted section) and named the one change.
2. The reply was scaled onto the crop and lined up by the best shift (0 to 7 px at 4K). Only a feathered mask box around the flaw
   was composited back into the 4K picture.

The 4K picture was then reduced once, the same way as w1. At game size, every pixel outside the patched cells is w1's own pixel.

**Checked:** 9,670 pixels changed, all inside the patched cells. **0 changed outside.** The map keeps w1's 128 colours.

- **The sheep** (cells 47..52 x 30..32) is gone. The garden's bottom wall now runs unbroken; the whole wall was repainted so that
  its courses line up.
- **The waterfall** (cells 26..29 x 34..40) is gone. The stream now flows flat and calm from the pond to the south edge. The wheel
  and the mill are untouched.
- **Orwyn's bench** (cells 7..10 x 25..27) is back at cells 8..9, row 26. It is a plain two-plank wooden bench, the same place and
  size as on the current map. The spot `pond-bench` at 10,26 stands beside it, on the pond side.

## 2. The marks

The marks are made by `art/machine/mark_area.py`, which is `mark_room.py`'s approach extended to an outdoor area. The marks
themselves are in `art/machine/areas/brindlemere-painted.json`. The places file is the new
`tools/maps/places/brindlemere-painted.json`; `brindlemere.json` was not touched.

**Water** comes from the painting's own blue: 148 water cells, against 184 on the current grid. The pond's north shore came in by
1-2 cells, as the whole-map test found.

**Solid cells:**
- **Every building's whole picture**, roofs, chimneys and the chapel spire included, except its door cell. That covers the barn,
  Maren's, the beekeeper's, Orwyn's, the chapel, the Kettle, Fenn's, Rowan's, Hollis's, the watermill and the ruin. The well and
  the gate's wall and posts are solid too.
- **Tree trunks**, plus the edge woods.
- **Reeds:** the four big clumps are solid, and so are six small tufts on the shore. They draw on the ground and are never in the
  over layer, so a plant cannot hide Rowan.
- **Smaller pieces:** the garden's bed and planter, Fenn's crates and the bottom row.

**Opened:** the crowns of four trees that the old grid had solid, so Rowan walks behind them. Their trunks stay solid: the magpie
tree, the two tall trees east of Fenn's and east of the garden, and the south-west tree.

**Changes from the current grid:** 235 walk cells became solid, 25 solid cells became walk, 25 water cells became solid (mostly
reed clumps on the old water line), and 11 water cells became walk (the new shore).

**Unchanged:**
- All 11 doors are on the same cells, with the same out cells.
- The exits (west, north, south and east), the `east-gate` block at 57..58,11 and both `wheat` zones are the same.
- **Every spot keeps its name and its cell; none moved:** `maren-door` 7,18, `pond-bench` 10,26, `reeds` 28,30, `north-grass`
  30,15, `magpie-nest` 5,22 and `rowan-gate` 43,35.
- Every spot is on a walkable cell that Rowan can reach, and no over-layer pixel falls on any of them. The shield at `reeds` lies
  on the bank just south of the east reed clump.

**Checks** (`mark_area.py`):
- Every door can be reached from every exit.
- With the gate shut, the east exit is cut off.

## 3. The over layer

The current over layer (`r05/over.png`) is used as a stencil to cut roofs, treetops, the spire and the gate's top out of the painting
itself. The buildings and trees did not move, so the stencil sits on the painting's edges. The four reed clumps were taken out of
the stencil.

**Left as it is:** about a 6 x 13 px strip where the south-west reed clump runs under a tree crown, at cell 13, row 35. It stays in
the over layer with the crown.

## 4. Inspection

`tools/maps/inspect_map.py` was run with the over layer (sections in `board/designs/map-fixes/sections/brindlemere-painted/`). It
found:
- no purple;
- no cut or half-erased pieces, and no seams at the three patches;
- nothing floating;
- no open cell inside a building.

There was nothing to fix through the machine. The door-to-person lane is a room rule only, so it was not applied here.

**One thing for your eye:** Orwyn's cottage wall has a fishing net and a rod hanging beside the door (cell 17, rows 18..19). The
current map has the same net. It is not clothing, but it is cloth-like. Say if it should go. That would be one more ~$0.07 patch.

## 5. Trial in the game

The map was exported with `tools/maps/export_tmj.py` into the scratchpad only. It was then swapped into a temporary copy of
`game-v2`.

**Results:**
- `data-check`: all good.
- `node tests/run.mjs --v2 --only v2.walk,v2.doors,v2.hud,v2.talk,story.play`: **5 pass, 0 fail.**
- **story.play.P: all 36 steps.**

## What differs from the current map, in a line each

- **The look:** the whole village is one painting.
- **No animals:** the current map has a cow, sheep, ducks, hens, a cat and a dog. In the painted map, animals are left for moving
  pieces.
- **The pond's north shore** is 1-2 cells further in.
- **The inner grass tongue** by the mill is reeds on a grass island.
- **Solid cells:** buildings are solid over their whole picture, so Rowan can no longer walk on the chapel roof. Reeds are solid.
  Four tree crowns are now walk-behind.
- **The over picture** is cut from the painting instead of from the old pieces, and has no reeds.

## To put it in (after the author's look)

```
python3 -I tools/maps/export_tmj.py art/machine/out/brindlemere/p01-painted --places tools/maps/places/brindlemere-painted.json --out game-v2
```

Then rename the places file over `brindlemere.json` (or keep both), add a PROVENANCE row, and run the full suite.
