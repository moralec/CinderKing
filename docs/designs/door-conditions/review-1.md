# R3 door conditions: review 1

Cold review of DESIGN.md draft 1 against the working tree on `game-folder`, 1 Dec. 0 blockers, 6 should-fix, 6 nits.
The line references (`tiled.js`, `story.js` 159/186/213, `walk.js` 46-57/67/434-491/459) check out. The sample data matches
step 5: the start script sets `sample-errand` on (stage 0), Wren stands in `sample-hall#keeper`, and the hall's only door leads to
the yard. CinderKing's screen and saves are untouched as described.

## Findings

1. **should-fix: "presses A on" a shut exit or block cannot happen.** D1 and D2 say the `shut` line is said on A as well.
   But `systems/reach.js:46-51` only targets doors that have a `to` into a listed map. Exits and blocks are never an A target,
   and neither is a door with no `to`. **Fix:** drop "or presses A on" for exits and blocks, or add `reach.js` to the card
   as its own step.

2. **should-fix: the design leans on R2 checking maps, which R2 does not do.** D7: "`properties` … R2 checks maps against it".
   R2's D2 says "Maps: nothing new". So the new schema part has no reader: step 4's test only checks the file. **Fix:** either
   have `test/data-check.mjs` read `properties` (and say whose card that is), or ask R2 to add a map pass. Do not claim it.

3. **should-fix: the clash of two `to`s cannot be a "load error".** D5 makes differing pack and map `to`s a load error. But
   `parseMap` never sees the pack, and maps load one at a time on entry (`core/content.js:276`). Step 2 tests it in `shutBy`,
   which runs at walk time. **Fix:** check it in `loadMap` (it has `content.pack`) and in `data-check.mjs`, which loads every
   map. Do the same for a `shut` id missing from `texts.shut`, so it fails before the first walk into the way.

4. **should-fix: "shut with no line" means two different things.** A pack gate that is closed but has neither `do` nor `line`
   lets the hero through (`walk.js:10-13`, `gateDoes`). D2 makes a map-shut way with no `shut` solid. Both may be right, but
   D3's "one rule" should state the difference, and step 2's table should include both cases.

5. **should-fix: question 1 misses the word that already fits.** A pack gate's `until` already means "open while true"
   (`story.js:153-158`), which is exactly the map property's meaning. Using `when` turns a lock's polarity around (`story.js:204`).
   **Recommend `until`:** the same word, the same polarity and the same forms as the gates. This also ends the clash with the
   compiler's `opens`.

6. **should-fix: the Solarus copy is "from memory", but the study covers it.** solarus.md:221-222 (doors and teletransporters
   built in, `set_enabled` scripted) and :260-262 (door `opening_method`, `opening_condition`, `cannot_open_dialog`; teletransporter
   `destination_map`, `destination`). `cannot_open_dialog` is exactly `shut`. **Fix:** cite those lines. Also cite Tuxemon's
   `door` behaviour (tuxemon.md:297), the nearest thing it has to this.

7. **nit:** `shutBy(map, kind, name, state, pack)` cannot reach `texts.shut` without the content's texts. Add `texts`, or
   pass `content` in place of `pack`.

8. **nit:** step 1's "same objects as before plus `when: null, shut: null`" leaves out the new `to: null` on exits.

9. **nit:** `texts.shut` sits in `data/texts.json`, while `pack.texts` holds the books (`data-check.mjs:331`). Write
   "`data/texts.json` key `shut`" every time, so a reader does not look in the pack.

10. **nit:** the sample's new line, "Wren sent for me…", nearly repeats the start line, "The keeper sent for me…"
    (`S.json` `start`), and names her differently. Reword it, for example "I should hear what the keeper wants before I go out."

11. **nit:** D7's `export_tmj.py` and places-file keys serve only Q2's later CinderKing move, because the sample maps are written
    by hand. Leave them for Q2's step.

12. **nit: R1b** moves `game-v2/test/sample-game/`. Step 5's paths will change. Add the behaviour-pieces design's R1b line.

## Cross-design (for the record; fixed in the behaviour-pieces review)

R4 says R3 changes `core/story.js`. It does not (D4). The real clash is **`systems/walk.js`**: R3 step 3 and R4b step 5 both
change it. Both R3 step 4 and R4a step 4 add a part to `schema.json`, and R2 rewrites its `note`. The order is R2, R3, R4a, R4b.
