# How a map is made (the recipe)

The author, 5 Dec: a map respects the entire world map, and also the lore and the books we have written, "so the careful player
that reads everything can recognize things as it goes". Draft for the author's review; Thornwood is the first map made this way.

## The steps

1. **The world.** Crop the area's cell and its eight neighbours from the approved world painting (board/designs/world-roads/ref/
   world36-4K.png, world-ref.png; card CK-129) and its own painting (`<id>-v4.png`). Note the terrain, the rivers, where the
   landmark sits and what the land looks like along each edge.
2. **The edges.** Read story/WORLD-ROADS.md. Where a neighbour is already drawn, its roads, rivers and edge land fix this map's
   (same edge, same rows or columns, same width, same kind of forest). Where it is not, this map sets them and writes them there.
3. **The lore ledger.** Search every book (approved and draft), LORE, TALES, COMPENDIUM, CHAPTERS and the chapter's plan and look
   lines for the area's name, its people and its features. Every line that says something about the place goes in a ledger: what
   the line says, where it says it, and how the map shows it (a place, a thing to look at, a detail in the painting). Approved books
   are fixed: the map follows them, and a clash with one goes to the author. Draft books may change to fit the map.
4. **The story.** The chapter's beats fix the places, spots, scenes and quests the map must hold.
5. **Lore details are Easter eggs.** Each detail from the ledger appears once or twice in a map, where a careful reader finds it,
   never as a repeated feature (the author, 5 Dec, on the waystones). Check the painting for repeats and remove them by hand.
6. **The play.** 64 x 44 for outdoor maps (interiors stay small). Rowan walks behind big trees as he does behind big buildings
   (the author, 5 Dec): their crowns are cut onto the over layer (tools/maps/treemask.py, a trees file per map) and made
   walkable, the row at the trunk solid. Roads and the places by them are safe; all ground off the road is
   an encounter zone. The wild rewards exploring: glades, herbs from the herb book, lore to look at, a find or two.
7. **The plan.** A block plan with labels, drawn beside the world cell, the ledger ticked against it. GATE: the author approves.
8. **The making.** The painting's price shown ($: the author's OK), then paint (4K for 64 x 44; up to three tries), check it
   against the plan with an overlay, remove repeats and anything that does not belong by hand (clone_edit.py), and show the author
   a table of every element in the picture with what it means in the lore or story. GATE. Then mark the spots, export, play.
9. **Writing back.** The edges into WORLD-ROADS.md; the ledger kept below, so the next map (and the next book) agrees with it.

## Thornwood's ledger (5 Dec)

| What the lore says | Where | How the map shows it |
|---|---|---|
| Thornreach's dead were carried to Thornwood because it was "the oldest holy ground near the road"; "that is why the graveyard is so big for so small a place" | Book 1 ch. 8; LORE; TALES 4 | The graveyard is big (20 x 14 tiles) and right by the old road. The author, 5 Dec: most of the Burning's dead lie in the catacombs below, so the ground above is wide and quiet: the village's own graves, and the crypt house as the way down |
| Forty days of carts; Brindlemere dug beside the priests; "the register gives them the same small cross" | Book 9 (draft); TALES 4 | **New:** a cart track from the road to the lych-gate, worn into two ruts, running on to the crypt house |
| The Thornreach road runs south-west from the old capital past the heath, through the farm country and the villages into the fens | Book 2 ch. 6 | On the world grid that line is Thornreach Ruins (4,2), Mistral Downs (3,3), Thornwood (2,3), Brindlemere (1,3), Willowfen, Blackmire: so the paved road crosses Thornwood west to east, as plan v2 has it |
| A Thornreach road runs straight, paved edge to edge, a ditch on both sides; grass thinner where the paving has gone | Book 2 ch. 6 | Plan v2: straight past the hut, ditches, the paving broken in places |
| Waystones: tall, grey, cut square; two numbers, leagues to the capital and to the next beacon; many fallen; "set it up again if you can" | Book 2 ch. 3 | Author, 5 Dec: waystones are Easter eggs, not something every ten steps. Thornwood keeps one: the fallen stone by the road (34-35, 10), its number read with the fingers: 8, two areas from the capital at about 4 leagues an area |
| A traveller who dies on the road is buried beside it, off the paving, "feet to the road and their head to the dawn", a warden's notch cut in the stone | Book 2 ch. 10 | **New:** one lonely grave by the road, its stone notched, a look line for the reader who knows |
| Wardens' marks: a notch at shoulder height on a tree (a Greenway road), two notches (a fork ahead), three stones heaped (water near) | Book 2 ch. 3 | A notched tree where the road comes in, two notches before the crossroads; ONE heap of three stones, by the track to the lodge (author, 5 Dec: the other heaps removed) |
| The bell is the crypt's own, under the graveyard; "A bell tolls beneath the graveyard" | CHAPTERS; CHAPTER-1-PLAN | The Bell Chamber below the crypt; book 10 now says the keeper "goes down to the bell" (author, 5 Dec) |
| Moonpetal grows "on the edge of still water" and opens at night (book 2) / under a full moon (book 5) | Books 2 and 5 (both approved) | Small white flowers at the pond's edge. Author, 5 Dec: "at night but more on the full moon"; book 5 now says it opens at night, widest under a full moon |
| Hawthorn: "the thorns are for everyone" | Book 5 ch. 6 | **New:** hawthorn thickets along the wood's edges and the meadow: the wood's name made visible |
| Thornwood is little visited: no signposts (author, 5 Dec: "who is maintaining those?"); the roads north and south are told closed by their words, not by a board | the author | All signposts cloned out of the painting |
| Autumn Hollow, a wood where it is always autumn, lies south | Book 1; LORE | The south edge's trees turning gold and red (plan v2) |
| "Highmarrow lies north, past the Thornwood" | CHAPTERS (Chapter 2) | The dirt road north, closed until Chapter 2 |
| Elin died "the winter the pond froze through" | Book 9 (draft) | The pond meant is Brindlemere's; no change |
| Mother Hesk keeps the graveyards; waking the dead is the worst thing | Book 3 ch. 1; LORE | Hesk's sheaf carved on the lych-gate and the crypt door (look lines) |
| A roofless ruined chapel across the river | The world painting only; no line in any book | A nameless ruin (author, 5 Dec: "some unnamed"): not every ruin is explained |

## Done the first time (Thornwood, 5 Dec; the author: the plan is right)

- World: board/designs/world-roads/ref/ (the approved world painting, git-ignored; originals on the Mac Pro, board/designs/maps/areas-v2/).
- Edges: story/WORLD-ROADS.md ("Placed so far").
- Ledger: the table above, built by searching story/drafts/BOOK-*.md, story/LORE.md, TALES.md, COMPENDIUM.md, CHAPTERS.md and
  the chapter plan for the place's name and features; the clashes asked of the author as numbered questions and fixed.
- Plan: art/machine/areas/thornwood-plan.json (paint_area.py's blocks, plus `labels` and `world_cell`), drawn for the GATE with
  `uv run --no-project --with pillow python tools/maps/draw_plan.py art/machine/areas/thornwood-plan.json <out.png>`;
  picture board/designs/world-roads/thornwood-plan-v2.png.
- Painted 5 Dec: three 4K tries ($0.46); p04 chosen, 12 hand edits (art/machine/out/thornwood/p04/edits.json); the element
  table approved ("This is awesome and approved").
- Next: art/machine/paint_area.py thornwood <out>, mark spots, export, play-through.
