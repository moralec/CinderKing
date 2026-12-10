# Cards V2M1 and V2M2, after landing: CinderKing's data switch (written, not applied)

Design map-screen (`docs/designs/map-screen/design.md`, approved 8 Dec 2026). **Apply only after V2M2 has landed** (steps 983-987
committed by the pipeline). Before step 985 the engine does not read `files.world`; before step 987 no page answers X. V2M1's step 984
already sets CinderKing's `data/game.json` to save 3, so this switch does not touch the save.

Already in the repo, inert (nothing names them yet): `cinderking/data/world.json` (the 36 areas of story/WORLD-ROADS.md;
Brindlemere's and Thornwood's maps and rooms) and `cinderking/assets/world/aldermoor.png`, `aldermoor-grey.png` (made by
`art/machine/world_map.py`; PROVENANCE rows written). **Commit them before V2M2 runs**: step 986's test reads `data/world.json` and
the two pictures from the laid-out build.

## The switch: `data-switch.patch` (this folder), from the repo root: `patch -p1 < sprints/cards/v2-map-m2/data-switch.patch`

1. `cinderking/data/game.json` `files`: `"world": "data/world.json"` after `vistas`.
2. `cinderking/data/layouts.json`: `controls.rows.step` 40 -> **34** (five rows at 52, 86, 120, 154, 188: clear of the "(B) Back"
   corner at 219); `worldmap` at the end, the design's look (the world at 10,22).
3. `cinderking/data/texts.json` `controls_page.rows`: after B, `{"sign": "disc", "mark": "X", "what": "Map", "keys": ["C"], "pad": ["X"]}`.

The patch was made against the working tree of 8 Dec (game.json, layouts.json and texts.json carried other uncommitted changes then);
if a hunk is refused, make the three changes by hand: they are all above.

**Checked** on a scratch copy (the engine at V2M2's reference, CinderKing's data with the patch applied, 8 Dec): data-check "all good";
New game, C: Brindlemere's area page (the four road names, the mark on Rowan); C: the world (Brindlemere in colour, framed); C: back
to the walk; the Controls page with the five rows; no errors.

## Still open after the switch

- **The handheld's X button** (design "The button"): read on the RG40XXV which browser pad number X gives (e.g. log
  `navigator.getGamepads()[0].buttons` pressed), check that `cinderking.gptk` sends nothing the game reads for X, then add that
  number to `config.js PAD.buttons` as `'map'` (one line). Until then the map opens with C on a keyboard only.
