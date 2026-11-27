# Whole-map test: all of Brindlemere painted in ONE 4K picture (27 Nov)

The author, 27 Nov, after the pond-section test: "One picture potentially in 4K could be used for the entire map, no?" **Yes, it
works.** This is a test for the author's eyes only: nothing in `game-v2` changed and nothing was committed.

![side by side](side-by-side-1x.png)

| File | What it shows |
|---|---|
| `side-by-side-1x.png` | The current map (ground + over) beside both paintings, at game size (1024 x 704). |
| `crops-3x.png` | The pond, the chapel, Rowan's house and the east gate at 3x: current, w1, w2. |
| `doors-4x.png` | All 11 doors at 4x, each with 5 x 5 cells round it. The yellow box is the door cell. |
| `walk-grid-w1-2x.png`, `walk-grid-w2-2x.png` | The **current** walk grid on each painting: red solid, blue water, yellow doors, white spots. Magenta boxes are the cells counted as a meaningful change. |
| `measure.json` | Those cells, listed by kind. |

## Resolution and cost

- **4K was available and used.** The model is Gemini 3.1 Flash Image through OpenRouter; `image_config.image_size: "4K"` is
  honoured. Each call returned **5056 x 3392** at 3:2, which is 2520 image tokens.
- **Aspect.** 3:2 is the offered ratio closest to 64:44. The plan was padded to 66 x 44 tiles with one mirrored tile column on each
  side. After the call that pad was cropped off, leaving 4902 x 3392.
- **Reduction.** The picture was reduced once to 1024 x 704 the way the rooms were (`paint_room.reduce`: one box reduction, the
  map's own 128 colours, no dither).
- **Cost.** 2 calls, **$0.309** in all: w1 $0.1544, w2 $0.1545 (`runs/*/cost.jsonl`). Each call took about 33 s.

## The recipe

`paint_whole.py <run>` sends five images:

1. The current whole map (ground + over), padded, at 4x.
2. The v3 section as it was painted, `runs/v3/painted.png` (the outdoor style anchor).
3. Kettle p04 at 4x (an approved painted room).
4. Rowan p03 at 4x (an approved painted room).
5. The box cover.

The prompt is v3's widened to the whole village (each run's full prompt is in `prompt.txt`). It asks for:

- every building's style kept as it is: Cotswold honey stone with thatch or slate, and never half-timbered;
- the roads soft-edged but on the same course;
- the pond's shape kept;
- no reflections of buildings in the water;
- no washing lines or hanging cloth, no people and no animals.

**w2** adds three things after w1: no sheep, a flat stream with no waterfall, and a strict, stepped pond shore.

## The two runs

| | w1 (recommended) | w2 |
|---|---|---|
| Buildings, doors, roads, trees, walls | All in place | All in place |
| Wheat fields | Kept | **Lost.** Both fields are painted as plain grass (135 walk cells; the `wheat` zones are in the story) |
| Pond | North shore comes in about 1 cell; the south-west lobe is narrower | Shape closer to the current one |
| Stream | **A small waterfall** where it leaves the pond | Flat |
| Animals | **The sheep is still in the walled garden** (the cow and ducks are gone) | None, but **a small pale figure** stands beside the watermill door |
| Rowan's house | Unchanged | **A low picket fence across the front, through the door cell** |
| Pond bench (8..9,26) | **Gone** | **Gone** |
| Look | Brighter, golden, wildflowers | A little flatter |

**w1 is the one to look at.** Its three faults are small: the sheep, the waterfall and the missing bench. w2's fault is not small:
it lost the wheat.

## What moved

This uses the **current** walk grid on each painting. A cell counts as meaningful when its solid/open state would change; road
edges softening on walk cells do not count. The rules are in `compare_whole.py`.

| Kind | w1 | w2 |
|---|---|---|
| Grid water, painted dry (shore pulled in) | 42 | 37 |
| Walk cell, painted water | 0 | 0 |
| Solid cell, painted open | 5 | 12 |
| Open cell, painted solid | 1 | 0 |
| **Total** | **48** | **49** |

- **Buildings did not move.** Every outline, roof, window and chimney is where it was, within a pixel or two at game scale. That
  includes the chapel, the inn, Fenn's, Rowan's house, the watermill, the ruin, the east gate and its wall.
- **Doors: 11 of 11 on the same cell in both runs** (`doors-4x.png`). w2's fence at Rowan's door is the only problem.
- **What the "solid painted open" cells are.**
  - Nearly all are at the left frame edge (x 0..2), where the edge trees were repainted next to the mirrored pad.
  - One is the field wall's corner at 13,5.
  - Neither run has a building painted away.
- **The single "open painted solid" cell** (w1, 53,18) is a crate beside Fenn's.
- **The water edge is the one real move, as in the section test.**
  - The muddy bank is painted inside the old water line, so the north shore (rows 24-26, x 14..26) comes in by 1-2 cells.
  - The inner grass tongue (x 22..25, y 31..32) and the stream's east bank at 29,27..31 are also affected.
  - No painted water lies on a walk cell, so with the current grid Rowan would stop short of the water, never walk on it.
- **The spot `pond-bench` 10,26** now has no bench beside it, in both runs.

## Detail compared with the rooms

- **The same density as the rooms.**
  - This map: 4902 painted px across 1024 game px, about **4.8 painted px per game px**.
  - The rooms: 4.4 (the Kettle, 1264 px to 288 px) to 5.6 (Rowan's house, to 224 px).
  - The 1K pond section had 3.3 per game px.
- **After the reduction, a cottage holds as much as a room's furniture.** Windows have frames, thatch has strands and stone has
  courses, the chapel keeps its rose window and bell, the inn its sign and cart.
- **One picture means no seams.** The light, the grass texture and the road colour are the same everywhere, which the 12-section
  plan could not give.
- **Above 4K, nothing more is available from this model.**

## What re-marking it would take (w1)

About **2-3 hours of agent work** plus one walk in the game. That is far less than the day the 12-section plan needed.

1. **Walk grid.**
   - Re-mark the shore from the painting: the ~42 water cells above become walk or bank.
   - Decide the inner tongue at 22..25,31..32, now reeds on a grass island.
   - Leave everything else as it is: buildings, walls, fences and trees did not move.
2. **Over layer.** The painting has none. Because the buildings stayed put, the current `brindlemere-over.png` alpha can be used
   as a stencil to cut roofs, tree tops and the chapel spire out of the painting. Check it by eye at the moved edges. A `mark_room`
   style `over` box is needed only where an edge drifted.
3. **Spots and zones.**
   - `pond-bench`: either repaint with the bench, or move or reword the spot.
   - `reeds` 28,30 still stands at a clump.
   - Both `wheat` zones are intact in w1.
4. **Fixes that need a repaint.** House rule: never edit an edit; each piece is made in one call from the original. The repaint
   would be one more w1-style call adding "no sheep, a flat stream, the wooden bench at the pond's west bank", about $0.15. The
   alternative is to accept w1 as it is.
5. **Export.** `export_tmj.py` with the new picture as the ground layer and the cut over layer. Then walk the map in the game:
   doors, exits, the east-gate block and the story spots.

## Files

- `paint_whole.py` makes the call. `compare_whole.py` makes the pictures and `measure.json`; run it with
  `uv run --with pillow python3 ...`.
- Each of `runs/w1/` and `runs/w2/` holds:
  - `painted.png` (as returned, 5056 x 3392) and `painted-cropped.png` (the pad removed, 4902 x 3392);
  - `result.png` (game size, 1024 x 704);
  - `prompt.txt`, `cost.jsonl` and `run.json`;
  - the inputs: `current.png`, `plan-66x44.png`, `plan-4x.png`, the anchors and the cover.
