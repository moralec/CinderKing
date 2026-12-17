# Keepsakes of Brindlemere (approved 28 Nov; cut to four and put in containers 29 Nov, story/drafts/KEEPSAKES-V2.md, approved "Ok")

**Since 29 Nov** (the author: "they have to have some use... most of the things will be found in crates"): four keepsakes, each in a
barrel, crate or box (its picture `containers:<container>`, `containers:<container>-open` once searched; `painted`: a barrel, sack or jar already drawn on the map, no picture of its own, the author 29 Nov: "reuse the barrel that is already there" and "use the barrels that appear in the painting, not add new ones (just like we do with the doors)"; all four are painted since 29 Nov), each worth its XP when
found; the Carved Knight starts Pella's Knight. Cut: Smooth Stone, Jay's Feather, Corn Dolly, Waystation Token. The story compiler
reads the table and the `## quest` sections below (STAGING "keepsakes" in tools/story/emit_engine.py).

**Since 1 Dec** (design compiler-any-game, fixed ids): the table's 11th column, `id`, is the keepsake's id, written once and never
made from its name: the item is `<id>`, the thing on the map `ks-<id>` (the save's `used` and the bag hold them). A row with no id,
or an id used twice, stops the compile.

**Since 1 Dec** (design behaviour-pieces, D4): the column after `id`, `Title (loot screen)`, is the title of the loot screen the
keepsake's container opens. It was made from the Where column's first words until then; the four below are the titles it made.
A keepsake in a container with no title stops the compile.

Card CK-165 ("That is also an option to collect random items like rope and other simple things ... so the character can start
collecting"; "The world should be alive without the character"). The plan (sprints/PLAN-next-8h.md, block 3): a list of 8 for your
approval, then placed. Rope, torches and rations stay the shop's; keepsakes are things a village leaves lying about. Each one is a
thing on the map (A picks it up, "Rowan found ..."), then an item with a card in Items under a new heading **Keepsakes** (it counts
them: "Keepsakes 3/8"). Two sell to Mabel; the rest are only for keeping.

Each entry: the name (as the Items list shows it, at most 16 letters), where it lies, the card's line (`desc`: what it is) and what
Rowan thinks on Use (`use_note`, his voice, at most three rows of the card). Sources: story/LORE.md (Brindlemere was a waystation on
the Thornreach road; the Night of Ash; the champion rested here; Aurelan's dawn chapel; Mother Hesk's Harvest Home), story/COMPENDIUM.md
(the honey, the duck pond), the map (watermill, barn, chapel, beekeeper, waystation, the wheat). Nothing about the crypt or the plot;
two small winks at the lore (the penny, the knight) that only pay off later.

| # | Name | Where (container) | Card line (`desc`) | Rowan on Use (`use_note`) | Sells | Rowan picks it up | Container | XP | Quest | id | Title (loot screen) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Old Horseshoe | the barrel by Rowan's house (painted on the map) | A rusty horseshoe, three nails still in it. | Hung points-up, it keeps the luck in. Or Mabel would give me a coin for the iron. | Mabel, 1 gp | A rusty horseshoe, three nails still in it. Mabel at the store buys old iron; she'd give me a coin for it. | painted | 5 |  | old-horseshoe | THE BARREL |
| 2 | Thornreach Penny | a barrel by the Brass Kettle's door (painted on the map) | A blackened copper coin. The city on it burned long ago. | Old Hollis would know whose face this is. | Mabel, 2 gp | A blackened copper penny. The city stamped on it burned long before I was born. Old Hollis would know whose face this is. | painted | 5 |  | thornreach-penny | THE BARREL |
| 3 | Carved Knight | a feed sack by the barn door (painted on the map) | A wooden knight the size of my thumb, her sword snapped off. | Someone carved her armour with care. A lady knight, then. Somebody in Brindlemere lost her. | no | A wooden knight the size of my thumb. Her sword's snapped off. Somebody loved this once: I'll ask around who lost her. | painted | 5 | pellas-knight | carved-knight | THE FEED SACK |
| 4 | Candle Stub | a honey jar by the beekeeper's hives (painted on the map) | The stub of a beeswax dawn candle. | Smells of honey. A dawn candle belongs in the chapel, lit for a traveller. | no | The stub of a beeswax dawn candle. Its place is the chapel's candle rack, lit for someone on the road. | painted | 5 |  | candle-stub | THE HONEY JAR |

## teach containers-taught

After the first container Rowan searches, once, in the game-message box (dark, [yellow] words):

> Barrels, crates and chests often hold things. Search them with [A].

## quest pellas-knight

- name: The Wooden Knight
- giver: rowan
- journal: A little wooden knight from a feed sack by the barn, her sword snapped off. Someone carved her with care, and lost her a long time ago.
- asked: The knight might be Pella's. Her gran carved things like it.
- done: I gave Pella her knight back. Her gran said the knight who stayed here was a woman.

