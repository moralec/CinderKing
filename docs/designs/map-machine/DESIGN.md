# The map machine: a painting in, a crisp pixel map out

Draft 2, 25 Nov 2026, after review 1 (`review-1.md`, 12 findings, each answered in the record). Author, 25 Nov: "I am interested in
making this somehow a machine we can just run and get the end result almost automatically. Input: the inspirational painted image ...
and out we get the final result." / "I suggest the objects (from a house to a barrel or a cart) have an expected grid size." / "Yes
lets build this."

## Why

Brindlemere v16 (built by hand by an agent from library pieces) proved the look: every pixel crisp, the walk grid kept. It also showed
what hand work gets wrong: buildings too small for their plots, a barrel bigger than a cart, roads that step in blocks, a wall erased
by background removal, reeds standing in the pond, 138 solid cells left bare. Each fix was manual. 36 areas and their dungeons need a
repeatable way.

## What it is

One command per area:
`python3 art/machine/run.py <area> --painting <png> --map <map key> (--grid <grid.json> | --size WxH) [--style "<look line>"] [--budget 3]`.
It writes everything into `art/machine/out/<area>/<run>/` and stops; nothing goes into the game, the queue or the shared library without
the author (D4). The size is never guessed from the painting (R2): `--grid` (an area already in the game) or `--size` is required, and
the painting is resampled to W*16 x H*16 for reading only.

## The size catalogue (R3-R5)

`art/library/sizes.json`, one entry per kind (the author's rule). Each kind has: `w`, `h` (the footprint the picture must fit
inside, in tiles), `base_h` (the bottom rows that are solid on the walk grid), `over_rows` (rows above the base that draw over Rowan:
roofs, tree tops), and for buildings `door: "front-centre"`. The **anchor** of an object is the bottom-left tile of its base. Library
entries get `cat_kind` (a catalogue key) and `region` (e.g. `cotswolds`, `crypt`); the existing pieces are re-tagged once, and the first
runs are expected to generate most pieces.

## The stages

1. **Read (vision, cloud).** The painting, with a numbered tile grid drawn over it (R12), is read by the game agent itself (author, 25 Nov: "why not doing the eyes ourselves"): `run.py read` writes
   `read/painting-grid.png` and `read/ask.md` (what to return) and stops; the agent looks and writes `plan.json`; `run.py build`
   continues. No API key, no per-call cost (R1). Reply: `plan.json`, the cell grid
   (when no `--grid`: floor, wall, water, road, grass, tall-grass, door, exit, stairs, void) and objects `{kind, x, y}` (the anchor
   tile; `kind` must be a catalogue key). Prompt and reply kept in the run folder.
2. **Rules on the plan (script).** Footprints from the catalogue; no two bases overlap; each kind on the cells it allows (reeds on a
   bank cell, never water; nothing on a door or exit); every door cell under a building's front-centre; exits on the edge. A break moves
   the object to the nearest legal anchor or goes to the report.
3. **Pieces (run folder first).** For each object: a library piece with the same `cat_kind` and `region` that fits its footprint; else
   generate it into the **run folder** (R10) with `rdgen.py --out <run>` at max(64 px, footprint) with `cutbg`, trim, then shrink by the
   whole-number factor that fits it inside the footprint (pixel art only shrinks by whole factors; R4); building prompts say "front door
   centred, front wall facing the viewer" and the door's column is then found once (vision) and stored as `door_dx` (R6). Ground
   tilesets: one fixed layout contract (the 16-tile corner set measured for v16), and each generated tileset is checked against it
   before use (R12).
3b. **Restyle (optional, per region; `restyle.py`).** Author, 26 Nov: "Let's wire that reference approach to the map making machine". When the region file has `restyle` (a reference picture of the set, what to take from it, the set's palette, which kinds: buildings by default), each generated piece is sent once to Gemini (OpenRouter) with two images: the Retro Diffusion original (shape, front view, doors and windows) and the reference (stone, roof colour, painting style). The reply is pixelated to the piece's fitted size in the region's palette with a 1 px outline; the Retro Diffusion fit is kept as `rd_src`, the door column is kept, and a failure falls back to the Retro Diffusion piece with a note. Each call is costed in `cost.jsonl` and counts against the run's budget (about $0.07). First used for Highmarrow r15 (region `highmarrow-set2`).
3c. **Sheets (`sheet.py`).** Author, 26 Nov: "a 2k standard landscape has the most area in Gemini so you can ask in a single generation to create an entire set and pick what works". One Gemini call (16:9, 2K) draws a list of small pieces in the style of the region's reference pictures on magenta; the script cuts them apart and writes a numbered contact sheet; the agent picks numbers and gives each a catalogue kind; `sheet.py pick` shrinks each to its footprint in the region palette plus the sheet's own colours. A plan object may carry `src` (a ready picture at game size), which pieces.py uses as it is. First used for Highmarrow r16 (crop plots, animals, carts, stalls: 38 objects, $0.10).
4. **Ground (script).** Dual-grid autotiling (each drawn tile chosen from the four cells at its corners) for two-type edges; where
   three types meet, a fixed priority (water under road under grass) decides. Colour shifts one palette entry at a time, per region,
   written in the region's style file (not tuned in code).
5. **Fill (script; R7).** Solid cells with no object get the region's filler (forest trees on an edge, shrubs, wall pieces in a
   dungeon) until under 5% of solid cells are bare.
6. **Assemble (script).** Each piece whole-pixel, bottom-centre on its footprint, door column on the door cell; never rescaled after
   step 3. Writes the map PNG, the over PNG (each piece's `over_rows`), and the game's own formats (R11): a fragment to merge into
   `data/paint.json` (`{map key: {image, over}}`) and the map's grid rows in the game's MAPS format.
7. **Check (script + vision; R8, R9).** Script checks: doors on door cells; nothing solid drawn over a walkable cell; bare solid cells
   under 5%; every piece inside its footprint; each piece's base rows at least 90% opaque (the lost wall). The agent compares the
   result with the painting (`check/side-by-side.png`, `check/ask.md`) and writes `check/problems.json`; `run.py fix` acts on it. Only problems the script checks tie to a piece trigger a regeneration of that piece; the best
   version of each piece is kept; at most **3 rounds**, at most **$3** per area; everything else goes to the report.
8. **Hand over.** `result.png`, `over.png`, the paint.json fragment, the MAPS rows, a side-by-side with the painting, a grid overlay,
   `report.md` (pieces reused, generated, cost, checks, problems left). The area's board card gets the pictures and goes to Under review.
   After the author's OK: the run's new pieces join the library (`status: approved`), and a standard light game card copies the files.

## Decisions

- D0. **The sizing rule** (author, 26 Nov: "the houses are too small. Let's make sure we have a consistent rule of sizing. We can do all relative to the main character"; chose doors at two-thirds of Rowan, as the Brindlemere cottages). H = Rowan's drawn height (37 px). `sizes.json` `scale` holds the rule (door 0.65 H, storey 0.9 H, a home at least 4 tiles wide) and each kind's `hero_h` [min, max] (picture height in H); build.py checks every placed piece (`off the size rule N`), and sheet.py sizes picked pieces to it. Landmarks stay at least 1.5x a town house.
- D1. Footprints from the size catalogue (with base, over rows, door, anchor), never from the generator or the painting.
- D2. Grid: `--grid` for areas in the game; otherwise read by vision on a numbered grid and checked by rules. The size is always given.
- D3. Fix loop: 3 rounds, $3 per area; only checked piece problems are regenerated; best kept; then stop and report.
- D4. The machine writes only its run folder; the library, the game, `sprints.json` and READY markers change only after the author.
- D5. The eyes are a plug-in (`--eyes agent|<opencode model>`): by default the game agent's own (read and check are pauses in the run:
  `read`, `build`, `fix`); an opencode vision model can take over once it scores as well as the agent on Brindlemere, whose traced grid
  is the answer key. Tested 25 Nov: GLM-5.3 in opencode takes no images (it says so); nemotron-3.5-super-vl-free tested on v16 with a
  numbered grid: 0 of 7 doors within one tile (2-14 tiles off; the church put on the far side of the road), the pond roughly right
  (eyes-test-nemotron.txt). So the agent is the eyes. Retro Diffusion for pieces, scripts for the rest. The game code that
  shows a map stays the local model's (one template light card).
- D6. Lives in `art/machine/` in the game repo; run folders kept.
- D7. Pilot order (R12): **Brindlemere v17 first** (its grid exists: CK89; one tileset contract already measured), then crypt floor 1
  with a dungeon wall tileset made once to the contract.

## Pass mark

No manual step between the command and the review pictures; every door on its cell; every piece inside its footprint with its base
rows 90% opaque; under 5% bare solid cells; under $3 an area; the author judges the look against v16.

## Not decided here

Interiors (the same machine with an interior style, later); regions beyond Cotswolds and crypt (each needs a style file and tilesets,
made by the first run of that region).
