# Map fixes: the purple key, pixelated pieces, the hidden shield (27 Nov)

The author, 27 Nov: "We need to work on some of the elements that are super pixelated, and on some purple background that was not
removed totally (so trees has purple shadows, while some other elements have clearly been partially erased)". Then: Orwyn's shield
could not be found, and "cut the entire map in small sections, use a visual model to check them, and then correct what it finds".

Rebuilt runs (same plan, same pieces' places): Brindlemere `art/machine/out/brindlemere/r05` (from r04), Rowan's house
`rowan-house/r04` (from r03), the Brass Kettle `brass-kettle/r03` (from r02), Fenn's Store `fenn-store/r03` (from r02); re-exported
with `tools/maps/export_tmj.py` into `game-v2/data/maps/*.tmj` and `game-v2/assets/maps/*.png`. Walk grids, doors, exits, blocks and
zones are identical to before (checked cell by cell on the .tmj files and on maps-rows.json); the only object that moved is the
spot `reeds` (below). Nothing committed.

## 1. The purple: one shared keyer

**What was wrong.** Seven places keyed magenta with ImageMagick's RGB fuzz: `restyle.pixelate` (`-fuzz 18%` corner flood, or
`-fuzz 22% -opaque #FF00FF` for `cut='all'`, used by `paint_vector.py` for the twelve buildings), `art/library/tools/rdgen.py`
(corner flood at 12%, every Retro Diffusion piece), `sheet.py` (22%), the Highmarrow set scripts (18%), plus the after-the-fact
patches `pieces.defringe`, `clear_bg`, `shadow_cut`. An RGB distance to pure magenta leaves the blended edge pixels and every soft
shadow painted on the magenta (pink-purple tree rims and purple tree shadows), and Retro Diffusion's "magenta" is often a dull plum
or hot pink, so the fuzz either missed it or reached real browns and reds.

**What changed.** `art/machine/keyer.py`, used for every piece of these four maps and now by the machine's own cut points:
- the background colour is measured (median of the border), not assumed;
- background = pixels whose chroma (Cb, Cr) lies within 0.38 of the background's chroma and near its luma, or that are the
  background darkened (s x bg in RGB to 9%, same hue within 18 degrees), reached from the border by a flood; plus near-exact
  pockets anywhere. Paint inside a piece (lavender, red flowers, a red cart wheel) is never reached;
- a shadow painted on the magenta becomes black with one translucent level (alpha 84), never tinted;
- kept pixels within 3 px of the background are despilled (r and b no higher than g); a pixel that is mostly cast takes its nearest
  clean neighbour's colour;
- alpha stays 1-bit for the piece (`pixelate` reduces the piece and its shadow apart, once, with a box filter);
- `repair()` cleans pieces whose originals were not kept (both trees, the library props): cast pixels reached from the outside
  become shadow (dark) or are cleared (mostly magenta) or despilled; `specks=True` fixes lone magenta pixels inside a canopy.

Proof: `trees-meadow.png`, `trees-south-woods.png`, `chapel-oaks.png`, `woods-edge-strips.png` (before | after, 3x). The keyer's own
check (`keyer.purple_count`: cast pixels touching the outside) went from 38 (oak) and 91 (beech) to 0; all twelve buildings 0-3 to 0.

**The "partly erased" building.** Every building was keyed again from its painting and compared mask to mask with the old piece:
no building lost more than its one-pixel rim (13-118 px, all edge fringe, see `rowan-house.png`). The building in the south-east
with half a roof is the waystation ruin, painted roofless on purpose (`vectors/waystation-ruin.json`: "roofless walls ... one broken
gable"), `waystation-ruin.png`. The real erasures were in the interiors' small pieces: on the first try the new keyer itself turned
Rowan's brown cloak into a grey ghost (a brown close to a darkened plum background); the shadow test was tightened (hue + 9%) and
the cloak is brown again (`room-rowan-house.png`). The clay pot's maroon body is kept with `rekey_run.py --keep-dark pot`.

## 2. Pixelation: pieces bigger than the world's pixels

The world is drawn at 1 px = 1 game px (the 1.5x scale was approved by drawing pieces bigger, CK-162). `art/machine/pixsize.py
<run>` measures every placed piece (block test for whole-factor enlargements + mean run length against the run's buildings).

| Piece | Where | Size before | Cause | Fix |
|---|---|---|---|---|
| cart (Kettle) | Brindlemere 35,20 | 2.0 | `r04/scripts/props.py`: shrunk x2 then `-filter point -resize 200%` | Retro Diffusion's own 50 x 27 picture used 1:1 (`cart-kettle.png`) |
| hay bale x2 | 4,9 and 12,2 | 2.0 | same | keyed from the r04 original, box-reduced once to 28 x 29 (`hay-barn.png`) |
| vegetable rows | Rowan's garden 48,29 | 2.0 | same | same, 28 x 28 (`veg-pumpkins-sheep.png`) |
| woodpile | Hollis's hut 3,33 | 2.0 | same | same, 44 x 24 at 1:1 (`woodpile-hollis.png`) |
| sheep x3, flower cart, pumpkins, cow, hens, dog, cat, ... (Cotswold set) | Brindlemere | 1.0, but shrunk by nearest neighbour x2-5 (pixels dropped: crude, jaggy) | `cotswold-set/fit` | keyed from the originals as returned, box-reduced once to the same size |
| every interior piece (flower pot x4, bed, table, stools, baskets, barrels, kegs, shelves, counter, rug, cloak, ...) | the three rooms | 1.0, shrunk by nearest x2-4 | `pieces.fit` | `art/machine/rekey_run.py <run>`: keyed (or repaired) and box-reduced once to the same size (`room-*.png`) |

After: no piece measures above 1.0 by the block test. The bench, signpost and hearth read 1.4 on run length only: flat planks and
stone in native pictures, not enlargements.

## 3. Orwyn's shield

The spot `reeds` was 29,29, inside the reed clump: the reeds' tops are in the over layer and covered the 16 px shield. Moved to
28,30 (`tools/maps/places/brindlemere.json`): the grass cell at the clump's south foot, water on its west, no over-layer pixel on it,
walkable. `shield-visible.png` is the game in headless Chromium with Rowan beside it (`reeds-shield-spot.png`: before | after).
`game-v2/test/review/r22-main-handlers.mjs` read the shield's cell as a fixed 29,30 / 29,29; it now reads the spot from
brindlemere.tmj and stands Rowan on a walkable neighbour. The story pack was re-emitted (`tools/story/compile.py P --emit engine`;
P.json unchanged, the shield is `brindlemere#reeds`).

## 4. Inspection by sections

`tools/maps/inspect_map.py <map.png> [<over.png>]` cuts the map as the player sees it into 160 x 120 sections (3x, overlapping by
32 x 24) under `sections/<map>/`, with a contact sheet and 2 x 2 quads, and prints its checklist. Findings and what was done:
`inspection-brindlemere.md`, `inspection-rowan-house.md`, `inspection-brass-kettle.md`, `inspection-fenn-store.md`. Fixed from it
through the machine: the lone magenta pixel in every tree, the hard-edged undergrowth strips along the map's border.

## Checks

- walk grids before/after: identical on all four maps (maps-rows.json and the .tmj walk layers); doors, exits, block, zones identical.
- `node game-v2/test/data-check.mjs`: all good.
- `node tests/run.mjs --v2 --game game-v2`: 12 pass, 1 fail. v2.boot, v2.screen, v2.text, v2.walk, v2.doors, v2.hud, v2.talk, engine.drawn
  and the story page checks pass. story.play.P plays past "the find: oak-shield", then stops at step 22 "wearing the gear": no Start menu
  in the hook (pages/menu.js, card v2-pages-a). That is engine work, nothing to do with the maps.
- `node game-v2/test/review/r22-main-handlers.mjs`: PASS.

## What is left

- The Kettle's cellar stairs: Retro Diffusion drew them as 16 px art in 4 x 4 blocks; each drawn pixel still covers about 2 map px.
  Needs a new picture (no native source exists).
- Rowan's clay pot: body dim (drawn close to its own background colour); regenerate.
- Pieces with no original kept were repaired, not keyed (trees, library props, some interior pieces); a few warm-pink rim pixels
  remain on the Kettle's tankard shelf.
- Layout and picture matters found by the inspection (not keyer work): the woodpile over the west road's edge, the mill's water 2 px
  short of the stream, Fenn's outlined doorstep, the ruin's path stub, Orwyn's "fishing nets" (could read as hanging cloth: the
  author's call), the Fenn rope coil too small to read.
- The machine's other cut points now call the keyer too: `restyle.pixelate` (so `paint_vector.py` and every restyle), `pieces.fit`
  (`keyer.repair` in place of `defringe`), `sheet.py`'s cut, `art/library/tools/rdgen.py`'s `cutbg` (checked: restyle.pixelate on
  Hollis's painting gives the same picture, pixel for pixel, as the rekeyed piece). Old run scripts under `out/highmarrow/*/scripts`
  keep their own fuzz cuts (history, not rerun). `sheet.py`'s palette step still blanks magenta with a fuzz before counting colours
  (it only picks colours, cuts nothing).
