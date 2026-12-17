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

## Brindlemere's ledger (11 Dec)

Built after the map (painted 27 Nov, tools/maps/places/brindlemere.json), so the last column says where the painted village already
shows the line, by spot and cell. P.json is the compiled Prologue (cinderking/data/story/P.json); its lines come from the drafts named.

| What the lore says | Where | How the map shows it |
|---|---|---|
| A farming village on the old Thornreach road; once a waystation; now a pond, a chapel of Aurelan and the Brass Kettle | LORE (areas); COMPENDIUM | The pond west (14,26), the chapel, the Kettle by the well (39,20) |
| About 200 people; "kind, nosy, slow to change"; known for its honey, its duck pond and Hollis's stories | COMPENDIUM; MAREN-COTTAGE ("Two hundred souls", proposed line) | Honey jars, the duck pond, Hollis's bench |
| Villages in the south-west "with a pond and a chapel"; Brindlemere "known for its honey" | Book 1 (the land, top to bottom) | The honey jars at the beekeeper's door (20,14) |
| World cell (1,3): Larkspur Fields north, Thornwood east, Willowfen south, Wrecker's Coast west | WORLD-ROADS | Exits: north columns 32-33, east rows 3-4 (62,3), south columns 45-46, west rows 19-20 |
| The signpost: North Larkspur Fields, East Thornwood, South Willowfen, West Wrecker's Coast; under WEST "and mind the hag's lights" | P.json (crossroads-sign); NARRATION-TO-THOUGHTS | The signpost (36,31) |
| The roads closed by Rowan's words: east (Tobin's graveyard, until Chapter 1); north ("Father took this way", then "Wheat and windmills"); south ("reeds, mud and midges"); west ("Wreckers out that way") | P.json gates; PROLOGUE-SCRIPT Scene 0 | The four edge exits |
| "Brindlemere has stood by its pond for three hundred years" | Maren (P.json; PROLOGUE-SCRIPT Scene 0) | - |
| Waystations stood where two old roads crossed: a well, a stable, a hall; "a well in the middle, and a road that runs too straight past the chapel" (Brindlemere fits, not named) | Book 2 ch. 6; WORLD-ROADS ("the old waystation where two roads crossed") | The well mid-village (37,26) |
| Before the Burning a stop on the Thornreach road: carters watered their horses at the well and slept in the stone house by the green, fed for "a coin or a story" | Book 8 ch. 1 | The waystation ruin (54-59, 36-40) |
| The first clerk wrote down every cart: salt to the south, wool to the north, a bear in a cage that did not pay | Book 8 ch. 1 | - |
| "The stone house is a ruin now. The well still answers." | Book 8 ch. 1 | The roofless ruin; the working well |
| The ruin: no roof, a tree growing where the hearth was, its roots in the old ashes; a carved cup and loaf over the door | P.json (waystation-ruin, ruin-tree); SCENERY | Repainted 9 Dec: walkable floor, the tree (57,36-37) |
| "The old stone house? That was the waystation"; every cart from Thornreach to the sea stopped there for bread and a bed | Hollis (P.json; OBSERVATIONS) | - |
| The year of Ash: the road full of people walking south out of the smoke; 340 fed at the village's doors, 41 buried by the road; names in the margin ("a girl in red, the smith's man") | Book 8 ch. 2; Maren (P.json; OBSERVATIONS); LORE; Book 1; Book 2 ch. 6 | - |
| A woman in armour rested three days, asked for nothing, paid in coins shaped like stars | Book 8 ch. 2 | - |
| The champion rested here on her way south; Pella's gran carved her as a lady knight "with a braid down her back, so nobody forgets she was a woman" | LORE; COMPENDIUM; SAGA-STRAWMAN; Pella (P.json; TALKS; KEEPSAKES-V2) | The carved knight in the feed sack by the barn (27,13) |
| A painting: the waystation with its roof, a woman in armour sitting on the well; "The Waystation, the year of the Ash" | MAREN-COTTAGE; P.json | In Maren's cottage |
| Orwyn's grandmother said the champion was a woman who "came through here once, on her way south" | Orwyn (P.json; PROLOGUE-SCRIPT Scene 1) | - |
| Hollis: "Sir Cador" walked past "this very pond"; that is why the ducks won't nest on the east bank | TALES 5; Hollis (P.json) | The pond's east bank (reeds, 28,30) |
| Thornreach pennies (three towers on the back) paid for the survivors' bread | Hollis (P.json); ITEM-STORIES (penny) | The penny in the barrel (10,29) |
| Brindlemere fed the carters, dug beside the priests, and buried its own beside the strangers at Thornwood | TALES 4 (CHAPTER-1-SCRIPT, sermon line 5); Book 9 (set aside: "A miller of Brindlemere") | - |
| Later rolls: honey so good Mother Hesk sold it by the spoonful; a duck in the chapel from midsummer to harvest; the bell rung twice for one wedding | Book 8 ch. 3 | - |
| The well: under a little shingle roof; the rope new, the bucket not; the stones at the bottom older than at the top; "Best water in the valley" | P.json (well); NARRATION-TO-THOUGHTS | The well (37,26) |
| A small stone chapel of Aurelan with a bell tower; "the bell tower in the oaks" | COMPENDIUM; LORE (gods); CHAPTERS (Prologue cover) | The chapel; Rowan walks behind its tower |
| Inside: a stone altar under the east window, a brass sun "polished by a hundred years of sleeves"; a round window, Aurelan's sun painted a little crooked | CHAPEL; P.json | The chapel room |
| Dawn candles: a rack, one for everyone out on the road; lit when someone sets out, burning till they come home; one kept lit two winters (Daveth's) | CHAPEL; ITEM-STORIES (candle stub); Maren (P.json) | The candle rack; the stub in a honey jar (25,2) |
| A board of names: everyone the road never brought home; room under the last name | CHAPEL; P.json | The chapel room |
| Elin's prayer: "Aurelan, keep the road short and the nights warm" | CHAPEL; P.json | The altar |
| Harvest Home at the chapel, first dawn after the wheat is in; a goose called Duchess lost; honey at the beekeeper's door | SIGNS; P.json (notice-sign); NARRATION-TO-THOUGHTS | The notice board (55,19) |
| In autumn the candles for the dead are set along the pond; the children laugh anyway | Book 3 ch. 1 | - |
| Believes in Aurelan for the harvest and Mother Hesk for the dead | COMPENDIUM | - |
| Maren is elder: signed the Wardens' letter for Daveth; keeps the rolls ("read every roll in Brindlemere twice"); brews healing draughts each autumn | P.json; CHAPTER-1-SCRIPT (after the chapter); ITEM-STORIES | Maren's cottage (door 7,18) |
| Maren's ledger: "Thatch for the chapel roof. Pella's barrels in." / "Ask Hollis to stop telling the children about dragons. M." | MAREN-COTTAGE; P.json | Her desk |
| Orwyn: Daveth's friend, Rowan's tutor; twenty years in Highmarrow's watch at the library gate; home when his knee gave out; "more shelf than house" | CHAPTERS; Orwyn (P.json); Book 4 | Orwyn's house, the shield hook, the shelves |
| Orwyn by the pond with his rods; Old Pike, who "took a duck clean off the water the summer you were born" | P.json; OBSERVATIONS | orwyn-shore (15,25), pond-bench (10,26) |
| The mill wheel: Daveth mended a paddle the summer before he left; one paddle newer than the rest; the millstones grind behind a locked door | Orwyn (P.json); P.json (mill-wheel, watermill door) | The mill wheel (25,40); the watermill |
| Daveth: the Greenway's best tracker; called to the Hollowhorn Hills two winters ago; letters stopped in the spring; "For the road, when it calls you. - D." | CHAPTERS; P.json; PROLOGUE-SCRIPT | The chest by Rowan's bed |
| Elin: died when Rowan was small, of a fever; "Elin, of Brindlemere"; lies at Thornwood; shelled peas with Mabel; "a laugh you could hear at the pond"; wrote "For Daveth, every night" in the Hearth Book | CHAPTERS; Mabel (P.json); CH1-LOOKS (lodge-ledger); Book 3 (after); Book 9 (set aside: "the winter the pond froze through") | - |
| Mabel Fenn: Fenn's Store ("Rope, rations, a blade if you must. Coin first"); buys old iron; sister Greta hunts in Pinewatch from the old beacon tower; they gleaned the north wheat as girls | P.json | Fenn's Store, the barrow (50,20), crates (53,18) |
| Pella Thrushcombe: the Brass Kettle; two barrels of ale, one of cider; the carter's crate with a ring of ash, paid in Saltmere silver; lost her knight behind the barn at seven | P.json; LORE (clues) | The Kettle (39,20), the cart (36,20), the cellar |
| Old Hollis: his hut and bench; a dented helmet, a cracked horn, a carved dragon; a staff notched for every tale; a quilt of the village's scraps | P.json; TALES 5 | The hut, the bench (5,31) |
| The beekeeper (unnamed): hives, straw skeps, wax; makes the chapel's dawn candles | P.json; SCENERY (10 Dec) | The beekeeper's cottage; honey jars (20,14) |
| The barn: barred from inside, "only hay and the farm cats" | P.json (door) | The barn; the hay (5,9) |
| The north wheat; a small west field "fenced against the sheep", a scythe on the fence; foes in the fields | P.json; NARRATION-TO-THOUGHTS; PROLOGUE-SCRIPT Scene 3 | wheat-north (44,9), wheat-west (20,5) |
| A Brindlemere smith cut the brass key's lock "when the smith still had a steady hand" | ITEM-STORIES (brass key) | No smithy on the map |
| Larkspur Fields to the north: wheat and windmills; it feeds Highmarrow; blue larkspur is Aurelan's flower, worn at harvest | LORE; Book 1; P.json (north gate) | The north exit |
| The Thornwood bell heard from Brindlemere, east; after the storm it rang three times; "half of Brindlemere was asking" | CHAPTERS (Chapter 1 chronicle); P.json (p6-night) | - |
| "A bell older than Brindlemere" (CHAPTERS) / Brindlemere was a stop before the Burning (Book 8) | CHAPTERS (Chapter 1 chronicle); Book 8 ch. 1 | Fits if "Brindlemere" means the village of the last 300 years (Maren), not the waystation. Not marked as a clash |
| Every chapter, Brindlemere's people say something new; ash falls on the pond (portent 5, Chapter 8) | SAGA-STRAWMAN; STORY-RESEARCH | - |
| The well "was dug the year the survivors came, after the Night of Ash" (Maren) / carters watered their horses at the well before the Burning (Book 8, approved) | OBSERVATIONS:62 (P.json, Maren's greet); Book 8 ch. 1 (line 24); Book 2 ch. 6 (a waystation is a well) | **Clash fixed 11 Dec** (the author: yes; Maren now says "dug deeper"). Was: The well look ("stones at the bottom older") sides with Book 8 |
| Hollis: "My grandmother poured the soup there, after the Night of Ash" / Hollis: "My grandmother's grandmother saw him go past this very pond" | OBSERVATIONS:38 (P.json); TALES.md:105 (P.json) | **Clash fixed 11 Dec** (the author: yes; Hollis now says "my gran's gran"). Was: 300 years back is the grandmother's grandmother, not the grandmother |
| The lady knight slept at the old waystation "the year after the fire" (LORE) / "the year of the fire" (Pella), "the year the sky burnt" (Book 8, approved), "the year of the Ash" (the painting) | LORE.md:126; TALKS.md:276, KEEPSAKES-V2.md:49; Book 8 ch. 2; MAREN-COTTAGE.md:44 | **Clash fixed 11 Dec** (the author: yes; LORE.md now says "the year of the fire"). Was: LORE is the odd one out (PAGE-LIMIT.md:37 also keeps "the year after") |
| The chapel's dawn bell rings "at harvest and at weddings" (Book 1, approved; COMPENDIUM; SIGNS) / the bell rope: "for weddings, for fires, and for nothing else" | BOOK-1:180, COMPENDIUM.md:32, SIGNS.md:15; CHAPEL.md:41 (P.json) | **Clash fixed 11 Dec** (the author: yes; the bell rope now adds "for harvest"). Was: Book 8's wedding bell fits both |
| Thornwood's bell is rung "on the Day of the Dead ... at dusk" (Book 3, approved) / on the Night of Ash, at midnight, "never on any other night" (Book 10, approved 11 Dec) | BOOK-3:37; BOOK-10:23-25, 47; CHAPTER-1-SCRIPT:255 (Tobin: "right on the Night of Ash") | **Clash fixed 11 Dec** (the author: yes; Book 3 now says the Night of Ash, at midnight). Was: Thornwood's, found while reading for Brindlemere (the Hearth Book is on Rowan's shelf) |
| "The year the honey was so good that Mother Hesk sold it by the spoonful" / Mother Hesk is the goddess of the hearth (no woman of that name in the village) | BOOK-8:44; Book 3 ch. 1, LORE (gods), COMPENDIUM | **Clash fixed 11 Dec** (the author: yes; Book 8 now says "it was sold by the spoonful at the Harvest Home"). Was: a village woman called after the goddess, or a slip |

The two 5 Dec clashes still agree: moonpetal opens at night (Book 2, the draught's card), widest under a full moon (Book 5); the
keeper "goes down to the bell" (Book 10, approved 11 Dec).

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
