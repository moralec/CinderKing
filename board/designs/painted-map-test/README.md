# Painted map test: one section of Brindlemere painted whole, the room way (27 Nov)

The author, 27 Nov: "I wonder if something of this method of the rooms we can copy for the general map. The quality is so great" ->
"lets try". **A test for the author's eyes only**: nothing in `game-v2` changed, nothing committed.

![side by side](side-by-side-3x.png)

`side-by-side-3x.png`: the current section as the player sees it (ground + over) and the three painted variants, all at 3x.
`walk-grid-overlay-3x.png`: the same four with the **current** walk grid on top (red solid, blue water, yellow door, white dots the
spots and doors), so you can see what moved.

## The section

Brindlemere **x 7..30, y 15..30: 24 x 16 tiles** (384 x 256 px). A little bigger than 20 x 15 so it holds the whole of what was
asked: the pond-bench spot 10,26 with the bench at 8..9,26, the reeds spot 28,30 with its clump at 28..30 x 27..29, Orwyn's cottage
(door 18,19, chimney at row 15) with its bench, the road from Maren's corner down to the east, the big tree at 7..8 x 19..24, the
corner of Maren's garden (top left) and the edge of Hollis's cottage (bottom left). 24 x 16 is exactly 3:2, one of Gemini's aspects.

## The recipe (the rooms', with the current map as the plan)

`paint_section.py <variant>`: IMAGE 1 = the current section at 4x (the approved layout is the plan, instead of a block plan);
IMAGES 2-3 = the approved painted rooms (Brass Kettle p04, Rowan's house p03, at 4x) as the style; IMAGE 4 = the box cover
(`story/art/cinder-king-cover.png`) for outdoor colour and mood. One Gemini 3.1 Flash Image call (OpenRouter, `paint_room.call`),
then `paint_room.reduce`: one box reduction to exactly 384 x 256, the section's own 128 colours, no dither. Prompt in each run's
`prompt.txt`: keep every building, door, window, the road, the pond's shoreline, the reeds, tree and bench exactly where they are;
no washing lines or cloth, no people or animals (ducks and cat left out), square to the grid, 3/4 top-down like the rooms.

| Variant | Extra words | Look |
|---|---|---|
| v1 | none | the richest painting, but **the cottage is reflected upside down in the pond** (impossible: it stands north of it). Unusable as is; the words below were added after it. |
| v2 | strict layout: keep the stepped road and the angular shore, the channel at the bottom right | kept the south grass tongue and the channel best; **turned Orwyn's cottage half-timbered** (same outline, different walls); flowers. |
| v3 | brighter, more storybook, closer to the cover | cleanest and closest in colour to the cover and rooms; cottage unchanged (keeps the net on its wall); lost the south grass tongue. |

v2 and v3 also say "the water reflects only sky ... no reflection of any building".

## What moved (current walk grid on each variant, `measure.json`, checked by eye on the overlay)

- **Buildings: nothing.** Orwyn's cottage wall runs 13.25..24.5 in the current picture and in all three variants (the right edge reads
  25.5-25.7 in v1/v3 only because of a painted shadow); roof top, chimney, windows and the **door at the same cell 18,19** (within 1-2
  px). Maren's garden corner and Hollis's cottage edge are where they were, cut at the same frame edge.
- **Bench, tree, reed clumps: same cells.** The pond-bench spot 10,26 still stands beside the bench; the reeds spot 28,30 is still the
  grass at the clump's foot.
- **Road: same course, softer edge.** The stepped 16 px edges became smooth curves; the centre line is where it was, the edges move
  about +/- half a cell. Walk grid unaffected (road and grass are both walk).
- **Pond edge: the one real move.** Every variant paints a muddy bank inside the old water line, so the shore comes **in by 0.5-1 cell**
  all round, up to 2 cells at the narrow north-east and south-east corners (by the row-by-row measure: left shore +0.4..+1.8, right
  shore -0.3..-2.3 cells). Painted water never spills onto a walk cell (0-1 cells). So with the current grid Rowan would stop half a
  cell to a cell short of the water: harmless, but the grid should be re-marked from the painting, as the rooms were.
- **The south grass tongue** (x 20..25, y 29..30): already a mismatch today (the picture shows grass and a reed clump, the grid says
  water). v2 keeps it, v1 and v3 paint it as water: the painting picks one, then the grid follows it.

## Seams risk (the open question for a whole village)

High if sections are simply butted together. Each call re-grades the light (v1 darkens the top right, v3 is warmer), re-draws the road
and the shore at its own edge, and textures the grass its own way; two neighbours will not meet pixel for pixel. Ways to contain it:
1. **Overlap and cross-fade**: sections overlapping by 4 tiles, the seam put in plain grass, blended over 2-3 tiles, then one shared
   reduction of the whole map (one palette, not 128 per section).
2. **Paint the neighbour's strip in**: MEMORY says nano-banana-2-1 (kie.ai, ~$0.03) kept a pasted neighbour strip and continued roads
   and fields from it (Gemini and Nano Banana Pro did not): paint in order, each section given the painted edge of the last.
3. **One call for the whole map**: Brindlemere is only 1024 x 704 px; Gemini returns about 1264 x 848 at 3:2, so a single call is still
   above game scale (1.2x, vs 3.3x for this section): no seams at all, but less detail per house. Worth one $0.07 try.

Also: a painted map has no over layer; roofs and tree tops Rowan walks behind must be cut afterwards (mark_room.py's `over` marks),
and the walk grid re-marked from the painting (the shore).

## What the full village would take

Brindlemere is 64 x 44 tiles. Sections of 24 x 16 with a 4-tile overlap (stride 20 x 12): **3 columns x 4 rows = 12 sections**
(x 0/20/40, y 0/12/24/28). Gemini at ~$0.07 a call: **$0.84 for one pass, about $2.50 allowing three tries per section** (this test:
3 tries for 1 usable-with-fixes section). Calls take ~10 s each; the time is in the rest: picking variants, blending the seams, the
over-layer cut and re-marking the walk grid, doors and spots, export and a walk in the game: **about a day of agent work**, plus the
author's look at each section. Recommendation before that: try option 3 (whole map, one call) and a 2-section seam test with option 2.

## Cost

3 Gemini calls (v1-v3), **$0.209** (`runs/*/cost.jsonl`).

## Files

- `paint_section.py` (the call), `compare.py` (side by side, overlay, `measure.json`; needs Pillow: `uv run --with pillow`).
- `runs/v1..v3/`: `painted.png` (as returned, 1264 x 848), `result.png` (game size), `prompt.txt`, `cost.jsonl`, `run.json`. The inputs
  (`section.png`, `plan-4x.png`, the anchors, the cover) are kept once, in `runs/v1/`; v2 and v3 used the same ones.
