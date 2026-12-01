# The story compiler

An approved script in, a chapter's story pack out. The compiler reads a chapter's sheet, checks every word of it against
the approved script, and writes the pack the engine loads. It takes any chapter of any game, and reads two folders only:
the game sources and the game folder. No folder outside them is opened.

Designs: `docs/designs/script-compiler/DESIGN.md` (the sheet, quotes, coverage) and
`docs/designs/compiler-any-game/design.md` (any game and chapter; phases 0 to 3 are built).

## The command

```text
python3 tools/story/compile.py <chapter> --out <dir>
        [--root <game sources>] [--content <game folder>] [--maps <folder>]... [--saves <folder>] [--sheet <file>]

python3 tools/story/compile.py P --out <dir>
python3 tools/story/compile.py S --root tools/story/tests/sample-game --content game-v2/test/sample-game --out <dir>
```

| Option | What it is | Default |
|---|---|---|
| `<chapter>` | the chapter id, as `packs` of the game's `data/game.json` lists it (`P`) | none |
| `--out` | where the outputs go | none: it is needed |
| `--root` | the **game sources**: the folder that holds `story/` | this repository |
| `--content` | the **game folder**: the one that holds `data/` and `assets/` | `game-v2` beside this tool |
| `--maps` | a folder of exported `.tmj` maps to read before the game folder's own; may be given several times | none |
| `--saves` | the kept saves the lost-id check reads | `<root>/tests/saves`, when it exists |
| `--sheet` | the sheet | `<root>/story/sheets/<chapter>.json` |
| `--emit engine` | accepted and does nothing, so that old commands still run | |

`--emit phaser` and `--build` stop with one line: the old emitter, which wrote into an old build of the game, is retired
and lives on the branch `prologue-frozen`.

It writes into `--out`: `<chapter>.json` (the pack), `items.<chapter>.json` (the chapter's new items),
`emit-engine-report.md` (errors, what each scene became, the sheet's notes, the kept saves, gaps, warnings, new text) and
`story-tree-<chapter>.html`. Exit 0: the pack is written. Exit 1: errors, and no pack.

## What it reads

```text
 <root>/story/sheets/<chapter>.json   the chapter's sheet: scenes, staging, notes
 <root>/<script>                      the script the sheet names in "script"
 <root>/story/quests.json             the game's quest declarations
 <root>/story/drafts/*.md             the drafts the sheet's setup names
 <root>/story/titles.json, flags.json titles that are not narration; the plain story flags
 <root>/tests/saves/*.json            the game's kept saves, when the folder exists

 <content>/data/game.json             the packs the game lists, and the files below (its "files")
 <content>/data/cast.json, items.json, covers.json, audio.json, overlays.json, srd/items.json, srd/monsters.json
 <content>/data/backdrops.json, shops.json, vistas.json   when they exist
 <content>/data/maps/*.tmj            the maps: spots, doors, exits, blocks, zones
 <content>/<file of each other listed pack>               for the lost-id check
 <content>/dev/book-pics/*.png        a book's pictures, when the folder exists
```

`sources.py` (the class `Sources`) is the one place that asks the game folder: is there such a person, item, monster or
cover; who may speak; who has a portrait; how long is a quest; which packs are listed.

## The sheet

`story/sheets/<chapter>.json`, `"sheet": 3` (version 2 is still read). A string in it is a quote of the script (or of a file
the sheet lists under `quotable`, which must be under `--root`), or `{"new": "..."}`, which the report lists for the
author. `{"kept": true}` is gone: write the string. Version 3 adds two top-level keys.

### `staging`: the setup

What the scenes' prose means for the engine. Every key is optional; a sheet with no `staging` compiles on the defaults. An
unknown key is an error.

| Key | Holds | Default |
|---|---|---|
| `title` | the chapter's title: a quote, or `{"new": ...}` | the chapter id, with a warning |
| `start` | the commands run on New game (the game's first pack only) | `[]` |
| `maps` | a script's place name to a map id | `{}` |
| `places` | where each person stands, with `when` | `[]` |
| `gates` | each exit's target and block, by map | `{}` |
| `spans` | a flag and the flag that ends it | `{}` |
| `events` | what each of the scenes' events becomes (a trigger, a scene, encounters, a cover) | `{}` |
| `not_data` | events that are art, not data; each becomes a line in the report | `{}` |
| `triggers` | triggers written out in full | `[]` |
| `scenes` | command lists by scene id | `{}` |
| `patches`, `lights` | map patches; overlays by map and condition | `[]` |
| `doors` | a closed door's line, by `map#door` or `*` | `{}` |
| `items` | the chapter's new items: item type, icon | `{}` |
| `signs`, `scenery`, `looks`, `library`, `chapel` | `{"file", "at": {thing id: "map#spot"}}`: a signs draft and where its things stand (`library` also `shelves`, `chapel` also `candles`) | not there |
| `cellar` | `{"file", "map", "while", "backdrop"}`: the one searches draft | not there |
| `containers`, `keepsakes`, `follow-ups`, `observations`, `voice`, `talks`, `tips` | `{"file"}`: one draft each (`keepsakes` also `map`) | not there |
| `thoughts` | `{"who", "mood", "roads", "lines"}`: the hero's voice | not there |

Three things are written in a way of their own:

*   **Words of the sheet.** `{"ref": {"scene": 6, "event": "night", "lo": 1, "hi": 4}}` stands for pages of an event of a
    scene (`field`, `lo`, `hi` and `who` are optional; `field` is `pages` unless written). The setup holds no player words of
    its own but the title and a door's line.
*   **The quest a scene gives.** `{"quest-of": 7}` is the quest that scene 7's `gives_quest` turns on.
*   **Notes.** A `"//"` string is a note beside an entry. It is allowed in any object of the setup and is skipped wherever
    the setup is read.

### `notes`

A list of strings for the report: what the setup assumes, and what the pack cannot carry yet.

## The quest declarations

One file per game, `<root>/story/quests.json`; a game with no quests needs none.

```json
{ "quests": 1, "list": { "cellar-rats": {
    "name": "Rats in the Kettle", "kind": "side", "chapter": "P", "pack": "P",
    "giver": "pella-thrushcombe", "reward": {"xp": 50, "gold": 10}, "pays_gold": true,
    "steps": [ {"type": "talk", "npc": "pella-thrushcombe"},
               {"type": "defeat", "monster": "giant-rat", "as": "the Ham Thief",
                "fight": {"id": "ham-thief", "at": "kettle-cellar#crates", "monster": "ham-thief", "backdrop": "cellar", "search": "crates"}},
               {"type": "talk", "npc": "pella-thrushcombe"} ] } } }
```

| Field | Needed | Meaning |
|---|---|---|
| `name` | yes, unless `from` | player text: a quote, or `{"new": ...}` |
| `kind` | yes | `"main"` or `"side"` |
| `chapter` | yes | the label the record carries (`"P"`, `1`); the engine reads it only for `chapter-N` |
| `pack` | yes | the chapter whose pack holds the quest's record; it must be listed in `packs` |
| `giver` | no | a person id |
| `reward`, `pays_gold` | no | `{"xp", "gold"}`, given on the last talk step; the gold only when `pays_gold` is true |
| `from` | no | a draft under `--root`: the name and the giver are read from its `## quest <id>` section, and may not be written here |
| `steps` | no | a list of steps; without it the quest has no known length |

A step is `talk` (`npc`), `fetch` (`find`: `{"id", "at", "sprite"}`, the thing its find is), `defeat` (`monster`; `as`, the
monster's name here; `fight`: `{"id", "at"}` and optionally `monster`, `backdrop`, `sprite`, `search`, the thing A starts the
fight on) or `open`.

*   A quest's record is written into one pack: the one `pack` names. Another chapter may give words to its steps (talks,
    things, journal lines); the record is not written again.
*   `name` and `as` are checked as player text when the quest's own pack is compiled.
*   The declaration does not say how a quest starts. Content turns it on: a `quest ... on` command in the setup's `start` or
    in a trigger, or a scene's `gives_quest`.
*   A quest a scene names and nobody declares stops the compile.

## Ids a save holds

A follow-up reply's id is one `- id:` line in its section of the follow-ups draft; a keepsake's id is the last column of the
keepsakes table; a `## mark` section of the talks draft names answers by id (`- attach:`). An id is written once and never
made from the words. A missing or repeated id stops the compile.

**The lost-id check.** Every id in a kept save's `asked`, `used` and `flags` must still be in the pack being written or in
another pack the game lists. A miss stops the compile and names the save, the list and the id. An id may go only when the
author says so; the kept save is then made again.

## How to add a chapter

1.  **List it.** Add one line to `packs` in `<content>/data/game.json`. A chapter that is not listed does not compile; the
    message prints the line to add. A later chapter names the flag that starts it:
    `{ "chapter": "C1", "file": "data/story/C1.json", "begins": "left-for-thornwood" }`. A chapter may be listed before its
    first compile.
2.  **Declare its quests** in `story/quests.json`, with `"pack": "<chapter>"`.
3.  **Write the sheet**, `story/sheets/<chapter>.json`, from the approved script, with its `staging`.
4.  **Compile**, read the report, and install the pack.

**The first pack and a later pack.** The game's first listed pack is written as ever. A later pack differs in two keys,
because of how the engine joins packs:

*   its `from` holds `sheet`, `script` and `vocab` one level down, under its own chapter id
    (`"from": {"C1": {"sheet": ..., "script": ..., "vocab": 1}}`), so that the join finds no repeated key. Nothing in the
    engine reads `from`; the joined one holds the first pack's three fields and one key for each later pack;
*   its `start` is `[]`: the engine runs the first pack's only. A setup `start`, or an `intro` or `tutorial` of its `voice`
    draft, stops the compile; use a trigger instead, or the gate that sets the chapter's flag.

The mark that keeps a later chapter's entries out of the earlier one (the `begins` flag added to each entry) is phase 4a
of the design and is not built yet.

## How to install a pack

By hand, as ever:

```text
cp <dir>/<chapter>.json <dir>/items.<chapter>.json <content>/data/story/
```

The compile installs nothing. The byte gate compares with the installed files.

## The tests

```text
cd tools/story/tests && python3 -m unittest             # all of them
cd tools/story/tests && python3 -m unittest test_gate   # the byte gate
python3 tools/story/tests/stub.py <scratch>             # the stub Chapter 1: build its tree, compile, install
node tools/story/tests/load_packs.mjs game-v2 <scratch>/content   # both packs through the engine's own loader
```

*   **The byte gate** (`test_gate.py`): the Prologue compiled into a scratch folder is the committed
    `game-v2/data/story/P.json` and `items.P.json`, byte for byte, with `HOME` set to an empty folder. The suite runs it as
    `lift.compiler.gate`, and all the unit tests as `lift.compiler.unit`.
*   **The sample game** (`tests/sample-game/story/`): the sources of the small game in `game-v2/test/sample-game`. Its sheet
    has no `staging`.
*   **The stub Chapter 1** (`tests/data/stub-c1/`, `tests/stub.py`): a small second chapter for CinderKing, compiled in a
    scratch tree beside the Prologue's committed pack. It is a test fixture and is never installed in the game.
