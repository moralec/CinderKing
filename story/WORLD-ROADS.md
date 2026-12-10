# The world's roads

The author, 5 Dec: "as we design every map, the logic also should include designing the roads, considering what is connected north,
south, east and west, so they're logically connected", and "we already had a larger world map. Let's revisit that to make sense of
the other roads."

## The world

The 6 x 6 world of the first game (game/data/world.json `zones`, story/LORE.md "Every area's reason to exist"): x grows east, y grows
south, the sea beyond the west edge. Every area has a road to each of its grid neighbours: 60 roads. A picture:
board/designs/world-roads/world-roads.png.

| y \ x | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| 0 | Frostfang Shore | Rimewater Glacier | Karn Doruhl | Stonejaw Pass | Ashfall Reach | Mount Cindermaw |
| 1 | Gullcry Cliffs | Pinewatch | Hollowhorn Hills | Greywether Moor | Emberscar Badlands | The Cindergate |
| 2 | Saltmere | Larkspur Fields | Highmarrow | Gallows Heath | Thornreach Ruins | Glasswind Dunes |
| 3 | Wrecker's Coast | **Brindlemere** | **Thornwood** | Mistral Downs | Sunspire Oasis | Sepulchre of Sand |
| 4 | Blackmire | Willowfen | Autumn Hollow | Oldking Barrows | Redrock Canyon | Scorpion Flats |
| 5 | The Drowned Shrine | Mangrove Maze | Emerald Deep | Serpent's Rest | Bonewhite Wastes | Fallen Star Crater |

## The look of each area

The approved inspiration (card CK-129, 28 Nov: "The inspiration pictures are approved but we will refine as we go place by place"):
board/designs/world-roads/ref/world-ref.png (the parchment layout), world36-4K.png (the whole world in one painting at one scale),
aldermoor-areas-atlas-v2.png and thornwood-v4.png (each area painted alone). Every map's plan starts from its cell and its
neighbours there. Rivers cross area edges as roads do, at the same place on both maps.

Thornwood there: dense old forest over most of it, open meadow on its west side towards Brindlemere; a river coming in from the
north (from between Highmarrow and Gallows Heath) and winding south through the eastern half into Autumn Hollow, with a stream
from the north-west joining it; the walled graveyard inside the wood, west of the river and north of the middle (thornwood-v4:
ruined round towers in its wall, an arched gate); a roofless ruined chapel across the river to the east.

## The rule

The author, 5 Dec: "let's make the roads and the rivers follow the same matching rules, and also the borders between the areas should
have, for example, the same types of forest."

- An outdoor map is 64 x 44 tiles by default (memory: map-size-and-roads); its exits sit on the edge facing each neighbour.
- **Roads** cross a shared edge at the same place on both maps: Brindlemere's east road leaves at rows 3-4, so Thornwood's comes in at
  rows 3-4. Along a north or south edge the place is the columns; along an east or west edge, the rows.
- **Rivers and streams** cross a shared edge the same way, at the same columns or rows, and the same width.
- **The land along a shared edge** is the same on both sides: forest meets the same forest, meadow meets meadow, a wall of trees meets a
  wall of trees. Each map's table row below says what its edges are, so the neighbour can match them.
- The first of two neighbours to be drawn sets all of this; the second follows it. This file is where it is written down.
- A road not open yet still shows on the map, closed (a signpost; the gate's words say why), as Brindlemere's are.

## Roads are safe; the wild is not

The author, 5 Dec: "you should be able to explore, but anything that is outside the roads could lead to battles". On every outdoor map
the roads and the places by them (a hut's yard, a lodge, a graveyard inside its wall) have no random fights; everything off the road
(woods, glades, meadows, riverbanks) is an encounter zone, its foes chosen by the area's danger. In the map data this is a set of
`zones` boxes covering the off-road ground (tools/maps/export_tmj.py, places file `zones`), no engine change.

## The old roads in the land (the Wardens' book)

story/drafts/BOOK-2-wardens-book.md (approved 28 Nov), chapters 3 and 6, put into the geography:
- **Thornreach roads** run straight where they can, paved with flat stones laid edge to edge, a ditch on each side; where the paving has
  gone the grass grows thinner along the line. The Thornreach road runs south-west from the old capital (Thornreach Ruins) through the
  farm country and the villages into the fens (Blackmire), and the dead of the Burning were carried along these roads to Thornwood: so
  the east-west road through Thornwood is a Thornreach road (from Mistral Downs to Brindlemere, the old waystation where two roads
  crossed). Lesser roads (to Highmarrow, to Autumn Hollow) are dirt.
- **Waystones** stand along every Thornreach road: tall grey stones cut square, a number on two faces, the leagues to the capital and
  the leagues to the next beacon; many fallen, many worn smooth. They are Easter eggs (author, 5 Dec): one on a map at most, and not on every map.
- **Beacons** stand roofless on hills along the roads; **waystations** (a well, a road too straight past the chapel) where two old roads
  crossed; **wardens' marks** (a notch at shoulder height on a tree, three stones by the path for water) can be looks along a road.
- **The waystones' numbers** (author, 5 Dec: yes): an area is about 4 leagues across, counted along the roads. The first number
  counts down to Thornreach Ruins: Thornwood is two areas from it, by Mistral Downs, so its one stone (fallen) reads 8. The
  second counts to the nearest beacon, to be placed when Mistral Downs is drawn.

## Placed so far

| Road or river | Edge | Place (tiles) | Set by | Open |
|---|---|---|---|---|
| Brindlemere - Larkspur Fields | Brindlemere north / Larkspur south | road columns 32-33 | Brindlemere | closed (the north gate) |
| Brindlemere - Thornwood | Brindlemere east / Thornwood west | road (the Thornreach road) rows 3-4 | Brindlemere | Chapter 1 |
| Brindlemere - Willowfen | Brindlemere south / Willowfen north | road columns 45-46 | Brindlemere | closed |
| Brindlemere - Wrecker's Coast | Brindlemere west / Wrecker's east | road rows 19-20 | Brindlemere | closed |
| Thornwood - Highmarrow | Thornwood north / Highmarrow south | road (dirt) columns 30-31; stream columns 6-7; river columns 52-54 | Thornwood (plan v2, 5 Dec) | closed until Chapter 2 |
| Thornwood - Mistral Downs | Thornwood east / Mistral west | the Thornreach road (paved) rows 8-9 | Thornwood (plan v2) | closed |
| Thornwood - Autumn Hollow | Thornwood south / Autumn north | road (dirt) columns 30-31; river columns 47-50 | Thornwood (plan v2) | closed |

The land along the edges (Thornwood plan v2): west, a wall of trees with the paved road (as Brindlemere's east edge); north, forest,
with meadow along the road in the west half; east, dense forest to the edge; south, dense forest, a few trees turning gold (Autumn
Hollow's wood beyond). Brindlemere's edges are to be read off its picture when its neighbours are drawn.

## For the author

- **The road to Highmarrow** (settled 5 Dec, the author: "The world map is the single source of truth"): Highmarrow is north of
  Thornwood, so Chapter 2 starts at Thornwood's north road; Brindlemere's north gate leads to Larkspur Fields, as its signpost says.