# The story compiler

An approved script in, a chapter's story pack out. The compiler reads a chapter's sheet, checks every word of it against
the approved script, and writes the pack the engine loads. It takes any chapter of any game, and reads two folders only:
the game sources and the game folder. No folder outside them is opened.

Designs: `docs/designs/script-compiler/DESIGN.md` (the sheet, quotes, coverage) and
`docs/designs/compiler-any-game/design.md` (any game and chapter; phases 0 to 6 are built).

## The command

```text
python3 tools/story/compile.py <chapter> --out <dir> --content <game folder>
        [--root <game sources>] [--maps <folder>]... [--saves <folder>] [--sheet <file>]

python3 tools/story/compile.py P --content cinderking --out <dir>
python3 tools/story/compile.py S --root tools/story/tests/sample-game --content game-v2/test/sample-game --out <dir>
```

| Option | What it is | Default |
|---|---|---|
| `<chapter>` | the chapter id, as `packs` of the game's `data/game.json` lists it (`P`) | none |
| `--out` | where the outputs go | none: it is needed |
| `--root` | the **game sources**: the folder that holds `story/` | this repository |
| `--content` | the **game folder**: the one that holds `data/` and `assets/` (CinderKing's: `cinderking/`) | required (no game is named in the compiler) |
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

 game-v2/core/schema.json             the engine's schema file: what the engine understands (found from this tool's place)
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
| `signs`, `scenery`, `looks`, `library`, `shrine` | `{"file", "at": {thing id: "map#spot"}}`: a signs draft and where its things stand (`library` also `shelves`; `shrine` also `candles`: `{"id", "at", "item", "flag", "xp"}`, a candle rack whose three states are the draft's `## <id>-before`, `-light` and `-after`) | not there |
| `cellar` | `{"file", "map", "while", "backdrop", "id_prefix"}`: the one searches draft; the ids of its things and of its trigger start with `id_prefix` | not there |
| `containers`, `keepsakes`, `follow-ups`, `observations`, `voice`, `talks`, `tips` | `{"file"}`: one draft each (`keepsakes` also `map`) | not there |
| `thoughts` | `{"mood", "roads", "lines"}`: the hero's voice | not there |

Three things are written in a way of their own:

*   **Words of the sheet.** `{"ref": {"scene": 6, "event": "night", "lo": 1, "hi": 4}}` stands for pages of an event of a
    scene (`field`, `lo`, `hi` and `who` are optional; `field` is `pages` unless written). The setup holds no player words of
    its own but the title and a door's line.
*   **The quest a scene gives.** `{"quest-of": 7}` is the quest that scene 7's `gives_quest` turns on.
*   **Notes.** A `"//"` string is a note beside an entry. It is allowed in any object of the setup and is skipped wherever
    the setup is read.

**No game's name is in the compiler.** The hero is the game folder's (`data/cast.json` `hero.id`, `data/game.json`
`start.hero.name`): a thought is said by that id, whatever the game. In the talks draft the hero's own line is the field
`- hero: <mood> | <words>`; a field the draft does not have stops the compile and names the line. The suite's
`lift.boundary.compiler` reads `tools/story/*.py` for both games' words (comments and docstrings left out).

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
*   In the sheet, a talk step may say `"sets": "<flag>"` (scene `quests.<id>.steps.<n>`): the talk sets that flag of
    `story/flags.json` with `set-flag`, after its reward and before the quest moves on. The talk that ends a chapter sets
    the flag the next pack `begins` on (design sample-chapter-2, D4: Solarus's `game:set_value` in the event's own script).
    On another kind of step, or with a flag `story/flags.json` does not have, it stops the compile.

## Thing kinds

One file per game, `<root>/story/kinds.json`: a named set of values that a placed thing takes by naming the kind.

```json
{ "kinds": 1, "list": {
    "empty": { "who": "$hero", "mood": "calm", "once": true },
    "chest": { "who": "$hero", "mood": "calm", "sprite": "containers:box", "solid": true, "loot": true } } }
```

| Field | Meaning |
|---|---|
| `who` | who says the entry's line: `"$hero"` (the game's hero id, filled in at compile time) or a person id. Needed with `once` or `loot` |
| `mood` | default calm |
| `once` | said once, then the thing is used |
| `sprite`, `solid` | the thing's picture; whether it blocks the way |
| `loot` | the thing opens the loot screen |

A kind is named in a containers draft (the setup's `containers`), by the entry's `kind:` line. An entry's own value wins: a line
`mood:`, `who:`, `sprite:` or `solid:` in the entry is used in place of the kind's. An unknown kind, or an entry with no `kind:`,
stops the compile and names the file and the section. A `once` entry is one line said once. A `loot` entry needs `title:` and
may have `items:` (item ids, split by spaces): its line is the look, said the first time only (flag `searched-<id>`, which must be
in `story/flags.json`), then the loot screen opens.

## Ids a save holds

A follow-up reply's id is one `- id:` line in its section of the follow-ups draft; a keepsake's id is the last column of the
keepsakes table; a `## mark` section of the talks draft names answers by id (`- attach:`). An id is written once and never
made from the words. A missing or repeated id stops the compile.

**The lost-id check.** Every id in a kept save's `asked`, `used` and `flags` must still be in the pack being written or in
another pack the game lists. A miss stops the compile and names the save, the list and the id. An id may go only when the
author says so; the kept save is then made again.

## What the engine understands: the schema file

`game-v2/core/schema.json`, the engine's, found from this tool's own place (one path; the compile stops when the file is
missing). Five parts:

| Part | Holds |
|---|---|
| `commands` | each verb of a script with its fields: `"give": { "needs": ["give"], "may": ["gold", "xp", "line"] }` |
| `conditions` | the condition forms (`flag`, `done`, `active`, `stage`, `chapter`, `not`, `has`, `used`, `armed`, `gold`, `hurt`) |
| `triggers` | the trigger kinds (`enter`, `wear`, `win`, `level`, `hurt`) |
| `objects` | the map object kinds (`door`, `exit`, `block`, `zone`, `spot`, `counter`); the data checker reads this part too |
| `pages` | the pages a script may open (`shop`, `book`, `loot`) |

*   **Where a verb's fields are written:** here, and nowhere else in the compiler. A command with a field the file does not
    list, or without a needed one, is an error that names the command and the field. A verb, a condition form, a trigger kind
    or a page that is not in the file is an error that says "needs an engine change". A map object of a kind that is not in
    `objects` is an error that names the map file.
*   **What a new verb needs today:** one card, which teaches the engine the verb, and one line in the schema file, added by
    hand. Nothing holds the engine to the file yet: the engine keeps its own lists (`core/effects.js`, the handlers of
    `main.js`, `core/story.js`, `core/tiled.js`, `core/cond.js`). That the engine reads the file itself is the second refactor.
*   **Not in it, because they are the game's:** sounds and loops (`data/audio.json`), overlays (`data/overlays.json`), moods
    (`data/cast.json`).
*   The pack's own `"vocab": 1` (in `from`) stays as it is written.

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

### What `begins` does

A later chapter names one flag in its line of `packs`: `"begins": "left-for-thornwood"`. It is true from the moment that
chapter starts, for ever (the engine has no verb to clear a flag). The first pack has none.

*   **Nothing new sets it.** An earlier chapter's content does, with `set-flag` (the Prologue's east gate sets
    `left-for-thornwood` after the Chapter 1 cover). The flag must be in `story/flags.json`. The data checker
    (`game-v2/test/data-check.mjs`) refuses a `begins` on the first pack, a later pack without one, and a flag that no
    earlier pack lists and sets.
*   **The mark.** The compiler adds the flag to every entry of the later pack that has a condition to carry it, so that
    nothing of the chapter shows before it begins:

    | Part of the pack | The flag goes into |
    |---|---|
    | a person's `talks`; `places`, `journal`, `locks`, `lights`, `encounters`, `triggers`, `patches` | each entry's `when` |
    | `things` | `show`, and the `when` of each `says` entry (before the flag the thing is not drawn, not solid, and A does nothing) |
    | a talk's `replies`, the `if`s inside a script | nowhere: they are reached only through a marked entry |
    | `gates` | nowhere: a gate cannot carry it (see the stops) |

    No condition becomes the flag; a string becomes `[flag, string]`; a list gets the flag first. An entry that already has
    the flag is left alone. An entry that names `not:<flag>` gets the mark too, can then never be true, and the report warns.
*   **Which entry answers.** Where two chapters give the same person, door, map or quest something, the later chapter's
    entry is meant to win when its condition holds, and the earlier one's to answer otherwise. That needs the engine to try
    later packs first in six lists (`talks`, `places`, `journal`, `locks`, `lights`, `encounters`): the card V2LP
    (`sprints/cards/v2-later-first/`). Until it has landed the earlier pack's entry still answers first.

### The stops for a later pack, and what to do at each

| The compile stops on | Why | What to do |
|---|---|---|
| a chapter not listed in `packs` | its place among the packs is not known | add the line the message prints |
| no `begins`, or a flag not in `story/flags.json` | nothing would keep the chapter out of the earlier one | name the flag in `packs`; add it to `story/flags.json` |
| a setup `start`, or an `intro` or `tutorial` of the `voice` draft | the engine runs the first pack's `start` only | use a trigger, or the gate that sets the flag |
| a gate on a map an earlier pack uses | every gate of an exit must be open, and a gate cannot wait for its chapter: it would close the exit in the earlier chapter too | **the interim way to close a road** (RD7): a solid thing on the cell, with a `show`; the mark keeps it away until the chapter begins. It blocks one cell, not a whole exit. A gate is allowed on a map no earlier pack uses |
| a thing on a cell where an earlier pack's thing stands (cells are compared, not spot names) | the first thing on a cell answers, and that is the earlier pack's | put it on a free cell. A later chapter cannot change what an earlier thing says |
| a key of `scenes`, `quests`, `texts` or `doors` an earlier pack has (the door key `*` among them) | the engine joins these by key and stops the load on a repeat | use another key |
| the `id` of a thing, trigger or patch an earlier pack has | the engine stops the load on a repeated id | use another id |
| an earlier listed pack whose file is missing | the stops above read it | install the earlier chapter's pack first |

Nothing checks a door added to an earlier chapter's map for a later chapter's room: it is open at once, and the room is
empty until the flag is set. Do not add one before the chapter is wired.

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

*   **The mark and the stops** (`test_begins.py`): the mark function on a hand-made pack with entries of every list, and each
    stop on the stub. The suite adds `lift.chapters.saves`, `lift.chapters.play` and `lift.chapters.data`.
*   **The byte gate** (`test_gate.py`): the Prologue compiled into a scratch folder is the committed
    `cinderking/data/story/P.json` and `items.P.json`, byte for byte, with `HOME` set to an empty folder. The suite runs it as
    `lift.compiler.gate`, and all the unit tests as `lift.compiler.unit`.
*   **The sample game** (`tests/sample-game/story/`): the sources of the small game in `game-v2/test/sample-game`. Its sheet
    has no `staging`.
*   **The stub Chapter 1** (`tests/data/stub-c1/`, `tests/stub.py`): a small second chapter for CinderKing, compiled in a
    scratch tree beside the Prologue's committed pack. It is a test fixture and is never installed in the game.
