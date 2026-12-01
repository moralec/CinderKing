# R3: doors, exits and blocks that open on a condition, written in the map

Draft 2, 1 Dec 2026, after review 1 (`review-1.md`: 0 blockers, 6 should-fix, 6 nits) and one finding from the R5 draft
(docs/designs/sample-chapter-2/DESIGN.md). Each finding is answered in the record, docs/design-records/door-conditions.md. Step R3
of the second refactor (docs/BACKLOG.md: "Doors and exits with conditions in the map data ('opens only after X'), no code").

Paths are from the repo root. `cinderking/` is CinderKing's game folder (R1). **After R1b**, `game-v2/` and
`game-v2/test/sample-game/` get new names; read the new ones. Line numbers are from the working tree on branch `game-folder`, 1 Dec.
The card chain order is R2, R3, R4a, R4b.

## What and why

Today a map object cannot hold a condition. `core/tiled.js` `parseMap` (lines 70-115) reads a door's `out`, `to` and `dir`, and only
the cells of an exit or a block. Everything that opens or shuts a way is in the **story pack**, which the story compiler writes from
the sheet:

- **Locks.** `core/story.js` `lockFor` (line 213): a door says its `line` and stays shut while `when` is true. `pack.doors` gives the
  line for a door that has no `to` ("Nobody home.").
- **Gates.** `gateAt` (line 159) keeps an exit or a block shut while `until` is false; the gate then says its `line` or runs its `do`.
  `closedBlocks` (line 186) makes the block of a closed gate solid.
- **An exit's destination is only in the pack.** `systems/walk.js:459` takes `to` from the exit's first gate, and throws "exit leads
  nowhere" when the exit has no gate.

So a game with no story sheet cannot make a door that opens "only after X", and cannot make an exit at all. R3 lets the author write
both on the Tiled object, as properties, with no code and no pack entry.

**What it copies.**
- **Solarus.** Doors and teletransporters are built-in entities, configured by data (solarus.md:221-222). The door's properties are
  `opening_method`, `opening_condition` and `cannot_open_dialog`; the teletransporter's are `destination_map` and `destination`
  (solarus.md:260-262). The real big-key door at `Z/data/maps/24.dat:4525-4531` has no code at all. We copy: the condition on the
  door itself (`until` = `opening_condition`), the line by id (`shut` = `cannot_open_dialog`), and the destination on the exit
  (`to` = `destination_map#destination`).
- **Tuxemon.** Conditions are custom properties on a Tiled object, all ANDed, checked again every time (tuxemon.md:237-281). Words
  are named by id (`translated_dialog <id>`, :276). Its `door` behaviour is `char_at` + `char_facing`, then `transition_teleport`
  (:297). We copy: a condition list on the object, ANDed and checked every time.
- **Not copied:** Solarus's `savegame_variable`, which remembers an opened door. Our condition is worked out every time, as
  Tuxemon's are, so saves do not change.

## Decisions

- **D1. Three properties, on three object kinds.** They are string properties on the Tiled object.
  - `until`, on a door, an exit or a block: the way is open while this condition is true. It is the word the gates already use, with
    the same meaning (`story.js:153-158`). A list is written with commas (`done:the-restless-crypt, has:iron-key`), and every part
    must be true. The forms are `core/cond.js`'s; there is no new form. With no `until`, the way is open, as today.
  - `shut`, on the same three kinds: the id of a line in **`data/texts.json`, key `shut`** (`"shut": {"see-keeper": "…"}`). It is not
    in the pack's `texts`, which hold the books. No words go in the map or in code.
  - `to`, on an exit (doors have it already): where the exit leads, `map#place`.
- **D2. What "shut" does on screen.**
  - **A door:** walking into it, walking into the wall beside it (step 892's rule) or pressing A on it (`systems/reach.js:46-51`
    targets doors that have a `to`). The hero does not move, and the `shut` line is said if there is one.
  - **An exit:** walking into it. It is never an A target.
  - **A block:** its cells are solid, through `systems/map.js` `setBlocks`. Walking into it says the line. It is never an A target.
  - **A map way that is shut and has no `shut` line is solid and says nothing.** That is Solarus's door with no
    `cannot_open_dialog`. A pack gate behaves differently, and stays as it is: a closed gate that has neither `line` nor `do` lets
    the hero through (`walk.js:10-13`, `gateDoes`).
- **D3. One answer from two sources: the pack first, then the map; the way opens only when both let it.**
  - **A door:** `lockFor` first, unchanged. If it gives no line, the door's `until`, then its `to`.
  - **An exit:** `gateAt` first, unchanged. If the gate is open, the exit's `until`. The destination is the pack gate's `to`, else the
    exit's `to`.
  - **A block:** solid if the pack closes it **or** its `until` is false.

  Every CinderKing gate and lock therefore answers exactly as today, and the story's line is said in place of the map's.
- **D4. Where the code goes.** A new small file, `core/passage.js`, holds the rule, with no Phaser in it:
  - `shutBy(map, kind, name, state, content)` returns `null` (open) or `{steps}`: the pack's `do` or line, or
    `[{say: [content.texts.shut[id]]}]`, or `[]` for a way that is shut and silent;
  - `closedOn(map, state, content)` returns the names of the closed blocks, from both sources.

  `systems/walk.js` calls these in place of `lockFor`, `gateAt` and `closedBlocks`. `core/story.js` does not change.
- **D5. Errors before the first walk.**
  - **When a map loads,** `parseMap` checks each `until` with `cond.parse`. A bad one fails as `map "<id>": door "<name>" has until
    "<text>": unknown condition`.
  - **When the map is added,** `loadMap` (`core/content.js:276`, which has `content.pack` and `content.texts`) fails:
    - on a `shut` id that is not in `data/texts.json` `shut`;
    - on an exit whose pack gate and map object both give a `to`, and the two differ.
  - **The suite's data check** (`game-v2/test/data-check.mjs`) runs the same checks on every map before the game runs (Claude-side).
  - An exit with no `to` from either source keeps the old "exit leads nowhere" error.
- **D6. Saves.** There is no new state: the way is worked out from flags, quests and bag every time. Every save in `tests/saves/`
  loads and walks as before.
- **D7. The tools, written by Claude after the card lands, not by the card.**
  - **`game-v2/core/schema.json` is not changed.** R2 checks no maps ("Maps: nothing new", docs/designs/schema-check/DESIGN.md:43), so a list of properties there would have no
    reader. The checks live in `loadMap` and `data-check.mjs`.
  - **The story compiler.** `tools/story/emit_engine.py` reads the map exports (line 113). It learns to read each object's `until`
    and check it as it checks a pack condition (`conds.py`), so a flag used only by a map way counts as read, and a misspelt flag is
    an error. It also checks each `shut` id against the game's `data/texts.json`.
  - **The suite's map reader.** `tests/lib/v2data.mjs` `parseTmj` reads the three properties.
  - **The sample's map writer.** `board/designs/sample-coast/write_tmj.py` writes the sample maps. It learns `until`, `shut` and an
    exit's `to`, so that running it again keeps them. R5 extends the same script.
  - `tools/maps/export_tmj.py` does not change in R3. It writes CinderKing's maps, and that waits for D11.
- **D8. CinderKing is not moved over in R3.** Its gates and its lock stay in the pack, so its screen and its built `data/` do not
  change.

## Decisions taken by the reference-engine rule

The author's rule (1 Dec): an open question is decided by what Solarus or Tuxemon does; if they differ, the simpler one for a game
folder that is data only.

- **D9. The property's name is `until`.**
  - Solarus calls it `opening_condition`, and Tuxemon `cond1`, `cond2`, …. Both mean "the way works while this holds", which is what
    our gates' `until` already means.
  - Copying the meaning under the word the game folder already uses gives one word with one meaning. `when` would reverse the
    meaning of a lock's `when` (`story.js:204`), and `opens` is already the compiler's word for a gate's opening line.
  - The R5 draft says `when`; it follows this name.
- **D10. Who says the `shut` line: nobody named.** Solarus's `cannot_open_dialog` and Tuxemon's `translated_dialog` both name a line
  only, with no speaker on the map object. So a `shut` line is run as `{say: [line]}` with no `who`, as a lock line is today. The
  game's own box rules then decide how it looks. There is no `shut-who`.
- **D11. CinderKing's exits move into its maps, but later.** Solarus puts the destination on the teletransporter, and Tuxemon puts it
  on the map event: the destination belongs in the map. So CinderKing's east road `to` and its block move there. It is done in a
  step of its own when Chapter 1's Thornwood map is made, with `export_tmj.py` and the places file. The sheet's `staging.gates`
  then keeps only the lines. R3 itself changes no CinderKing file.
- **D12. A shut way with no line.**
  - **A map way:** solid and silent (Solarus: a door whose condition fails, with no `cannot_open_dialog`, stays closed).
  - **A pack gate:** keeps today's behaviour. A closed gate with no `line` and no `do` lets the hero through. Changing it would
    change CinderKing's compiled pack, which R3 must not do.

## The card (four steps; step numbers follow R2's)

Each step changes one file, and has a step page, a reference diff and a Node test, run red, then green (as
`sprints/cards/v2-later-first/`).

| step | file | what | the test passes when |
|---|---|---|---|
| 1 | `core/tiled.js` | `parseMap` reads `until` (comma list, trimmed; `null` when absent) and `shut` (`null`) on doors, exits and blocks, and `to` (`null`) on exits. It checks `until` with `cond.parse` (D5). | A made-up map gives each property back. A bad condition throws, naming the map and the object. Every CinderKing map and sample map parses to the same objects as before, plus `until: null` and `shut: null`, and `to: null` on exits. |
| 2 | `core/passage.js` (new) | `shutBy` and `closedOn` (D3, D4, D12) | On a stand-in content, for each kind: pack shut, map shut, both shut, neither. The line comes from `texts.shut`. A map way with no `shut` gives `[]` (solid and silent). A pack gate with neither `line` nor `do` lets the hero through. The exit's destination comes from the pack first, then the map. |
| 3 | `core/content.js` | `loadMap` runs D5's two checks | A `shut` id missing from `texts.shut` throws, naming the map, the object and the id. Two different `to`s for one exit throw. Every CinderKing map and sample map still loads. |
| 4 | `systems/walk.js` | The door path, exit path, block path and side-of-door path (lines 46-57, 434-491), the A path through `throughDoor` (line 237) and `refresh` (line 67) call `passage.js`. | On the walk fixture with a stand-in map: a shut door says its line and the hero stays, by walking and by A; once the flag is set, he goes through. A silent shut exit does nothing. A map exit with its own `to` and no gate is travelled. On CinderKing's data with kept saves P-1 to P-8, every door and exit answers as before (the same line, the same destination). |

**`systems/walk.js` is shared with R4b's step 5.** R3 lands first; R4b's reference diff is made on the tree after R3 has landed (the
cards-same-file rule).

**After landing (Claude):**
- D7's changes: `data-check.mjs`, `emit_engine.py`, `parseTmj` and `write_tmj.py`.
- The sample game's data, written by running `write_tmj.py` again, never by editing a `.tmj` by hand:
  - the hall's door gets `until = not:stage:sample-errand:0` and `shut = see-keeper`;
  - `data/texts.json` gets `shut.see-keeper` = "I should hear what the keeper wants before I go out."
- `game-v2/README.md`: the map properties.

## How we know it works

- **The screen change (the sample game only).** Start a new game. Tamsin walks to the hall door before she speaks to the keeper:
  the line "I should hear what the keeper wants…" is shown, and she stays in. She talks to the keeper (stage 1), walks to the door,
  and goes out to the yard. Checked in the browser on the sample build; the handheld is not needed.
- **CinderKing does not change.**
  - The rebuilt `ship/` has the same `data/` and `assets/` files, hash for hash, as before the card; only engine `.js` files differ.
  - The v2 suite, the story tests, `data-check.mjs` on both games, every landed step test and every review test pass as before.
  - `lift.boundary` passes: there is no game name in `core/passage.js`.

## Risks

- **`walk.js`** is the busiest system file, and the one R4b also changes. A slip in the side-of-door path would let the hero walk
  through a locked door. Step 4's test walks every CinderKing door with the kept saves.
- **Two sources can shut one way.** D3 gives one answer, and the pack's line always wins over the map's.
- **Commas in `until`.** No condition form holds a comma today (`cond.js`), so splitting on commas is safe. A future form must not
  use one.
