# Engine v2, card SG (signs): Rowan reads the two signs of Brindlemere with A (steps 810-811)

The author, 27 Nov (board card CK-163): "He should be able to read the sign (lets log this for a round of small fixes)"; his
screenshot `assets/sign-unreadable.png` (A does nothing at the signpost). On what they say: "The world should be alive without the
character. Some random notice or something for signs in the middle of the map. directions for signs close to the road."

**No engine change is needed.** A sign is a thing of the pack (APPENDIX-A A4.3; things have no `kind`, a sign is simply a thing with
no sprite, like the bookshelf) at a spot, with one entry of narration pages: `{id, at, says: [{pages: [{text}, ...]}]}`. The walk
already does the rest (D17): A facing the cell of a thing runs its first true entry, `[{say: pages}]` with no speaker, and the talk box
draws a `{text}` page as narration (no name, no face). Step 811's test proves it on the real walk and map.

**The two signs** (painted on the map; `assets/the-two-signs.png`): the signpost by the road at the crossroads south of the Kettle
(spot `crossroads-sign`, cell 36,31: directions) and the notice board on a post by Fenn's store (spot `notice-sign`, cell 55,19:
village notices). Both posts are solid cells; Rowan reads them from the cell next to them. The east gate's small sign is part of the
gate and is not one of them.

**The words** are drafted in CinderKing `story/drafts/SIGNS.md` (directions to Brindlemere's real neighbours on the world map,
game/data/WORLD.md: north Larkspur Fields, east Thornwood, south Willowfen, west Wrecker's Coast; three village notices from the lore).
**Wired at once**: the author, 27 Nov, "wire everything now": the data steps use the drafted words now and the author reviews them
after (the drafts file is marked "wired 27 Nov, to review"). To change a word: edit SIGNS.md, rerun the story compiler, and install
the new `P.json`.

**How the data is made** (so a recompile gives the same pack): the story compiler's STAGING (CinderKing `tools/story/emit_engine.py`,
STAGING "signs") reads the words from SIGNS.md and writes the two things at the end of the pack's `things`, as new text listed for the
author in the emit report; until the map has the spots it writes no sign and reports a gap. The spots are also in the map machine's
marks (`art/machine/areas/brindlemere-painted.json` `spots` and `spots_on_solid`; `tools/maps/places/brindlemere.json`), so a new
export of the map keeps them. Those files are outside the build folder and already done; this card changes only the build's data:

- step 810: `data/maps/brindlemere.tmj` gets the two spots;
- step 811: `data/story/P.json` gets the two sign things (exactly the compiler's output, `assets/signs-811.json`).

Both are tested in Node (the map parsed by `core/tiled.js`; the real walk with stand-ins; `test/data-check.mjs`).
