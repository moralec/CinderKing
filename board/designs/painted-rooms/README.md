# Painted rooms: each room is one whole painted picture (27 Nov)

The author, 27 Nov, looking at the first room runs (`board/site/img/full/rooms-contact.png`): "Do you think it would be easier to
paint the rooms? like this?", then "I would suggest yes. Why complicate". Here are the four rooms of the Prologue, each painted whole
in ONE Gemini call and marked afterwards. **Exported into the game (27 Nov)** after the author's "images are super approved for the rooms"; A on the bar or
counter talks to the person behind it (see "In the game" below). Nothing committed.

![contact](painted-rooms-contact.png)

`painted-rooms-contact.png`: the four rooms at 2x, and below them the same rooms with the walk grid shown faintly (red solid, blue
counter cells, yellow doors, white dots the story's spots).

## The recipe (the same for every room)

1. **A block plan** from the script's needs, `art/machine/rooms/<room>.json`: size in 16 px cells, walls, the door, and one box per
   piece (its cells and its own words). `paint_room.py` draws it at 4x (`plan-4x.png` in each run).
2. **One painting**: `python3 art/machine/paint_room.py <room> art/machine/out/<room>/pNN --mute 0.7 --extra "..."`. Gemini 3.1 Flash
   Image (OpenRouter, the restyle stage's model and key), two pictures: the plan, and the room's r01 run (`out/<room>/r01/result.png`;
   the Kettle's r01 for the cellar) as the style picture, so all four match the contact sheet the author liked.
3. **One reduction**: box-reduced once to exactly w x 16 by h x 16 px (`keyer.pixelate`; a full room has no magenta to key), then 128
   colours of its own, no dither.
4. **Marked after, from the painting**, cell by cell (the `marks` block in `rooms/<room>.json`; `mark_room.py` writes the run's
   `maps-rows.json`, `grid.json`, `walk.png` and the new places file `tools/maps/places/<room>-painted.json`). The old places files
   are untouched. All four pass `tools/maps/export_tmj.py` (exported into the scratchpad only, as a check).

The prompt, every room: "Two reference images. IMAGE 1 is the block plan of one room, seen from above, for a top-down pixel-art RPG;
it is W cells wide and H cells tall (one cell = one 16 px floor tile; the hero is about two cells tall)... Repaint IMAGE 1 as ONE
finished picture of the whole room: *<the room's line>*. Keep from IMAGE 1 exactly: the room's outline and walls ... and every box's
place and size ... The pieces: *<one line per box, with its columns and rows>*. IMAGE 2 is a room from the same game: paint in its
style ... STRICT RULES: every piece square to the grid ... never rotated, never isometric. Nothing hanging that looks like clothes or a
body: no cloaks, coats, robes or fabric on pegs, no washing. No people, no animals, no text..." Each run keeps its full prompt in
`prompt.txt`, the call in `cost.jsonl`.

## The four rooms

| Room | Run | Size | What it has (cells x,y) |
|---|---|---|---|
| Rowan's house | `out/rowan-house/p03` | 14 x 11 | Door 7,10 (one cell, arrival 7,9). Bed 1..2 x 2..4 with **his father's chest** at its foot 1..2 x 5 (iron-banded, lock plate); a **real bookshelf** of coloured spines 4..5 x 2; shuttered window; stone **hearth** with the pot over the fire 9..11 x 2; logs, a table with a candle and two stools, a barrel and a sack, a herb pot, a rug. Lane 7,9 -> 7,3 clear. Spots: bed 2,3, bedside 3,4, chest 1,5, hearth 10,2, bookshelf 4,2 (same names as before). |
| The Brass Kettle | `out/brass-kettle/p04` | 18 x 14 | Doorway 8..9,13 (Gemini drew it two cells wide; both are doors, arrival 9,12). **The bar** with its ends back to the wall: counter cells 5..12,4 and 5,3, 12,3; **Pella at 9,3** behind it, Rowan stands at 9,5 against the bar (its front panel is painted in row 5, which stays floor): one counter cell between them. The straight lane 9,12 -> 9,5 is clear. **Cellar stairs**: the stone arch on the back wall at 15..16,2, entered with up from row 3 (doors `stairs`, `stairs-east` -> `kettle-cellar#door`). Big stone hearth with the cauldron 1..3,3 (spot 2,3), bottles and tankards on the back-bar shelves, two kegs, two tables with stools, barrels, crates, a rug. |
| Fenn's Store | `out/fenn-store/p01` | 16 x 12 | Doorway 7..8,11 (two cells, as painted; arrival 8,10). **Mabel's counter** with brass scales: counter cells 5..11,4 and 5,3, 11,3; **Mabel at 8,3**, Rowan at 8,5; lane 8,10 -> 8,5 clear. Shelves of jars 1..3,3 (spot `shelf-jars` 2,3) and of cloth and rope 13..14,3 (spot `shelf-cloth` 13,3); back-wall shelves of cloth, rope, candles; flour sacks, apples, barrels (one of salted fish), cabbages and turnips, a crate of candles. |
| The Kettle's cellar | `out/kettle-cellar/p01` | 12 x 10 | Stone walls and flag floor, one lit lantern. **Wooden stairs up** on the back wall 5..6 x 0..3, their foot 5,3 and 6,3 the doors (entered with up, -> `brass-kettle#stairs`). A rack of three barrels, sacks of grain, a shelf of cheese wheels and jars, kegs, crates, loose straw. Open floor 2..9 x 4..8 for the fight; spot `rat` 6,6. |

Nothing hanging in any room but the cellar's lantern (no cloaks, coats or cloth on pegs: checked on every section).

**No over layer in any room**, on purpose. Rowan is 37 px tall (2.3 cells): anything in the over layer within two cells north of where
he stands covers his head, so a bar or counter cut into the over layer would hide him while he talks at it. In these layouts nobody
walks behind a tall piece: the bar and counter enclose the keeper, the shelves stand against the back wall. `mark_room.py` cuts over
boxes when a room gets one (marks `over`: pixel boxes).

## Inspection (tools/maps/inspect_map.py) and what was fixed through the machine

Sections in `sections/<room>/`. No magenta, no seams, no cut-off pieces, nothing floating, nothing like hanging clothes. Fixed:
- **Plan colours left in the picture** (p01-p02: green squares behind the herb pot and the barrel, an orange one behind the logs, a
  purple strip beside the Kettle's shelves): the plan boxes are now drawn 70% of the way to the floor colour (`--mute 0.7`) and the
  prompt says the box fill is a placeholder. Rowan p03 and Kettle p03/p04 are clean.
- **The Kettle's door frame standing inside the room** with grass outside (p03; it would have needed an over layer that hid Rowan at
  the arrival cell): repainted with "a plain dark gap ... no door frame, no posts and no lintel" (p04).
- **The shared r01 palette turned the book spines, the apples and the cellar's greys brown** (the r01 rooms are nearly all browns):
  dropped; each room keeps its own 128 colours.

## Cost

9 Gemini calls, **$0.62** (each ~$0.069): Rowan p01-p03, Kettle p01-p04, Fenn p01, cellar p01. Used: Rowan p03, Kettle p04, Fenn p01,
cellar p01.

## What is left

- **The author's look.** Then export: `python3 -I tools/maps/export_tmj.py art/machine/out/<room>/<run> --places
  tools/maps/places/<room>-painted.json --out game-v2` (rename the places file over the old one, or point the exporter at it). The
  Kettle's door gains `door-west` and the stairs move to 15..16,2 (they were 15..16,3); Fenn's doors are unchanged (7..8,11).
- **Talking across a counter** is marked (`counters` in the places files) but the engine does not read it: today Pella at 9,3 and
  Mabel at 8,3 are two cells from Rowan. Either an engine change (talk reaches past one counter cell) or the keepers stand on the
  counter row. Engine code was not touched.
- **Door widths differ**: Rowan's doorway is one cell, the Kettle's and Fenn's two (Gemini widened both against the plan, twice for
  the Kettle). Repaint if the author wants one standard.
- **The three books** are not singled out on Rowan's shelf (the spines are generic); a later repaint can stress them.
- The Kettle's back wall is painted three rows deep (the plan said two), so the room has a row less floor than planned; fine for walking.
- The other agent's cellar placeholder (`p00-placeholder`, `places/kettle-cellar.json`) is untouched; `kettle-cellar-painted.json`
  is the painted alternative.

## In the game (27 Nov, after the author's approval)

The author: "images are super approved for the rooms. However, we need to make sure that the bars themselves is something you can
activate to talk to the characters".

- `mark_room.py` now writes the room's own places file `tools/maps/places/<room>.json` (the `-painted.json` files are gone; same
  content). Exported with `tools/maps/export_tmj.py` into `game-v2/data/maps` + `game-v2/assets/maps`; the old rooms' over pictures
  were removed (no painted room has one); the placeholder cellar `art/machine/out/kettle-cellar/p00-placeholder` is deleted. Spot and
  door names are unchanged (`brass-kettle#dresser` went: nothing used it), so the pack re-emitted with no change to `P.json`.
- **Talking across a counter**: the exporter writes the `counters` as `counter` objects; `core/tiled.js` reads them (`map.counters`,
  `counterAt`); in `systems/walk.js` A facing an empty counter cell talks to the person one or two cells beyond it; a thing on the
  counter takes A first; the cells stay solid. APPENDIX-A A2 has the amendment note. Tests `game-v2/test/review/r41-counter-talk.mjs`
  (Node) and `r42-counter-talk-real.mjs` (the real game, Pella and Mabel); both fail on the old walk.js. The suite's `faceTo` faces a
  person across a counter when no cell beside them can be reached.
- Pictures: `in-game-<room>.png` (each room with Rowan), `in-game-talk-brass-kettle.png` (Pella across the bar),
  `in-game-talk-fenn-store.png` (Mabel). Seen: at the bar Rowan's head (2.3 cells tall) is drawn over the keeper's lower half.
