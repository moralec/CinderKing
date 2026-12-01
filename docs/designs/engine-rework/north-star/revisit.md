# The engine rework, revisited against Solarus and Tuxemon

*   **Author:** Claude, for the author (Carlos)
*   **Date:** 2026-12-01
*   **Status:** Brief for the author. Not a design. Nothing is approved by it. No code, card or design file was changed.
*   **Method:** the EGM brainstorm's output shape. The interview and the Goldfish review of that method were **not** run:
    this was written in one pass, from the two studies and the code. A review by fresh readers is still owed before any
    of it goes into a design.
*   **Reads:** [solarus.md](./solarus.md), [tuxemon.md](./tuxemon.md), [design.md](../design.md) (Half 1, approved),
    [compiler-any-game/design.md](../../compiler-any-game/design.md) (Half 2, Draft 2, not approved),
    [the record](../../../design-records/engine-rework.md).

Paths are from the repository root. `S/`, `Z/`, `P/` are the Solarus clones as in solarus.md; `T/` is the Tuxemon clone.
"(from memory)" marks a claim I did not read from source in this session.

--------------------------------------------------------------------------------

## Overview

The author, 1 Dec: "I don't like the idea that we are reinventing the wheel instead of copying a proven pattern" and
"Solarus and Tuxemon should be our North Star."

I set our engine and both halves of the plan beside the two projects, piece by piece. The result in five lines:

1.  **The engine is already built the way they are.** A game folder with one marker file, conditions and commands as
    data, gates on saved values, a save that holds progress and not the map. Ten of ten pieces match in shape.
2.  **Half 1 stands as approved.** All four written cards are right. Each is a straight copy of a pattern (the hero
    and the save's name come from the game's data, as Solarus's `write_dir` does).
3.  **Half 2 has four home-made parts** that a proven pattern replaces: the chapter mark, the word list with its two
    drift tests, the second page fitter in Python, and the throwaway gate scene.
4.  **The chapter question has a copied answer.** Neither project has chapters. Both use a flag that is set once and
    read everywhere (Solarus's `b905`). We copy that, list the flag in `game.json`, and add RPG Maker's rule "the last
    page that matches wins". One engine card in place of two, no open question N3, and `P.json` is not touched.
5.  **Half 2 comes to 8.5 sessions** in place of 9.5, against a box of 7. Chapter 1's needs are done at 4.5.

What we should **not** copy from them is also clear, and both studies say it: games that script everything in code
(22,736 lines of Lua in zsdx), flags that nobody lists, typos found only while playing. Our compiler and checkers are
ahead of both there. They stay.

--------------------------------------------------------------------------------

## Analysis

### 1. Piece by piece

| # | Piece | Solarus / Tuxemon | CinderKing today | Same? | Copy |
|---|---|---|---|---|---|
| 1 | Game folder and marker | `quest.dat` is mandatory and names the save folder (`Z/data/quest.dat`, `write_dir`). `project_db.dat` lists every resource by id. Tuxemon: `mods/tuxemon/mod.yaml` | `data/game.json`: `game: 1`, `title`, `save_key`, `maps`, `files`, `packs` (`game-v2/data/game.json`). The loader stops without it (`game-v2/core/content.js:38-41`) | Same | Nothing new. Half 1's `save_key` **is** `write_dir`. Later: list pictures and sounds too, to find dead files |
| 2 | Schema table per kind, with defaults | One C++ table: field, required, default (`S/src/entities/EntityData.cpp:113-128`). Tuxemon: one pydantic model per table (`T/tuxemon/db.py`) | No table. The same lists are written out four times: the loader (`content.js:25-27`), the data checker (`game-v2/test/data-check.mjs:33-42`), the map reader's `switch` (`game-v2/core/tiled.js:74-120`), and Python (`tools/story/emit_engine.py:32-43`, `:2128-2137`). Defaults sit in code (`core/story.js:95`, `:128`) | **Differs** | **One schema file**, read by the compiler and the data checker. Replaces Half 2's word list |
| 3 | Gates are data on saved values | A chest or door names its save variable (`Z/data/maps/24.dat:4525-4531`); 575 uses in zsdx | `when`, `show`, `until`, `once` on flags, quest stages, items (`core/cond.js:7-58`). 250 uses in the Prologue's pack (run) | Same, and ours covers people's words too, which Solarus leaves to code | Nothing |
| 4 | Flat save, reserved prefix | Solarus: flat `key = value`, engine keys start with `_` (`S/src/core/Savegame.cpp:34-39`). Tuxemon: a structured save with a flat variable store inside (`T/tuxemon/save_system/save_state.py`) | A structured record of 15 keys (`core/store.js:10-13`): `flags` (a list), `quests`, `bag`, `used`, `asked`, `seen`. Engine and game values are kept apart by list, not by prefix. Versioned, with step-by-step upgraders (`store.js:86`) | Differs from Solarus, same as Tuxemon | Do not flatten: it would change every kept save for no gain. Copy only "progress is the save, the map is rebuilt", which we do |
| 5 | Text by id | `dialogs.dat` per language (`Z/data/languages/en/text/dialogs.dat:5211`); gettext msgids (`T/mods/tuxemon/l18n/en_US/LC_MESSAGES/base.po`) | Screen words by key in `data/texts.json`. Story lines are written **inside** the pack (`P.json`, `say`, `greet`). The one source is the script; the compiler checks each line is a quote of it | **Differs** | Not now. Lines by id would change `P.json`'s shape, and no second language is planned. Question 6 |
| 6 | Events: conditions and actions, a typed verb registry | Tuxemon: a box, a list of conditions (AND), a list of actions run in order, each a named plugin with typed parameters (`T/tuxemon/event/eventaction.py`, `T/tuxemon/event/running.py`) | The same shape: `{when, once, do: [...]}` on things, triggers, talks. Verbs are a table (`game-v2/main.js:60-207`), plus `if`, `run`, `choice` (`game-v2/systems/runner.js:26-31`) and six effects (`core/effects.js:8`). A handler is awaited before the next runs | Same shape. **Differs:** a verb's fields are declared in Python (`emit_engine.py:2128`), not beside the verb | The schema file of row 2 holds each verb's fields. Ours is better in two ways the Tuxemon study asks for: named trigger kinds (`core/story.js:352`) and first match wins, not "every match fires every frame" |
| 7 | Story progress | Flags only. One flag is the chapter break: `b905`, set once (`Z/data/maps/87.lua:38`), read on 12 lines of the map scripts (run). Tuxemon: `seentimber:yes`; quests as data (`T/mods/tuxemon/db/mission/spyder.yaml`) | Flags, and quests with a stage number (our "missions"). Two home-made chapter forms: `chapter:<id>` (`cond.js:116-117`, used by nothing in the pack) and `chapter-N` (`cond.js:119-131`, 4 uses) | Same base | See "2. The chapter question" |
| 8 | Extension without an engine change | Both: game-side **code** (Lua scripts; Python plugins in `mods/<mod>/`). Solarus also: a free `properties` bag on every placed thing | A new verb is one engine card, then every game has it (design.md, CUJ 3). A new kind of thing is data (`kinds.json`, Half 2) | **Differs, on purpose** | Neither fits: both mean code in the game folder, and the author's aim is content only. We follow the Pokemon decomp instead: new verbs are engine code in one command table, and content calls them (from memory: `gScriptCmdTable`). Kinds copy Solarus's "breed" and Tuxemon's rows by `slug` |
| 9 | Validation | Solarus's validator is "very incomplete" by its own words (`S/tools/quest_validator/validator.lua:4`). Tuxemon checks rows and cross-references (`T/tuxemon/database/validator.py`) but not verb names or text ids in maps | The data checker, the compiler's checks against people, items, maps and declared flags, the boundary check | Ours is stronger | Keep. Add from the Tuxemon study's gap list: report a flag that is read and never set |
| 10 | Test maps | A testing quest, one small map per case, run headless (`S/tests/testing_quest/`; `S/tests/cmake/AddTests.cmake:59`) | The sample game and its play-through (`game-v2/test/sample-game/`, `tests/lift.mjs`). But also 69 older step tests that build their own stand-in engine (design.md, "Stand-in engines") | Half 1 already copies it | A rule, free: new step tests run on the sample game (the four written cards already do). Test content is kept, not thrown away |

Where the plan is home-made and no pattern covers it:

*   **The story compiler.** Neither project has one: people write the data by hand. The nearest proven thing is the
    Pokemon decomp build, which compiles scripts and map files into the game (from memory). Both studies ask for
    exactly what our compiler does: unknown names, missing texts and undeclared flags stop the build. It stays.
*   **The boundary check.** Solarus and Tuxemon keep the engine and the game in separate folders, so they need no such
    check. We chose to keep the engine in `game-v2/` beside CinderKing's data (N3). The check is built and it works.
    Question 7 asks whether to copy the folder split later.
*   **The byte gate** (`P.json` identical after every step). It is the author's rule, not a pattern. It stays.

### 2. The chapter question

**What the two projects do.** Neither has chapters (solarus.md §5; tuxemon.md §4). Both do the same three things:

1.  A flag is set once, by a command, when the story turns: `game:set_value("b905", true) -- enable the dark world`
    (`Z/data/maps/87.lua:38`).
2.  Everything that changes after the turn checks that flag. Flags are never cleared, so a later stage still passes
    every earlier check.
3.  One spot holds one entry per story state, each with its own condition (tuxemon.md §4, gates 1 to 3).

What both lack, and both studies say to add: **a list**. `b905` is explained by a comment only; Tuxemon has 221 flag
names and no list.

The Pokemon decomp does the same with a named variable and listed states (`pokeemerald`,
`data/maps/LittlerootTown/scripts.inc`: `VAR_LITTLEROOT_INTRO_STATE`, states 1 to 7 listed in comments, tested with
`call_if_eq`; read through a summarising fetch, so line numbers are not given). RPG Maker's event pages give the rule
for two entries on one spot: the highest-numbered page whose conditions hold is the one that runs (from memory).

**What Draft 2 of Half 2 does instead (phase 4).** It is home-made in three places:

| Draft 2 | Why it is home-made |
|---|---|
| A new meaning for the save's `chapter` value, compared with "equals" | A side quest still open in the next chapter loses its talks. That is open question N3, with three options and none clean |
| The compiler marks only entries **without** a condition, and warns when another condition "names only earlier chapters' quests and flags" | A guess rule. Nobody else has one |
| The cover page sets the chapter as a side effect (card A) | Hidden: showing a picture changes the story's state |

**The proposal: a chapter is a listed pack and the one flag that begins it.**

```json
"packs": [
  { "chapter": "P",  "file": "data/story/P.json" },
  { "chapter": "C1", "file": "data/story/C1.json", "begins": "left-for-thornwood" }
]
```

| Rule | Copied from |
|---|---|
| Each pack after the first names one flag, `begins`. It is true from the moment its chapter starts, for ever | Solarus `b905`; Tuxemon's flags; the list is what both studies ask for |
| The compiler adds that flag to **every** entry of that pack's talks, places, triggers, lights, locks and encounters. No "only if unconditioned", no warning rule | Tuxemon: one entry per story state, each gated by a flag |
| The flag is set by an ordinary `set-flag` command in the earlier chapter's content | `game:set_value`; Tuxemon `set_variable`; decomp `setflag` |
| Where two packs give the same person a talk or a place, the later pack's entry is tried first | RPG Maker: the last page that matches wins. This is Draft 2's card B, kept |
| The data checker refuses a later pack with no `begins`, or a `begins` flag that no earlier pack sets | The fix for Tuxemon's gap "a flag is read and never set" |

Because flags are never cleared (the engine has `set-flag` and no way to clear one: `core/effects.js:8`), "this chapter
**or later**" comes free. A Chapter 1 side quest still open in Chapter 3 keeps its talks. N3 goes away.

**Why the Prologue stays byte-identical.**

*   The Prologue already has its `b905`. The east road's gate shows the Chapter 1 cover and then runs
    `set-flag: left-for-thornwood` (`game-v2/data/story/P.json:4076-4082`). Kept save 7 does not have the flag; kept
    save 8 has it (`tests/saves/P-7-road-open.json`, `P-8-end.json`; run). So Chapter 1 begins at exactly the cover,
    and nothing is added to `P.json`.
*   The first pack gets no mark. `game.json` changes only when Chapter 1's pack is listed.
*   With one pack, "later pack first" does nothing (`core/content.js:124` starts at the second pack).
*   No condition form is added or changed, so `core/cond.js` is not touched. The engine never reads `begins`.

**Cost.** One engine card (later packs first, `core/content.js`) in place of two. Card A (the cover sets the chapter)
is dropped. The two existing chapter forms in `cond.js` stay as they are: `chapter-N` is used four times by `P.json`;
`chapter:<id>` is used by nothing and can be removed by a later card.

**Weak points.**

*   The save's own `chapter` value stays `P` for ever (`core/state.js:28`). If the save screen should one day say
    "Chapter 3", it is worked out from the flags: the last listed pack whose flag is set. Question 1 gives the
    alternative, a story variable compared with "at least", at a cost of three cards.
*   The chapters must be in one line. A game with branching acts would need more. Not planned (N1).
*   **Things and gates are not settled here.** A thing of a later pack placed on a Prologue map needs the flag in its
    `show` and in each `says` entry; a gate uses `until`, which is not a `when`. Draft 2 left both unmarked. The design
    must say what happens to each; I did not work it through.
*   An entry of `P.json` with no condition stays the fallback in later chapters (Pella's last line). That is right by
    the RPG Maker rule, and Draft 2 says the same: Chapter 1 writes new words for those three people.

**Rejected:** using the existing `chapter-N` as the mark. It turns true when Maren hands the quest over, which is
before the cover, so kept save 7 would already show Chapter 1's talks in the village.

### 3. Half 1: what stands

Half 1 is the lift of the engine. Each part, beside its pattern:

| Part of Half 1 | Pattern it already copies | Verdict |
|---|---|---|
| The game folder, `--content`, `tools/build.mjs` | "The folder is the game" (`S/src/core/QuestFiles.cpp:303-330`) | Stands |
| `save_key` in `game.json` | `write_dir` in `quest.dat` | Stands |
| The hero's id and name from the cast | Tuxemon `mod.yaml`: `starting_players`, `sprite` | Stands |
| The sample game and its play-through | Solarus's testing quest | Stands |
| The table "What a game folder must hold", tested by the data checker | The schema table. Ours is prose plus a checker; the schema file of Half 2 will hold it as data | Stands; grows in Half 2 |
| Eight kept saves | Save upgraders in both (`S/src/core/SavegameConverterV1.cpp`; `T/tuxemon/save_system/save_upgrader.py`) | Stands |
| The boundary check | None: they split folders instead | Stands (built, Phase 1.0) |

Nothing in Half 1 changes. Phase 1.0 has landed (commit 5face96). Phases 1.1 to 1.3 go ahead as written. The box
stays three sessions.

**The four cards** (`sprints/cards/`):

| Card | What it does | Verdict | Why |
|---|---|---|---|
| `v2-hero-actors` (V2NA, step 917) | The actors read the hero's id from the cast | **Keep** | Data names the hero; the engine does not. Its test runs on the sample game, as the testing-quest pattern asks |
| `v2-hero-walk` (V2NW, steps 918-919) | Walking and reach do the same | **Keep** | The same |
| `v2-hero-rest` (V2NR, steps 920-922) | Hint, gains, animals, the hook, the Gear page do the same | **Keep** | The same |
| `v2-save-key` (V2NS, steps 923-926) | The save is stored under `game.json`'s `save_key` | **Keep** | A direct copy of `write_dir` |

None of the four touches chapters, the schema or the pack, so nothing in this brief changes them. One order note:
`v2-save-key` and the Half 2 card both change `core/content.js`, so the Half 2 card is queued after it, as Draft 2
already says.

### 4. Half 2, reshaped: each phase names its pattern

| Phase | What | Pattern copied | Change from Draft 2 | Cards | Sessions (guess) |
|---|---|---|---|---|---|
| 0 | The byte gate as a test | The author's rule; no pattern | none | 0 | 0.25 |
| 1 | Fixed ids; the manifest | "The id is the name, and one index lists every one" (`project_db.dat`); Tuxemon's `slug`; its renamed-id migrations for `- was:` | none | 0 | 1 |
| 2 | No old build: `Sources` reads the game folder | Tuxemon's cross-reference checks, `has.db_entry`, `has.translation`, `has.file` (`T/tuxemon/database/validator.py`) | none | 0 | 1.25 |
| 3 | New quests and any chapter: quests and setup in the sheet | Quests as data rows with steps (`T/mods/tuxemon/db/mission/`); one shared events file per campaign (`maps/<scenario>.yaml`) | The stub chapter becomes the sample game's second chapter, and is kept | 0 | 1.5 |
| 4 | Chapters hand over | Solarus `b905`, listed; RPG Maker "last page wins" | **Reworked.** `begins` in `game.json`; the mark on every entry; one card (later packs first). Card A, the equals-mark and N3 go | 1 | 0.5 |
| | *Chapter 1's needs end here* | | | | *4.5* |
| 5 | Names out of the compiler; `searches` and `item-spots` | Tuxemon's behaviours: macros that expand to plain conditions and actions at build time (`T/tuxemon/event/behaviors/talk.py`) | none in scope. The design should say that a macro only writes entries a person could write by hand | 0 | 1.25 |
| 6 | **The schema file** | `EntityData.cpp`: one table of kinds, fields, required, default | **Replaces the word list.** `game-v2/core/schema.json` holds the verbs with their fields, the conditions, the trigger kinds, the map object kinds, the pack's keys and the data-file list. The compiler and the data checker read it; the Python copies and the checker's copies go. One test holds the engine's verb table to it. The engine does not read it while the game runs | 0 | 0.75 |
| 7 | The page fit, checked by the engine's own fitter | Tuxemon: the engine paginates (`T/tuxemon/ui/text_formatter.py`); content tests load every map (`T/tests/tuxemon/test_folder_maps_tmx.py`) | **Reworked.** No second fitter in Python and no golden pages. A suite test runs `game-v2/core/textfit.js` over every page of a compiled pack. The old box model leaves the compile | 0 | 0.25 |
| 8 | Kinds; the sample game compiled from its sources, with a second chapter | Solarus enemy "breed" and custom-entity "model"; Tuxemon rows by `slug` with field-by-field override; the testing quest | The gate scene's parts (a new quest, a trigger, a sound, a thing of a new kind, a hand-over) live in the sample game's chapter 2 for good | 0 | 1 |
| 9 | The handheld test, merge 2 | The rule of both halves | The throwaway gate scene is gone (it is in phase 8) | 0 | 0.75 |
| | **Total** | | | **1** | **8.5** |

**What is dropped as home-made.**

| Dropped | Replaced by | Saves (guess) |
|---|---|---|
| The equals chapter mark, the "unconditioned only" rule, the warning rule, card A, question N3 | A listed flag per chapter | 0.5 session, 1 card |
| `vocab.json` as a list of bare words, with `CMD_FIELDS` kept in Python and two drift tests | One schema file with the fields in it | none; it costs 0.25 more, and removes four hand-kept copies |
| The Python port of the page fitter and its golden pages (decisions D6, Q5) | The engine's fitter, run by a test | 0.5 session |
| The gate scene built in a scratch folder and deleted; the scratch stub chapter | The sample game's second chapter, kept | 0.25 session |

**The rules that stay:** `P.json` and `items.P.json` byte-identical after every step; a handheld test, then the merge;
phases 1 to 4 first, because Chapter 1's wiring waits only for them (the record's amendment of 30 Nov).

**The box.** Seven sessions were decided; Draft 2 counted 9.5; this counts 8.5. I do not argue to change the box. It
stays the kill point, and what falls off is named now: first the second chapter of the sample game and the `sign`
kind (part of phase 8), then phase 7. Chapter 1's needs are done at 4.5 either way. Question 4 asks the author.

**What I could not check.**

*   The session counts. All are guesses, as in Draft 2.
*   Whether a test can reach the engine's verb table (`buildHandlers`, `main.js:60`). Draft 2 has the same gap.
*   Whether moving the fit check out of the compile loses a warning the author relies on while writing. The check
    never changes the pack (Draft 2, "The fit model"), so the byte gate is safe.
*   The marking of things and gates (above).
*   RPG Maker's page rule and the decomp's command table are from memory, not read from source.

--------------------------------------------------------------------------------

## Goals vs. Non-Goals

*   **In-Scope Goals:**
    *   Say, piece by piece, where the engine and the plan match Solarus and Tuxemon, and where they do not.
    *   Answer the chapter question with a copied pattern, with the Prologue's pack unchanged.
    *   Say what of Half 1 stands, and whether each of the four cards is still right.
    *   Reshape Half 2 so that each phase names its pattern, and drop what the patterns make unnecessary.
    *   Put the decisions to the author as plain questions.
*   **Out-of-Scope Non-Goals:**
    *   Editing either `design.md`. That follows the author's answers.
    *   Any code, card, queue entry or commit.
    *   Copying what both studies say not to copy: game-side scripts, a flat save, text files per language, 185 verbs,
        validation at start-up on the handheld, stacking of several games' folders.
    *   A second game, an editor, a change to the pack's shape or the save's version.

--------------------------------------------------------------------------------

## Key Decisions & Staging for Next Steps

Seven questions for the author. Each has my recommendation first in bold.

**Q1. How does the game know a new chapter has begun?**

*   **a. One flag per chapter, listed in `game.json`.** It is how Solarus and Tuxemon do it, with the list they lack.
    The Prologue already sets the flag for Chapter 1. One engine card. The save screen cannot show the chapter without
    working it out.
*   b. One story number, "at least chapter N". It is how RPG Maker and the Pokemon decomp do it. The save knows its
    chapter. Three engine cards, and one landed test is rewritten.
*   c. Draft 2 as written: an "exactly this chapter" mark, set by the cover. Two cards, and question N3 stays open.

**Q2. When two chapters give the same person something to say, which wins?**

*   **a. The later chapter's, if its condition holds; else the earlier one's.** RPG Maker's rule. An old line with no
    condition stays as the fallback, so each chapter writes new words for the people it meets again.
*   b. The earlier chapter's lines are switched off when the next begins. That needs a mark on the Prologue's entries,
    so `P.json` would change.

**Q3. One schema file in place of the word list?**

*   **a. Yes.** One file says what every verb, condition, map object and pack key is. The compiler and the checker read
    it. Today the same lists are kept by hand in four places. A quarter of a session more than the word list.
*   b. No: keep Draft 2's word list and its two tests. Three hand-kept copies remain.

**Q4. The time box of Half 2: the count is 8.5 sessions against 7.**

*   **a. Keep 7 as the kill point.** Chapter 1's needs are done at 4.5. If time runs out, the sample game's second
    chapter and the `sign` kind wait, then the fit test.
*   b. Raise the box to 8.5 and do all of it.
*   c. Stop at phase 4 and merge (about 5 sessions with the handheld test). The compiler keeps CinderKing's names
    until a second game is really started. This is what Tuxemon itself does: one game, hard-coded
    (`T/tuxemon/config.py:178`).

**Q5. The page-fit check: one fitter or two?**

*   **a. One: the engine's own, run by a test.** A line that does not fit is reported by the test run, not by the
    compile. This reverses D6 and Q5 of 30 Nov.
*   b. Two, as decided on 30 Nov: a Python copy inside the compile, held to the engine by golden pages. Half a session
    more, and a second model to keep in step.

**Q6. Story lines by id, in a text file apart from the pack?**

*   **a. No, not now.** Both North Stars do it, for translation. It would change `P.json`, and no second language is
    planned. The script stays the one source, and the compiler checks every line against it.
*   b. Yes, later, as a new pack version with its own design, if a second language is wanted.

**Q7. CinderKing's data in its own folder, apart from the engine?**

*   **a. Later, after merge 2, as its own small design.** Both North Stars keep engine and game in separate folders.
    Ours share `game-v2/`, by decision N3, and the boundary check guards the line. The move is renames and paths, no
    engine logic.
*   b. Now, at the end of Half 1. Cleaner for "lift and shift", but it moves files under four cards that are already
    written and tested.
*   c. Never: the boundary check is enough.

**Next steps, once answered.**

1.  Half 1 goes on unchanged: queue the four cards in the order V2NA, V2NW, V2NR, V2NS; then Phases 1.2 and 1.3.
2.  Draft 3 of `compiler-any-game/design.md` takes Q1 to Q5: phase 4 rewritten, phase 6 as the schema file, phase 7
    as a test, the gate scene folded into the sample game. It must settle the marking of things and gates.
3.  That draft gets the EGM review it has not had, and this brief's proposals with it.
4.  The record `docs/design-records/engine-rework.md` gets an amendment for whatever of Q4 and Q7 changes Half 1's
    decisions. Today: nothing.
