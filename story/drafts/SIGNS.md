# Signs of Brindlemere (DRAFT, wired 27 Nov, to review)

Card CK-163 ("He should be able to read the sign"). The author's rule, 27 Nov: "The world should be alive without the character.
Some random notice or something for signs in the middle of the map. directions for signs close to the road." The author then said
"wire everything now": these words are in the game already (engine card V2SG, steps 810-811) and wait for his review here. To change a
sign, change its lines below and run the story compiler (`python3 tools/story/compile.py P --emit engine --out <dir>`): it reads this
file (STAGING "signs" in tools/story/emit_engine.py) and the words go into the pack as new text.

How the compiler reads it: a section `## <thing id>` is one sign; each line starting with `> ` is one page of it, in order (A turns
the page). Other lines are notes and are not read. A sign is narration: no name, no face. Each sentence starts a new row in the box.

Sources: the world map (game/data/WORLD.md: Brindlemere is (1, 3); north (1, 2) Larkspur Fields, east (2, 3) Thornwood, south (1, 4)
Willowfen, west (0, 3) Wrecker's Coast; the map's four roads leave north, east, south and west); story/LORE.md (the old Thornreach
road; the sea hag's false lights on Wrecker's Coast); story/COMPENDIUM.md (Brindlemere: its honey, its duck pond, the chapel of
Aurelan whose dawn bell rings for harvest and weddings; Mother Hesk's Harvest Home); the map (the beekeeper's house, the pond, the
Brass Kettle, Fenn's store). Nothing about Rowan, his father or the crypt.

---

## crossroads-sign

The signpost at the crossroads south of the Kettle, by the road (brindlemere#crossroads-sign, cell 36, 31): directions.

> An old signpost on the Thornreach road, its paint long gone grey.
> North: Larkspur Fields. East: Thornwood. South: Willowfen. West: Wrecker's Coast.
> Under WEST someone has scratched: "and mind the hag's lights."

## notice-sign

The board on a post beside Fenn's store, in the middle of the village (brindlemere#notice-sign, cell 55, 19): village notices.

> Notices, pinned three deep. The ink has run in the rain.
> HARVEST HOME at the chapel of Aurelan, the first dawn after the wheat is in. Bring a dish. Bring a bench.
> LOST: a brown goose that answers to Duchess. Last seen chasing the ducks off the pond. Ask at the Kettle.
> HONEY at the beekeeper's door. Knock gently. The bees do not like surprises.
