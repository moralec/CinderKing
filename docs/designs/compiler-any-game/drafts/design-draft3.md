# The compiler for any game

*   **Author:** Claude, for the author (Carlos)
*   **Status:** Draft 3. Not reviewed, not approved. It takes the author's seven answers of 1 Dec to the North Star
    brief ("1a. 2a. 3a. 4a. 5a. 6a. 7A.") and works through the item that brief left open: the things and gates of a
    later chapter.
*   **Date:** 2026-12-01
*   **Brief:** [brainstorm.md](./brainstorm.md)
*   **North Star:** [revisit.md](../engine-rework/north-star/revisit.md), with the studies
    [solarus.md](../engine-rework/north-star/solarus.md) and [tuxemon.md](../engine-rework/north-star/tuxemon.md)
*   **Builds on:** [engine-rework/design.md](../engine-rework/design.md) (Half 1 approved 30 Nov; this is its Half 2),
    [systems-before-ch1/design.md](../systems-before-ch1/design.md) (approved 29 Nov; Pieces 2 and 3)
*   **Answers:** [readiness_rereview_report.md](../engine-rework/review/readiness_rereview_report.md), Half 2, items 1 to 8;
    [critic_rereview_report.md](../engine-rework/review/critic_rereview_report.md), design findings 1 to 4

All paths are from the repository root. Line numbers in `tools/story/` are those of commit 9135a4e; the folder has not
changed since (run). Line numbers in `game-v2/` are those of the working tree on 1 Dec. `S/`, `Z/` and `T/` are the
clones of the Solarus engine, its game zsdx, and Tuxemon, as in the two studies. Guesses are marked "(guess)". Things I
ran are marked "(run)"; they wrote only to the session's scratch folder. "(from memory)" marks a pattern that was not
read from source: RPG Maker's page rule and the Pokemon decomp's tables. No code or data was changed to write this.

**The standing rule** (the author, 1 Dec): copy a proven pattern, do not invent. Every phase and every mechanism below
names the pattern it copies. Where there is none, it says "no pattern" and why.

**Half 1 today.** Its Phase 1.0 is committed (5face96): the sample game, `tools/build.mjs`, `tests/lift.mjs`, the
boundary check, eight kept saves. Its four cards are written (`sprints/cards/v2-hero-actors`, `v2-hero-walk`,
`v2-hero-rest`, `v2-save-key`) and have not landed.

--------------------------------------------------------------------------------

## Changed from Draft 2

1.  **The chapter mark `chapter:<id>` is gone**, with its "only entries without a condition" rule (D7), its warning
    rule and open question N3. A later chapter is marked with one listed flag, `begins` (answer 1a).
2.  **Card A is gone** (the cover sets the save's chapter). `covers.json` gets no `chapter`. One engine card remains.
3.  **The one card no longer reorders gates.** Draft 2 listed gates as a first-match list. They are not (see "Gates").
4.  **Things and gates of a later chapter are worked through.** Draft 2 left both unmarked.
5.  **Journal lines and map patches are marked too.** Draft 2 left the journal out and did not know of `patches`.
6.  **The word list is gone** (`vocab.json`, `CMD_FIELDS` kept in Python, two drift tests; decision Q8). One schema
    file replaces it (answer 3a).
7.  **The Python page fitter is gone**, with its golden pages (decisions D6 and Q5 of 30 Nov, reversed by answer 5a).
    The engine's own fitter is run by a test.
8.  **The throwaway gate scene is gone.** Its parts live in the sample game's second chapter, which is kept. The stub
    Chapter 1 for CinderKing is kept too, as a test fixture, because the kept saves are CinderKing's.
9.  **The build order after phase 6 changed**, so that what falls off at the kill point is what answer 4a names.
10. **The count is 9.0 sessions** (Draft 2: 9.5; the brief: 8.5). Half a session more than the brief: the rules for
    things and gates in phase 4, and moving the page list out of the compile in phase 7.
11. **Not taken up, by the author's answers:** a text-by-id file (6a); CinderKing's data in its own folder (7a, under
    "Future Improvements").

--------------------------------------------------------------------------------

## Overview

The story compiler (`tools/story/`) turns approved drafts into a chapter's pack. Today it compiles one chapter of one game,
and it needs two old builds that live outside the repository. This design makes it take any chapter of any game, from
files in the repository only, while the Prologue's pack stays the same bytes.

The compiler keeps its one emitter. It is changed where it stands, along three seams:

1.  **The sources seam.** One object, fed from the repository, answers the questions the old build answers today.
2.  **The staging seam.** The Prologue's setup leaves Python and becomes a part of the Prologue's sheet, in one checked move.
3.  **The names seam.** The hero and the Prologue's own places leave the code.

What Chapter 1 needs (fixed ids, new quests, any chapter, chapters that hand over) is built first.

The author, 30 Nov: Chapter 1's story, maps and art may go ahead now. Only its wiring waits, for phases 1 to 4.

### Phases at a glance

In build order. Phase 8 is built in two parts, with phase 7 between them.

| Phase | What | Pattern copied | Who | Cards | Sessions (guess) |
|---|---|---|---|---|---|
| 0 | The byte gate as a test | No pattern: the author's rule | Claude | 0 | 0.25 |
| 1 | Fixed ids; the manifest | Solarus `project_db.dat`: the id is the name, one index lists every one. Tuxemon `slug`, and its renamed-id migrations | Claude | 0 | 1 |
| 2 | No old build: the sources seam; the old emitter retired | Solarus "the folder is the game". Tuxemon's cross-reference checks | Claude | 0 | 1.25 |
| 3 | New quests and any chapter: the staging seam | Tuxemon quests as data rows with steps; Solarus placed things as map data, not code | Claude | 0 | 1.5 |
| 4 | Chapters hand over: the `begins` flag; later packs tried first | Solarus `b905`, listed; Tuxemon one entry per story state; RPG Maker "the last page that matches wins" | Claude; Qwen for the card | 1 | 0.75 |
| | *Chapter 1's needs end here* | | | | *4.75* |
| 5 | Names out; the boundary check on the compiler | Tuxemon `mod.yaml` names the player; Tuxemon behaviours: macros expanded at build time | Claude | 0 | 1.25 |
| 6 | The schema file | Solarus `EntityData.cpp`: one table of kinds, fields, required, default | Claude | 0 | 0.75 |
| 8, first part | Kinds for containers; the sample game compiled from its sources | Solarus enemy "breed" and custom-entity "model"; Tuxemon rows by `slug`; Solarus's testing quest | Claude | 0 | 0.5 |
| 7 | The page fit, checked by the engine's own fitter | Tuxemon: the engine paginates; content tests load every map | Claude | 0 | 0.5 |
| 8, second part | The kind `sign`; the sample game's second chapter | The same as the first part; Solarus's testing quest keeps its test maps | Claude | 0 | 0.5 |
| 9 | The handheld test, merge 2 | No pattern: the rule of both halves | Claude, the author | 0 | 0.75 |
| | **Total** | | | **1** | **9.0** |

The box is seven sessions and stays the kill point (answer 4a). The count is 9.0. What falls off, in this order: the
second part of phase 8, then phase 7. Phase 9 is never dropped: it runs on whatever has passed. Even with both gone the
count is 8.0, one over the box, so the kill point will probably be reached (guess); the author decides there.

The compiler is a tool. Under the hybrid rule it is Claude's work. The one card of phase 4 is engine code, written by
Qwen.

## Words used here

Glossaries that exist and are not repeated: [engine-rework/design.md, "Words used here"](../engine-rework/design.md)
(card, kept save, game folder, the handheld) and [systems-before-ch1/design.md, "Words used here"](../systems-before-ch1/design.md)
(pack, sheet, draft, entry, spot, reply).

*   **The old build:** a copy of the old game outside the repository, at `~/Work/localAI/.../CK96A`. **The second old
    build:** another, `.../CK148C`, which the Prologue's sheet quotes from.
*   **The old emitter:** `tools/story/emit_phaser.py`, which wrote line edits into an old build. **The emitter:**
    `tools/story/emit_engine.py`, which writes the pack.
*   **`STAGING`:** the Python dict in the emitter that holds the Prologue's setup (`emit_engine.py:68-259`).
*   **Setup:** the same data once it is in the sheet, under the key `staging`.
*   **Game sources:** a folder holding `story/` (sheets, scripts, drafts, `titles.json`, `flags.json`, `kinds.json`).
    CinderKing's is the repository root. The compiler's flag for it is `--root`.
*   **Game folder:** a folder holding `data/` and `assets/`. CinderKing's is `game-v2/`. The flag is `--content`.
*   **The byte gate:** compile the Prologue into a scratch folder; `P.json` and `items.P.json` must equal the committed
    `game-v2/data/story/P.json` and `items.P.json`, byte for byte.
*   **Draft kind:** a way a draft file is read (signs, containers, searches). **Kind:** a named set of values for a thing
    (`empty`, `locked`, `chest`), in `story/kinds.json`.
*   **First pack, later pack:** by the order of `packs` in `data/game.json`. The Prologue's is CinderKing's first pack.
*   **The `begins` flag:** the one flag a later pack names in `game.json`. It is true from the moment that chapter
    starts, for ever. Chapter 1's is `left-for-thornwood`.
*   **The mark:** that flag, added by the compiler to the condition of every entry of the later pack.
*   **First-true list:** a list of the pack from which the engine takes the first entry whose condition holds: a
    person's talks, the places, and four more (table in "Chapters hand over").
*   **The schema file:** `game-v2/core/schema.json`: every verb with its fields, the conditions, the trigger kinds, the
    map objects, the pack's keys and entries, the data files.
*   **The stub chapter:** a small Chapter 1 for CinderKing under `tools/story/tests/data/stub-c1/`, used only by tests.
    **The sample's second chapter:** chapter `S2` of the sample game.

## The Problem

**P1. The compiler reads two folders outside the repository.** For the Prologue it takes from them (run): the shape of
three quests; fourteen strings the player reads (five "kept" lines, five of Pella's lines, three quest names, "the Ham
Thief"); and lists it checks against (53 people, 23 quest items, 25 quest lengths, covers, rule items, monsters, five
portraits, six numbers of the talk box). Chapter 1 has no such build. A machine without those folders cannot compile.

**P2. A new quest is refused.** `compile.py:189`: "a whole new quest is not written by this emitter yet".

**P3. Only the Prologue compiles.** The setup is a Python dict with one key, `"P"`; any other chapter stops at
`emit_engine.py:361-363`.

**P4. Two kinds of id are made from words.** A follow-up reply's id is made from the reply's words
(`emit_engine.py:980-981`). A keepsake's id is made from its name (`:1417`). A save holds both. A typo fix changes them.

**P5. The compiler carries CinderKing's names.** The hero's id in about 17 code lines; handlers that name the storm, the
night, the cellar and the chapel; report prose about the Prologue; "Rowan" in `conds.py` and `storytree.py`.

**P6. What the engine understands is written out four times.** The loader (`game-v2/core/content.js:25-27`), the data
checker (`game-v2/test/data-check.mjs:33-42`), the map reader (`game-v2/core/tiled.js:74-120`) and Python
(`emit_engine.py:32-43`, `:2128-2137`) each keep their own lists. Defaults sit in code (`game-v2/core/story.js:95`,
`:128`). Sounds, overlays and moods, which the game's data already has, are written again in Python (`:46-47`,
`compile.py:61`).

**P7. The fit check models the wrong box.** It models the old game's box, 22 and 29 letters wide. The engine's is 28 and
37 (`game-v2/data/layouts.json`, `talk.measure`). And it is a second model of a thing the engine already does
(`game-v2/core/textfit.js:145`).

**P8. A new kind of thing needs code.** The line `kind:` in `story/drafts/CONTAINERS.md` is read by nothing.

**P9. A later chapter cannot take over from an earlier one.** The engine joins the packs with the later chapter's
entries after the earlier one's (`game-v2/core/content.js:179`), and takes the first entry whose condition holds
(`game-v2/core/story.js:10-17`, `:110-133`). Three people of the Prologue end with a talk that has no condition, and five
have a place with none (run). A Chapter 1 talk or place for them would never be reached. And nothing keeps a Chapter 1
entry out of the Prologue.

## Goals

From the engine-rework design, confirmed here. G12 is new.

| Goal | Measure |
|---|---|
| **G5. The Prologue is unchanged** | The byte gate passes after every step. A step that must change the pack says so and comes with the diff for the author. None is planned |
| **G6. Any game and chapter** | The gate passes with no old build present. The sample game's chapter compiles from its own sources, with a quest declared only in its sheet. The stub Chapter 1 compiles for CinderKing. With the second part of phase 8: the sample's second chapter compiles and plays |
| **G7. No game name in the compiler** | The boundary check passes on `tools/story/*.py` and the schema file, with CinderKing's words and the sample game's |
| **G8. Define once, use many** | The sample game uses the kind `chest`, which CinderKing does not have, with no code change |
| **G9. The handheld is unchanged** | The handheld test of Half 1's Phase 1.3, with the freshly compiled packs, before merge 2 |
| **G10. Fixed ids** (Piece 2) | Rewording a reply in a scratch copy leaves its id unchanged. A missing, repeated or lost id stops the compile |
| **G11. Chapters hand over** | With the stub Chapter 1 listed, `begins: left-for-thornwood`: the eight kept saves load with nothing dropped. On kept save 7 (the flag is not set) no stub talk, place, thing, trigger, light or journal line is live. On kept save 8 (the flag is set) Pella gives the stub's line. `P.json` is the same bytes |
| **G12. One schema** | A search of `tools/story/*.py` and `game-v2/test/data-check.mjs` finds no list of verbs, conditions, trigger kinds, map objects, pack keys or data files. `lift.schema` fails when one verb is taken out of a scratch copy of the schema file |

## Non-Goals

*   **One shared drafts reader** (`drafts.py`), and re-filing approved drafts. The ten readers stay ten readers (Q3).
*   **Any change to the pack's shape or version.** The engine's code changes only by the one card of phase 4.
    `core/cond.js` is not touched: the mark is a plain flag.
*   **A mark on the Prologue's entries.** `P.json` stays as it is (answer 2a).
*   **A chapter number in the save**, compared with "at least" (answer 1, option b). The save's `chapter` value stays
    as it is and is not used.
*   **A text-by-id file** apart from the pack (answer 6a). The script stays the one source of every line.
*   **CinderKing's data in its own folder** (answer 7a): after merge 2, as its own design.
*   **A `when` on gates**, and **new words for an old thing** in a later chapter. Both wait for a chapter that needs
    them (open questions N4 and N5).
*   **Removing the condition form `chapter:<id>`** from the engine. Nothing uses it; a later card may take it out.
*   **Piece 5** (the play report), the manifest's label and plain-words fields, save version 3.
*   **Chapter 1's content**, and the two changes its wiring needs in the Prologue's sheet (open question N6).
*   **Fixes to the old emitter.** It is retired (Q2).
*   **A second game.** Only the sample game.

## Decisions

**The author's, 30 Nov** ("all recommended"); the record is in [brainstorm.md, "Decisions"](./brainstorm.md).

| # | Decided | Today |
|---|---|---|
| Q1 | The box stays 7 sessions, in a fixed order | Stands. The fall-off order is now 4a's |
| Q2 | `--emit phaser` is retired. The branch `prologue-frozen` keeps it | Stands |
| Q3 | The setup moves in one checked move. No shared drafts reader. *Overrides Piece 3's method, not its result* | Stands |
| Q4 | A quest is declared in the shape the code reads today, with `STAGING`'s fields folded in. *Overrides Piece 3's quest shape* | Stands |
| Q5 | The engine's box is modelled in Half 2, in Python | **Reversed by 5a** |
| Q6 | The strings from the old games go into `story/drafts/FROM-THE-OLD-GAME.md`, with a `PROVENANCE.md` row | Stands |
| Q7 | The sample game's sources are in `tools/story/tests/sample-game/` | Stands |
| Q8 | The word list is `game-v2/core/vocab.json` | **Replaced by 3a** |
| Q9 | A quest is declared once, in the sheet of the chapter where it starts. Every compile reads all sheets | Stands |
| N1 | Chapter marking is in, option c: an "exactly this chapter" mark, and the engine sets the save's chapter | **Replaced by 1a.** Chapter marking stays in; its form changed |
| N2 | An `- id:` line in each reply's section of `story/drafts/FOLLOW-UPS.md` | Stands |

**The author's, 1 Dec**, to the seven questions of the North Star brief: "1a. 2a. 3a. 4a. 5a. 6a. 7A."

| # | Decided |
|---|---|
| 1a | One `begins` flag per chapter pack, listed in `game.json`. The compiler adds it to every entry of that pack. Later packs are tried first (one engine card). The save screen works the chapter out from the flags |
| 2a | Where two chapters give the same person something, the later chapter's entry wins when its condition holds; else the earlier one's. Each chapter writes new words for the people it meets again |
| 3a | One schema file replaces the word list and its drift tests |
| 4a | The box of 7 sessions stays the kill point. What falls off: part of phase 8 (the sample's second chapter, the kind `sign`), then phase 7 |
| 5a | The page fit is checked by the engine's own fitter, in a test. **This reverses D6 and Q5 of 30 Nov**: no fit model in Python, no golden pages, and a line that does not fit is reported by the test run, not by the compile |
| 6a | No text-by-id file now |
| 7a | CinderKing's data in its own folder: after merge 2, as its own small design |

**Made in this draft.** D1 to D5 are Draft 2's and stand. D6 is reversed (5a). D7 and D8 are rewritten. D9 to D14 are new.

*   **D1. The gate covers `P.json` and `items.P.json`.** The report and the story tree page are not gated. Their words
    change when names leave.
*   **D2. Two flags.** `--root` is the game sources; default, the repository. `--content` is the game folder; default,
    `<repository>/game-v2`, found from the tool's own place, not from `--root`.
*   **D3. A reference in the setup keeps scene numbers.** Piece 3 said references go by scene id and line id. Scenes and
    events have no ids today. Giving them ids is left for later.
*   **D4. A step type `free`.** A quest step that some other entry moves on (a chest emptied, a keepsake found). The
    emitter writes nothing for it. `pellas-knight` and the sample's chest step need it.
*   **D5. Compiled wins.** Where the compiled sample pack differs from Half 1's hand-written one, the compiled one
    replaces it after one diff the author sees. The sample play-through must pass on it.
*   **D7. Every entry of a later pack is marked**, with or without a condition of its own. No guess rule.
*   **D8. Later packs first, in the first-true lists only.** Things, triggers, patches and gates keep their order.
*   **D9. A thing carries the mark twice:** in `show` and in each `says` entry.
*   **D10. A gate is not marked, because it cannot be.** A later pack's gate on a map an earlier pack uses stops the
    compile (N4 asks the author to confirm).
*   **D11. A later pack's thing may not stand on a spot an earlier pack's thing is on.** The compile stops (N5).
*   **D12. A chapter must be listed in `game.json` before it compiles.** The compiler reads its `begins` from there.
*   **D13. The stub chapter is kept** as a test fixture. The gate scene is not built.
*   **D14. The build order after phase 6** is: phase 8's first part, phase 7, phase 8's second part, phase 9.

## Open Questions

N3 of Draft 2 is closed: the mark means "this chapter or later", because a flag is never cleared.

**N4. A gate of a later chapter on an earlier chapter's map.** A gate has `until` and no `when`, and the condition
language has no "or" (see "Gates"). So the compiler cannot hold such a gate back until its chapter begins.

*   a. **The compile stops** and says: use a solid thing with a `show`, which is marked. It is how Tuxemon blocks a
    way (a blocking sign made only while a flag is not set). A thing blocks one cell, not a whole exit. No engine change.
*   b. Gates get a `when`, read by `gateAt` and `closedBlocks` (`game-v2/core/story.js:159-200`). The card grows by one
    step in a second file, and the pack gains a field.
*   This draft assumes **a**. If Chapter 1's beat sheet closes a road in Brindlemere, b is needed and is asked for then.

**N5. New words for an old thing.** A later chapter cannot change what a Prologue sign says: the first thing on a cell
answers, and that is the Prologue's (see "Things").

*   a. **Not now.** The compile stops when a later pack's thing uses an earlier pack's spot.
*   b. One more card: a later pack may name an earlier thing's id, and its `says` entries go ahead of the earlier
    ones, as a person's talks do. It is the same pattern (RPG Maker's pages). It changes a rule that step 868 tests.
*   This draft assumes **a**.

**N6. The Prologue's own east road must change when Chapter 1 is wired.** Two entries of `P.json`, both found while
drafting (run):

*   The stop sign: a third gate on the east exit, `until: chapter-2`, "The road to Thornwood: Chapter 1. It is still
    being written, so for now the Prologue ends here." (`game-v2/data/story/P.json:4113-4114`). Every gate of an exit
    must be open to pass, so no later pack can open it. It must leave the Prologue's sheet.
*   The first east gate is open `until: stage:the-restless-crypt:1-5` (`P.json:4068`). A finished quest has no stage
    (`game-v2/core/cond.js:109-113`), so the road closes again when the crypt quest is done.

Both are content, and both change `P.json`. Neither is in Half 2; the byte gate holds through merge 2. The author
decides, at Chapter 1's wiring, with the diff in hand. They are listed here so that the first diff is no surprise.

## Critical User Journeys (CUJs)

### CUJ 1: Claude compiles the Prologue on a machine without the old builds

Claude runs `python3 tools/story/compile.py P --out <dir>`. No folder outside the repository is opened. `P.json` is the
committed one, byte for byte.

### CUJ 2: Chapter 1 brings a new quest

The author approves a Chapter 1 script and drafts. Claude writes `story/sheets/C1.json` with a `quests` part that declares
the quest and a `staging` part that places its people. The compile writes `C1.json`. No Python changes. `game.json`
gains one line in `packs`.

### CUJ 3: A reply is reworded

The author fixes a typo in a reply's words. Claude changes the sheet and the heading in `FOLLOW-UPS.md`. The compile
passes; the reply's id is the same; a save that had asked it still has.

### CUJ 4: The second game has a chest

The sample game's draft says `kind: chest`. Its `story/kinds.json` says what a chest is. The compile writes a thing that
opens the loot screen. CinderKing's compiler files are the same files.

### CUJ 5: Chapter 1 gives Pella something new to say

Pella's last Prologue talk has no condition. Chapter 1's sheet gives her a talk with no condition too. `game.json`
lists Chapter 1's pack with `begins: left-for-thornwood`, so the compiler writes that talk with
`when: "left-for-thornwood"`. The player leaves by the east road, the cover of Chapter 1 shows, and the gate sets the
flag, as it does today. Back in the Kettle, Pella says the new line. A save from before the cover still gets the old one.

### CUJ 6: Chapter 1 puts a notice on the village green

Chapter 1's draft places a notice on a free spot of Brindlemere. The compiler writes the thing with the flag in its
`show` and in each of its `says` entries. Before the cover the spot is empty: nothing is drawn, nothing blocks, A does
nothing and no arrow shows. After the cover the notice stands there.

## Technical Plan (Architecture)

### How it fits together

**Pattern copied:** Solarus, "the folder is the game" (`S/src/core/QuestFiles.cpp:303-330`): everything a game is
comes from its own folder, named on the command line.

```text
 <root>/story/sheets/*.json      every sheet: the quest declarations (Q9)
 <root>/story/sheets/<ch>.json   the chapter's sheet: scenes, quests, staging, notes
 <root>/story/<script>.md        the script; <root>/story/drafts/*.md the drafts
 <root>/story/titles.json, flags.json, kinds.json
            |
            v
   tools/story/compile.py <ch> --root <root> --content <game folder> --out <dir>
            |        ^
            |        +-- Sources:  <content>/data/cast.json, items.json, covers.json, audio.json, overlays.json,
            |                      game.json, srd/*.json, maps/*.tmj;   game-v2/core/schema.json (the engine's, from phase 6)
            v
   <dir>/<ch>.json  items.<ch>.json  manifest.json  emit-engine-report.md  story-tree-<ch>.html
   <dir>/pages.<ch>.json   (from phase 7: every page, for the fit test)
```

Calls:

```text
python3 tools/story/compile.py P --out <dir>
python3 tools/story/compile.py S --root tools/story/tests/sample-game --content game-v2/test/sample-game --out <dir>
```

`--emit engine` is still accepted and does nothing. `--emit phaser` and `--build` stop with one line naming the branch
`prologue-frozen`. `--books` goes. A `quotable` path that leaves `--root` stops the compile.

### Every read of the old builds, and its new source

**Pattern copied:** none for the move itself. Each new source is the game's own data file, as Tuxemon's checks read
the game's own tables (`T/tuxemon/database/validator.py`: `has.db_entry`, `has.file`).

Checked against `compile.py`, `emit_engine.py`, `emit_phaser.py`, `story/sheets/P.json` and `tools/story/tests/` (run:
a search for every use of the build object).

| # | Read today | Where | New source |
|---|---|---|---|
| 1 | The talk box's six numbers | `compile.py:60` (`build.js`), used at `emit_engine.py:986` | Phase 2: `fit.DEFAULTS` (`fit.py:21`), the same six numbers. Phase 7: none. The compile measures nothing; `lift.fit` reads `<content>/data/layouts.json` |
| 2 | A person | `compile.py:149`, `:274`, `:462`, `:478` | `Sources.npc`: `<content>/data/cast.json`, `people` |
| 3 | A person's old lines, for "kept" | `compile.py:168` | none: the two kept lines become quotes of `FROM-THE-OLD-GAME.md` |
| 4 | A quest | `compile.py:182`, `:474`; `emit_engine.py:473`, `:492` | `Sources.quest`: the `quests` part of the sheets |
| 5 | A quest's or step's old value, for "kept" | `compile.py:191`, `:200` | none: no quest field is kept in the Prologue (run) |
| 6 | A quest item | `compile.py:206`, `:279` | `Sources.item`: `<content>/data/items.json`, `list` |
| 7 | Journal pages, for "kept" | `compile.py:211` | none: the three kept pages become quotes |
| 8 | Closed gates' lines, for "kept" | `compile.py:223` | none: no gate line is kept in the Prologue (run) |
| 9 | Quest lengths | `compile.py:282`; `emit_engine.py:463`, `:2532`, `:2594` | `Sources.quest_lengths`: the declared steps, over all sheets |
| 10 | Every quest of the world, for one "needs code" feature | `compile.py:288` | removed with the old emitter |
| 11 | Who may speak in the script | `compile.py:424` | `Sources.speakers`: each person's `name` and `short` in the cast, and the hero's name |
| 12 | What the old game's code can do | `compile.py:438`, `:492` (`emit_phaser.detect`, `capabilities.json`) | removed with the old emitter |
| 13 | Who has a portrait | `compile.py:453`; `emit_engine.py:2510` | `Sources.portraits`: the people of the cast with a `portrait`, and the hero |
| 14 | People's names for the fit check | `emit_engine.py:2505` | `Sources.npc` |
| 15 | A defeat step's monster and name | `emit_engine.py:751-753` | the declared step's `monster` and `as` |
| 16 | Rule items and monsters | `emit_engine.py:2582-2588` | `<content>/data/srd/items.json`, `monsters.json` only |
| 17 | Covers | `emit_engine.py:2589` | `<content>/data/covers.json` |
| 18 | Every person and quest item, to check ids | `emit_engine.py:2590-2591` | `Sources.people`, `Sources.item_ids` |
| 19 | The second old build, as quotable text | `story/sheets/P.json:16-17`; `compile.py:694-701` | `story/drafts/FROM-THE-OLD-GAME.md`; the two paths leave `quotable` |
| 20 | The default folder | `compile.py:715`, `:734`, `:746` | removed |
| 21 | The report's "Old build" line and "Kept" section | `emit_engine.py:2622`, `:2646` | removed |
| 22 | The tests' builds | `tools/story/tests/helpers.py:14`, `:17`, `:26-27`; `skipUnless(have_build …)` in `test_compile`, `test_emit_engine`, `test_fit`, `test_proof`, `test_quote` | a fixture, `tools/story/tests/data/fixture-game/` (below) |

Rows 2, 11, 13, 16 and 18 make the checked lists shorter: five people in place of 53. That can change an error or a
warning. It cannot change the pack. If the Prologue then fails a check, the missing name is added to the game's data, not
to the compiler.

### The Sources object

**Pattern copied:** Tuxemon's cross-reference checks (`T/tuxemon/database/validator.py`): one helper answers "is there
such a person, item, file", and every check asks it.

One class, `tools/story/sources.py`. It replaces `emit_phaser.Build` everywhere.

```text
Sources(content_dir, sheets)            sheets: every sheet under <root>/story/sheets/, loaded
  .npc(person id)    -> {"id", "name", "short"?, "face": bool} or None
  .quest(quest id)   -> the declared quest (schema below) or None
  .quest_lengths()   -> {quest id: number of steps}, for quests that declare steps
  .item(item id)     -> {"id", ...} from data/items.json, or None
  .people()          -> [person id]
  .item_ids()        -> [item id]: data/items.json and data/srd/items.json
  .monsters()        -> [monster id]: data/srd/monsters.json
  .covers()          -> [cover id]: data/covers.json
  .speakers()        -> {name or short name}
  .portraits         -> {person id}
  .hero              -> {"id", "name"}: cast.json hero.id, game.json start.hero.name
  .sounds, .loops    -> data/audio.json;   .overlays -> data/overlays.json
  .packs             -> data/game.json packs: [{"chapter", "file", "begins"?}]   (phase 4)
  .earlier(chapter)  -> the packs listed before that chapter, loaded          (phase 4)
  .moods             -> every mood named in cast.json
```

The quest and person calls keep the names and return shapes `Build` has, so the lines that call them do not change.
Five places read `build.world[...]` or `build.folder` directly (rows 8, 10, 14, 16 to 18); those lines change to the
calls above. A quest declared in two sheets stops the compile.

### The sheet, version 3

**Pattern copied:** Tuxemon keeps a campaign's shared events in one file per scenario and its quests as data rows
(`T/mods/tuxemon/db/mission/`). The sheet is that file for one chapter.

`sheet.py` accepts `"sheet": 2` and `"sheet": 3`. Version 3 adds three top-level keys. The Prologue's sheet becomes
version 3 in phase 2.

| Key | Since | Holds |
|---|---|---|
| `quests` | phase 2 | the quest declarations |
| `staging` | phase 3 | the setup |
| `notes` | phase 3 | a list of strings for the report: today's `ASSUMED` and `known_gaps` |

The scenes' own `quests` sections stay as they are: they hold a quest's words. The sections `sheet.py:41` calls "code
only" keep their checks; the name goes with the old emitter.

### The quest declaration

**Pattern copied:** Tuxemon's missions: a quest is a data row with steps (`T/mods/tuxemon/db/mission/spyder.yaml`,
`MissionModel`). The field names stay the ones the code reads today (Q4).

`quests` is an object keyed by quest id. This is what the code reads today from the old build's quest, plus what
`STAGING` holds under `quests`, `pays_gold`, `finds` and `defeats`.

| Field | Type | Needed | Meaning |
|---|---|---|---|
| `name` | text | yes | The quest's name. Player text: a quote, or `{"new": …}` |
| `kind` | `"main"` or `"side"` | yes | |
| `chapter` | string or whole number | yes | As the pack has it today: `"P"`, `1` |
| `giver` | person id | no | A scene's `gives_quest` may still name another |
| `reward` | `{"xp": number, "gold": number}` | no | Given on the last talk step |
| `pays_gold` | true or false | no, false | Whether the last talk pays `reward.gold` |
| `from` | path of a draft | no | The quest's words are in that draft (the keepsakes' quest) |
| `steps` | list of steps | no | Without it the quest has no known length, as `pellas-knight` today |

A step:

| `type` | Other fields | The emitter writes |
|---|---|---|
| `talk` | `npc`: person id | a talk of that person at `stage:<quest>:<n>`, as today |
| `fetch` | `find`: `{"id": thing id, "at": "map#spot", "sprite": "folder:name"}` | a thing, as `finds` today |
| `defeat` | `monster`: id; `as`: text, optional; `fight`: `{"id", "at", "monster"?, "backdrop"?, "sprite"?, "search"?}` | a thing that starts the fight, as `defeats` today |
| `free` | none | nothing (D4) |

A step's words (pages, what it gives, the received line, the journal line) stay in the scene's `quests.<id>.steps.<n>`,
as today. `name` and `as` are checked like any other player text.

The Prologue's four, in short: `lost-things` (talk, fetch, fetch, fetch, talk; reward 25 XP); `cellar-rats` (talk,
defeat, talk; `pays_gold`); `the-restless-crypt` (six steps, `chapter: 1`; declared in the Prologue's sheet because it
starts there); `pellas-knight` (`from: story/drafts/KEEPSAKES.md`, no steps).

In phase 2 the declarations hold what the old build gave. In phase 3 the four `STAGING` keys are folded in. `finds` and
`defeats` are keyed by step number in Python; inside a step they need no key.

The refusal at `compile.py:189` goes. A quest named in a scene and declared in no sheet stops the compile.

### The setup (`staging`)

**Pattern copied:** Solarus keeps what stands on a map in the map's data file, not in code
(`Z/data/maps/24.dat:4525-4531`). Both studies say not to copy "script everything"; this moves the last block of
content out of Python.

The setup is `STAGING["P"]` written as JSON, key for key, with these changes only:

| In Python | In the sheet |
|---|---|
| `quests`, `pays_gold`, `finds`, `defeats` | gone: folded into the quest declarations |
| `known_gaps` | gone: moved to `notes` |
| `Ref(5, "scene")`, `Ref(6, "night", lo=1, hi=4)`, `Ref(5, "storm", "set-flag")` | `{"ref": {"scene": 5, "event": "scene", "field": "pages"}}`, with `"lo"` and `"hi"` when given, and `"field": "set-flag"` or `"who"` |
| `QuestOn(7)` | `{"quest-of": 7}` |
| the comprehension that builds `scenery.at` | the twelve entries written out, in the same order |
| tuples | lists |
| Python comments | a `"//"` string beside the entry where the comment says why; otherwise dropped |

A test loads the new `staging`, turns `ref` and `quest-of` back into `Ref` and `QuestOn`, and compares it with the
Python dict less the folded keys. Then the dict is deleted. The check at `emit_engine.py:363` becomes: a sheet with no
`staging` gets an empty setup. Every reader already returns nothing when its key is missing.

In phase 5 the setup changes shape in four places, each with the gate:

1.  **`drafts`, an ordered list.** Today one line fixes the order in which draft files become things
    (`emit_engine.py:562`). It becomes a list in the setup. Each entry is `{"kind": <draft kind>, …}` with that kind's
    fields. The Prologue's list, in today's order: searches (the cellar), keepsakes, shelves, signs (the library), signs
    (the chapel), item-spots (the candles), signs (the looks), signs (the scenery), containers, signs (the signs). The
    old keys `cellar`, `library`, `chapel`, `looks`, `scenery`, `signs`, `containers`, `keepsakes` go.
2.  **`events` entries get a `type`.** The emitter stops reading an event's name and reads its type:

    | `type` | Was the event named | The emitter writes |
    |---|---|---|
    | `trigger` | `storm` | the entry's `trigger`, as it is |
    | `hint-trigger` | `wear-line` | the entry's `trigger`, with the sheet event's `text` as a `hint` |
    | `scene` | `night` | nothing here; the scene is in `scenes` |
    | `pages` | `scene` (new entry; it had none) | nothing here; a `ref` in `scenes` uses its pages |
    | `encounters` | `encounters` | an `encounters` row |
    | `cover` | `cover` | the cover, at a talk's end or at a gate |
    | `not-data` | the `not_data` list | a gap in the report |

    The report's sentences are built from the entry's fields.
3.  **`hero_voice` replaces `thoughts`.** `{"mood": "calm", "roads": true}`. The `who` comes from `Sources.hero`. The
    unused `lines` list goes.
4.  **`long_ok`**, a list of first words that excuse a talk from the page limit. It holds the one string `LONG_OK` has
    today (`emit_engine.py:2549`).

### Chapters hand over

**Pattern copied.** Neither North Star has chapters (solarus.md §5; tuxemon.md §4). Both use a flag that is set once
and read everywhere.

| Rule | Copied from |
|---|---|
| A later pack names one flag, `begins`. It is true from the moment its chapter starts, for ever | Solarus: `game:set_value("b905", true) -- enable the dark world` (`Z/data/maps/87.lua:38`). The list in `game.json` is what both studies say the two projects lack |
| The compiler adds that flag to every entry of the pack | Tuxemon: one entry per story state on a spot, each gated by a flag (tuxemon.md §4, gates 1 to 3) |
| The flag is set by an ordinary `set-flag` in the earlier chapter's content | Solarus `game:set_value`; Tuxemon `set_variable`; the Pokemon decomp's `setflag` (from memory) |
| Where two packs give the same person a talk or a place, the later pack's entry is tried first | RPG Maker: the highest-numbered page whose conditions hold is the one that runs (from memory) |
| A later pack's thing is not there until the flag is set | Tuxemon: `create_npc` only while a variable is set (`spyder_paper_town.tmx`, object 158). The Pokemon decomp hides an object by a flag (from memory) |
| The data checker refuses a `begins` flag that no earlier pack sets | The fix for Tuxemon's gap: 221 flag names, no list, and a flag can be read and never set |

**What the engine has today** (run).

*   A flag is set and never cleared: there is `set-flag` and no command to clear one (`game-v2/core/effects.js:8`).
    So a flag that begins Chapter 1 is still true in Chapter 3.
*   The Prologue already sets Chapter 1's flag. The second gate of the east road shows the cover `ch1` and then runs
    `set-flag: left-for-thornwood` (`game-v2/data/story/P.json:4076-4082`). Kept save 7 does not have the flag; kept
    save 8 has it (`tests/saves/P-7-road-open.json`, `P-8-end.json`).
*   Packs are joined with a later pack's entries last (`game-v2/core/content.js:120-197`). `start` and the plain values
    come from the first pack only (`:131-137`).
*   The loader reads `chapter` and `file` of a `packs` entry and ignores any other key (`content.js:51-54`, `:77`). So
    `begins` needs no engine change, and the engine never reads it.
*   The save holds `chapter`, always the first pack's (`game-v2/core/state.js:28`). No page shows it (a search of
    `game-v2/pages/` finds none).

**In `game.json`.**

```json
"packs": [
  { "chapter": "P",  "file": "data/story/P.json" },
  { "chapter": "C1", "file": "data/story/C1.json", "begins": "left-for-thornwood" }
]
```

**The rules.**

1.  **The first pack has no `begins` and gets no mark.** The whole Prologue is such entries. `game.json` changes only
    when Chapter 1's pack is listed.
2.  **Every later pack names one `begins` flag.** The compiler reads it from `<content>/data/game.json`. A chapter
    that is not listed there does not compile; the message prints the line to add (D12).
3.  **The compiler marks every entry of a later pack** (D7; the table below says where the flag goes).
4.  **Nothing new sets the flag.** An earlier chapter's content does, with `set-flag`. The compiler and the engine do
    nothing at that moment.
5.  **Later packs are tried first** in the first-true lists (the card, D8).
6.  **The data checker holds the line** (below).
7.  **The chapter a save is in** is the last pack of `game.json` whose `begins` flag the save holds; with none, the
    first pack. Nothing shows it today, so nothing is built for it in Half 2. The rule is fixed now so that a save
    screen can use it later (answer 1a).

**The mark, list by list.** "Picked" says how the engine reads the list; all in `game-v2/core/story.js`.

| Part of the pack | Picked | The flag goes into | The card puts later packs first |
|---|---|---|---|
| a person's `talks` | the first true (`:10-17`) | each talk's `when` | yes |
| a talk's `replies` | every true one (`:42-59`) | nowhere: a reply is reached only through its marked talk | — |
| `places` | the first true for each person (`:110-133`) | `when` | yes |
| `journal` | the first true, and the first true for each quest (`:281-323`) | `when` | yes |
| `locks` | the first true for the door (`:213-221`) | `when` | yes |
| `lights` | the first true for the map (`:245-254`) | `when` | yes |
| `encounters` | the first true for the map and zone (`:329-339`) | `when` | yes |
| `triggers` | every true one, in pack order (`:352-376`) | `when` | no |
| `patches` | every true one (`:261-269`) | `when` | no |
| `things` | all on the map; the first on a cell answers | `show`, and each `says` entry's `when` (see "Things") | no |
| `gates` | every gate of an exit must be open (`:159-168`) | nowhere: it cannot (see "Gates") | no |
| `scenes`, `quests`, `texts`, `doors` | by key; a key in two packs stops the load (`content.js:185-190`) | nowhere. The compile stops on a key an earlier pack has | — |
| `start` | the first pack's only (`content.js:131-137`) | nowhere. The compile stops when a later pack has a `start`, and says to use a trigger or the gate that sets the flag | — |
| `flags` | joined, none twice (`content.js:146-153`) | the `begins` flag is added, in the order of `story/flags.json` | — |

How the mark is written: no `when` becomes `"<flag>"`; a string becomes `["<flag>", "<string>"]`; a list gets the flag
first. A list is "all must hold" (`game-v2/core/cond.js:78-82`). The same for `show`. A condition that already names
the flag is left as it is. The `if` conditions inside a script are not marked: a script is reached only through a marked
entry. The mark is one function. It runs when the lists are complete and before the pack's flags are worked out
(`emit_engine.py:701-712`), so that the flag is counted as used: a flag that is used and not declared is an error
(`:2497`). The patches are made later (`:731`) and are marked there. For the first pack the
function is not called, so the Prologue's bytes cannot change.

**Things.** Read: `thingsOn` (`story.js:82-99`), `entryFor` (`:141-150`), `game-v2/systems/reach.js:38-39`,
`game-v2/systems/walk.js:350-353`, `game-v2/systems/actors.js:232-236`.

*   A thing whose `show` is false stays in the list, with no picture and not solid (`story.js:91-95`). The engine
    keeps it "so A on its spot can still answer". So the flag in `show` alone is not enough: A on the empty spot would
    still speak.
*   A thing answers with the first true entry of its `says`. With none, the hint arrow does not offer it
    (`reach.js:38-39`) and A does nothing (`walk.js:352-353`). So the flag in each `says` entry alone is not enough
    either: a thing is solid unless told otherwise (`story.js:95`), and it would stand in the way unseen.
*   **So a thing gets both** (D9). Before the flag: not drawn, not solid, no arrow, no answer. A thing with no `says`
    entries gets the flag in `show` only.
*   **Two things on one cell.** The first thing on a cell is the one found (`actors.js:232-236`), and things keep pack
    order, so that is the earlier pack's. A later pack's thing on the same spot would never answer, before or after
    the flag. The compile stops and names both things (D11, N5).

**Gates.** Read: `gateAt` and `closedBlocks` (`story.js:159-200`), `walk.js:449-463`, `cond.js:16-19`, `:78-82`.

*   A gate is closed while its `until` is false. A gate that should not exist before its chapter must be open then:
    open when "the chapter has not begun, or `until` holds".
*   The condition language cannot say that. A list is "all must hold" (`cond.js:78-82`), and `not:` wraps one
    condition, not a list (`:16-19`). There is no "or". So no rewriting of `until` carries the mark.
*   Gates are not a first-true list either. Every gate of an exit must be open to pass; the first closed one answers
    (`story.js:162-166`). A later pack can add a closed gate. It can never open an earlier pack's.
*   And the exit's target is read from the first gate entry of that exit (`walk.js:457`). If the card put a later
    pack's gates first, an exit whose later gate has no `to` would throw "exit leads nowhere" (`:458-460`). **So the
    card leaves `gates` in pack order.** Draft 2 had this wrong.
*   **The rule (D10).** A gate of a later pack is written as the chapter's author wrote it, unmarked. It is allowed
    only on a map that no earlier pack uses. A map is "used" by a pack that names it in a place, a thing, a trigger, a
    gate's `map`, a light, a lock, an encounter or a patch; a gate's `to` does not count. On any other map the compile
    stops, and says: block the way with a solid thing that has a `show`. That is Tuxemon's way (`spyder_paper_town.tmx`,
    object 134: a blocking sign made only while a flag is not set).
*   What this leans on: the player cannot stand on a later chapter's own map before that chapter begins. For Chapter 1
    it holds: the only way to Thornwood is the east gate, and its `do` sets the flag first. The compiler does not
    prove it. `lift.chapters` plays it.

**Maps are not marked.** A door is part of the map file, not of a pack. A door added to a Prologue map for a Chapter 1
room is open at once, and the room is then empty until the flag is set. That is for the chapter's author to avoid; a
lock written in the later pack would itself be marked and so could not hold the door shut before the chapter.

**Why the Prologue keeps working.**

*   With one pack the join does nothing: the loop starts at the second pack (`content.js:124`).
*   With a second pack listed and the flag not set, every entry of the second pack is false. So the first true entry
    is the Prologue's, as today.
*   With the flag set, the second pack's entries are tried first. One whose own condition is false falls through to
    the Prologue's entry. That is RPG Maker's rule, and answer 2a.
*   Tried on a scratch copy of `game-v2/core/` with the card's change and a hand-made second pack (run). Kept save 7:
    Pella's Prologue line, no light, the Prologue's journal line; the second pack's thing has no picture, is not solid
    and has no entry. Kept save 8: the second pack's talk, place, light and journal line. With one pack the joined
    pack equals `P.json`.

**What of the Prologue shows in Chapter 1** (run: every entry of `P.json` with no condition, or with one that stays
true).

| Prologue entry | In Chapter 1 | Wrong? |
|---|---|---|
| The last talk of Elder Maren, Mabel Fenn and Pella, with no condition | Still theirs, until Chapter 1 gives the person an entry that is true; that one is tried first | No. It is the fallback (2a). A person Chapter 1 gives nothing keeps her last Prologue words, which may read stale (Pella on the ham). Chapter 1's draft writes new words for the three |
| Orwyn's and Old Hollis's talks | All have conditions of the Prologue's quests | No |
| The default places of the five people | Still theirs, until Chapter 1 places the person | No |
| Triggers: all eleven are `once` | Those not yet fired can still fire (the tips) | No: wanted |
| Things: signs, scenery, containers, books | Stay | No: wanted |
| The wheat-field encounters, `when: armed` | Stay, until Chapter 1 gives the same zone its own | No |
| Lights: the morning tint, while `stage:the-restless-crypt:0` | Ends when Maren hands the quest over | No |
| The lock on the house door | Storm night only | No |
| Gates: north, south, west `until chapter-2` | As written | No |
| Gates: the east road's three | The stop sign stays shut; the first shuts again when the crypt quest is done | **Yes, twice.** Open question N6: the Prologue's sheet changes at Chapter 1's wiring |
| `start` | Only the first pack's runs | A trap for Chapter 1, caught: the compile stops on a later pack's `start` |

**The data checker's part** (`game-v2/test/data-check.mjs:80`, which today asks only for `chapter` and `file`).
Pattern: Tuxemon's validator, with the check it lacks.

*   The first pack has no `begins`. Each later pack has one, a flag id. No two packs name the same flag.
*   That flag is in the `flags` of an earlier pack, and some script of an earlier pack runs `set-flag` with it.
*   Every entry of a later pack carries its flag, as the table above says. This catches a pack edited by hand.
*   No gate of a later pack is on a map an earlier pack uses.

**The card.** One card, written by Qwen from Claude's card folder.

| | |
|---|---|
| Card | `sprints/cards/v2-later-first/`, round V2LF, one step: 927 (the next free number today; 926 is the last of V2NS) |
| File | `game-v2/core/content.js` only: `_mergePacks` (`:120-197`) and its comment |
| Change 1 | A list `FIRST_TRUE = ['places', 'journal', 'locks', 'lights', 'encounters']`. In the lists branch (`:140-165`), for a key in that list the later pack's entries go ahead of what is joined so far, in their own order. Every other list (`things`, `triggers`, `gates`, `patches`, any new key) is joined as today, the later pack last. `flags` as today |
| Change 2 | In the `talks` branch (`:174-182`), a person's talks from the later pack go ahead of the joined ones (`:179`) |
| Not changed | The repeated-id errors (`:155-160`, `:185-190`); `start` and the plain values; the copy-before-join rule; `loadContent`. `begins` is not read |
| With three packs | The order is third, second, first: each later pack goes ahead in turn |
| Queued | After V2NS has landed: its step 924 changes `content.js` too (the cards-same-file rule) |
| Reference | `later-first.diff`, written and run by Claude before the card is queued |

Step test `sprints/cards/v2-later-first/tests/step-927.mjs`, in Node, on the sample game's data with a second and a
third pack made in the test (the rule from the testing-quest pattern: new step tests run on the sample game). Its
checks, by name:

| Check | Passes when |
|---|---|
| `one-pack` | With one pack, `content.pack` equals the pack file, for the sample game and for `data/story/P.json` |
| `talks.later-first` | A person with talks in two packs: the joined list is the second pack's, then the first's |
| `lists.later-first` | `places`, `journal`, `locks`, `lights`, `encounters`: the second pack's entries first, each pack's own order kept |
| `lists.kept` | `things`, `triggers`, `gates`, `patches`: the first pack's, then the second's. `flags`: joined, none twice |
| `three-packs` | Third, second, first in every first-true list |
| `pick.before` | With no `begins` flag in the state: `talkFor`, `placesOn`, `lockFor`, `lightFor`, `encounterFor` and `journal().now` give the first pack's answer |
| `pick.after` | With the flag: each gives the second pack's answer |
| `pick.fallback` | With the flag, and the second pack's entry held false by its own condition: the first pack's answer |
| `gate.to` | An exit with a gate in both packs, the second with no `to`: the first gate entry of that exit still has the `to` |
| `errors.same` | A thing id and a quest id that repeat an earlier pack's: the same `ContentError` as today, naming the later file |
| `untouched` | What `getJson` gave is not changed. A `packs` entry with `begins` loads the same as one without |
| `saves` | Copies of kept saves 7 and 8 in the card's `assets/` (the runner's build has no `tests/saves/`), CinderKing's data with a stub second pack: on 7 Pella's talk is the Prologue's; on 8 it is the stub's |

It fails on the code as it is (`talks.later-first`, `lists.later-first`, `three-packs`, `pick.after`, `saves`) and
passes with the reference.

Older tests the card breaks:

| Test | Breaks because | Repair, in the card's `after-landing.patch` |
|---|---|---|
| `sprints/cards/v2-packs/tests/step-868.mjs:31` | It expects a person's talks joined with the later pack's last: `[...P.talks[person], P.talks[person][0]]` | Expect `[P.talks[person][0], ...P.talks[person]]`, and reword the message. Nothing is retired |

Run: step 868 on the scratch copy with the change gives that one failure, "talks: one person's talks in two chapters
join", and no other; its checks of `things`, `triggers`, `flags` and the errors still pass. A search of
`sprints/cards/*/tests/`, `game-v2/test/review/` and `tests/*.mjs` for a second pack (`data/story/C1`, a `chapter` of
`C1`) finds only steps 868 and 869, and 869 joins no packs. Every other test loads one pack, where the join does
nothing. Not run: the reference against all landed step tests and review tests. The card's own write-up does that
before it is queued, as V2NS's did.

### Ids (Piece 2)

**Pattern copied:** Solarus `project_db.dat`: the id is the name, and one index lists every one (solarus.md §1).
Tuxemon rows keyed by `slug`, and its migrations for renamed ids (`T/tuxemon/save_system/save_upgrader.py`), which
`- was:` copies.

*   **Follow-up replies.** Each section of `story/drafts/FOLLOW-UPS.md` gains a line `- id: <id>` with today's id (N2).
    The emitter takes the written id; `emit_engine.py:980-981` goes. A section with no id stops the compile.
*   **Keepsakes.** The table in `story/drafts/KEEPSAKES.md` gains a column `id`, holding today's slug (`old-horseshoe`).
    The emitter takes it; `:1417` goes. The thing stays `ks-<id>` and the item `<id>`.
*   **`mark`.** A `## mark` section of `story/drafts/TALKS.md` gains `- attach: <reply id>` in place of `- ask: <words>`
    (one section today). A reply that is marked must have an id.
*   **`reword`** finds a talk by its person and conditions, not by words (`ROWAN-VOICE.md:39`). It stays. **Thoughts**
    no longer match words at all (`emit_engine.py:1343-1346`). Piece 2 listed both; neither needs a change.
*   **`conds.py`** accepts `.` in an id.
*   **The manifest.** `<out>/manifest.json`: `{"manifest": 1, "chapter", "entries": [{"id", "kind", "file", "section"}]}`,
    sorted by id. Kinds: thing, reply, trigger, scene, quest, item. The committed copy is
    `<content>/data/story/manifest.<chapter>.json`. One file per chapter, so that two chapters do not write one file;
    Piece 2 said one file.
*   **`tools/story/ids.py`.** `check` runs inside every compile: an id missing, an id twice, or an id of the committed
    manifest that is gone with no `- was: <old id>` naming it stops the compile. `mint` prints the `- id:` lines for
    sections that lack one; it writes nothing unless called with `--write`.

No id changes, so the pack does not change.

### The names seam

**Pattern copied:** Tuxemon's `mods/tuxemon/mod.yaml` names the starting player and sprite; the engine and tools read
it and name nobody. Half 1 did this for the engine.

| Today | Becomes |
|---|---|
| `"who": "rowan"` in the emitter (about 17 lines) and the `rowan` checks in `validate` (`:2216`, `:2283`) | `Sources.hero["id"]` |
| The draft field `- rowan: <mood> \| <words>` (`:1050`, `:1101`, `:1155`; seven lines in `story/drafts/`) | `- hero:`. The seven draft lines are edited; no player word changes |
| "Rowan" in the plain-words conditions (`conds.py:169-177`) | the hero's name, passed in |
| `rowan`, "Rowan" and `portraits:rowan-…` in `storytree.py` (`:50`, `:66`, `:100-151`, `:212-228`, `:419-425`, `:497`) | the hero's id, name and portrait, read from the game folder; `storytree.py` gains `--content` |
| `ASSUMED` (`:261-303`) | the sheet's `notes` |
| The event handlers (`:575-603`) and their prose (`:580`, `:584`, `:586`, `:621`) | the `type` table above |
| The cellar reader (`:782-866`) and the `search` of a defeat (`:764-779`) | the draft kind `searches` |
| The chapel candles (`:1616-1659`) and the exception at `:1699` | the draft kind `item-spots` |
| `SIGN_WORDS` (`:2548`): a thing is a sign if its id holds "sign", "notice" or "post" | the kind `sign`, with `screens: 1` (phase 8, second part) |
| `LONG_OK` (`:2549`) | the setup's `long_ok` |
| Prologue words in messages and docstrings | reworded |
| The help text at `compile.py:727` ("the CinderKing repo") | reworded |

### The draft kinds that change

**Pattern copied:** Tuxemon's behaviours (`T/tuxemon/event/behaviors/talk.py`, `eventbehavior.py`,
`expand_behavior`): a short line that expands, before the game runs, into plain conditions and actions. **The rule
that comes with it:** a draft kind writes only entries a person could write by hand in the pack. It adds no meaning the
engine does not already have.

The other readers (signs, containers, keepsakes, follow-ups, talks, voice, observations, tips) keep their grammar. They
keep both field forms in use today: `at:` bare (`CONTAINERS.md`) and `- key:` (`KETTLE-CELLAR.md`).

**`searches`** (was the cellar). Things to search on one map: a foe in sight, a foe hidden, loot, or nothing.

```text
setup:  {"kind": "searches", "file": "story/drafts/KETTLE-CELLAR.md", "map": "kettle-cellar",
         "while": "stage:cellar-rats:1", "backdrop": "cellar", "id_prefix": "cellar-"}

draft:  ## <section>                      the section's name is the spot: <map>#<section>
        - foe: <monster id>               a fight
        - sprite: <folder:name>           with foe: in plain sight. Without: hidden, found by searching
        - title: <TITLE>                  no foe: a container on the loot screen
        - items: <item id> <item id>      what it holds; none: empty
        - mood: <mood>                    the hero's face; default calm
        > <one line>                      the hero's look, the first time only

        ## enter                          the hero's thought on the first step in
        - on: enter <map> from <map>
        - mood: <mood>                    default worried
        > <line>
```

Id rules, which keep the pack as it is: the thing is `<id_prefix><section>`; its flags are `searched-<thing id>` and
`beaten-<thing id>`; the trigger is `<id_prefix>enter`. A section named by a quest step's `fight.search` belongs to that
step: its thing has the step's `fight.id` and the flag `searched-<fight.id>`, and the reader skips it.

**`item-spots`** (was the chapel candles). A thing that takes an item and runs effects.

```text
setup:  {"kind": "item-spots", "file": "story/drafts/CHAPEL.md",
         "spots": [{"id": "chapel-candles", "at": "chapel#candles", "item": "candle-stub", "flag": "candle-lit",
                    "states": {"before": "before", "use": "light", "after": "after"},
                    "do": [{"heal": "full", "magic": true}, {"give": [], "xp": 50}]}]}

draft:  ## <id>-<state name>              three sections, one per state
        > <line>                          one or more
```

What is written, as today: three `says` entries on the thing. With the flag: the `after` lines. With the item: the `use`
lines two to a `say`, then `take` the item, then `do`, then `set-flag`. Otherwise: the `before` lines. All said by the
hero, mood calm. `states` names the three headings' endings, so `chapel-candles-light` keeps its heading. `do` holds
what the candles do in Python today (`:1657-1658`).

**`signs`** gains nothing but `"kind": "sign"` on its setup entry, from phase 8's second part (below).

### Kinds

**Pattern copied:** Solarus's enemy "breed" and custom-entity "model": a placed thing names a kind, and the kind holds
what all of them share. Tuxemon's rows by `slug`, where an entry overrides its kind field by field.

One file per game: `<root>/story/kinds.json`.

```json
{
  "kinds": 1,
  "list": {
    "empty":  { "who": "$hero", "mood": "calm", "once": true },
    "locked": { "who": "$hero", "mood": "calm", "once": true },
    "sign":   { "screens": 1 },
    "chest":  { "who": "$hero", "mood": "calm", "sprite": "containers:box", "solid": true, "loot": true }
  }
}
```

CinderKing's file holds `empty`, `locked` and `sign`. The sample game's adds `chest`.

| Field | Type | Meaning |
|---|---|---|
| `who` | `"$hero"`, a person id, or absent | who says the entry's line. `"$hero"` becomes the game's hero id at compile time |
| `mood` | a mood | default calm |
| `once` | true or false | said once, then the thing is used |
| `sprite` | `folder:name` | the thing's picture |
| `solid` | true or false | the thing blocks the way |
| `loot` | true or false | the thing opens the loot screen |
| `screens` | whole number | the page limit for this kind's things; default 2 |

Rules:

*   **Where a kind is named.** In a containers draft, the entry's `kind:` line, which `CONTAINERS.md` already has. In a
    signs draft, `"kind"` on the setup entry, for every thing of that file. Nowhere else in Half 2.
*   **Merge.** The kind's value is used unless the entry gives its own. A list replaces; it is not joined.
*   **Unknown kind.** The compile stops and names the file and the section.
*   **A containers entry with `once`** is written as today (`emit_engine.py:1596-1597`): `show: [not:used:<id>]`, one
    `says` entry with `once` and one `say` by `who`.
*   **A containers entry with `loot`** must have `title:` and may have `items:` and `emptied:`. It is written in the
    shape the cellar's rack has today (`:855-859`): one `says` entry, `when: [not:used:<id>]`, whose `do` is the look
    (said once, flag `searched-<id>`), then `open: loot` with the id, title and items, then, with `emptied:`,
    `{"if": ["used:<id>", <condition>], "do": [<effect>]}`.
*   **`emptied:`**, new grammar: `emptied: quest <quest id> on|advance|done [when <condition>]` or
    `emptied: sets <flag> [when <condition>]`.
*   **`screens`.** The page-limit check asks the thing's kind, not its id. The two things whose ids match `SIGN_WORDS`
    today are `crossroads-sign` and `notice-sign` (run), both from `SIGNS.md`; only that setup entry gets `"kind": "sign"`.

### The schema file

**Pattern copied:** Solarus's `EntityData.cpp`: one table that says, for each kind of entity, its fields, which are
required, and each default (`S/src/entities/EntityData.cpp:113-128`). Tuxemon does the same with one model per table
(`T/tuxemon/db.py`). For the verbs: the Pokemon decomp keeps every script command in one table (from memory). This
replaces Draft 2's word list (answer 3a).

`game-v2/core/schema.json`, found from the tools' own folder (`tools/story/../../game-v2/core/schema.json`). One path;
the compile stops if the file is missing.

| Part | Holds | Written from |
|---|---|---|
| `commands` | each verb, with its needed and its optional fields | `CMD_FIELDS` (`emit_engine.py:2128-2137`) |
| `conditions` | the condition forms | `VOCAB_DEFAULT` (`emit_engine.py:36-43`) |
| `triggers` | the trigger kinds | the same; `game-v2/core/story.js:353` |
| `objects` | the map object kinds, with `counter` | the same; `game-v2/test/data-check.mjs:42`; `game-v2/core/tiled.js:74-120` |
| `pages` | `shop`, `book`, `loot` | `VOCAB_DEFAULT` |
| `pack` | the pack's keys in order, each a list, an object or a value | `PACK_KEYS` (`emit_engine.py:32-33`); `data-check.mjs:38-39` |
| `entries` | for each list of the pack, an entry's fields, which are needed, and each default (a thing's `solid`: true; a place's `facing`: down) | the field sets in `validate` (`emit_engine.py:2403`, `:2412`, `:2423`, `:2445`, `:2453`, `:2464`, `:2475`, `:2479`); `story.js:95`, `:128` |
| `files` | the data files `game.json` must list, which carry a version, which are optional, the rule files | `game-v2/core/content.js:25-27`; `data-check.mjs:33-36` |

*   **Who reads it.** The compiler (`load_schema` replaces `load_vocab`, `emit_engine.py:316`) and the data checker.
    `VOCAB_DEFAULT`, `CMD_FIELDS`, `PACK_KEYS`, the field sets in `validate` and the checker's own lists go.
*   **The engine does not read it while the game runs.** Both studies warn against checking at start-up on the
    handheld. One test, `lift.schema`, holds the engine to it:
    *   the verbs equal the keys `buildHandlers` returns (`game-v2/main.js:60`; it adds `EFFECTS` at `:207`) with the
        runner's own `if`, `run` and `choice` (`game-v2/systems/runner.js:26-31`). The test names any word it leaves
        out (Draft 2 found one, `scene`);
    *   `triggersFor` accepts each trigger kind and throws on a made-up one (`story.js:353-355`);
    *   `parse` accepts an example of each condition form (`game-v2/core/cond.js:7-58`);
    *   the loader's three lists (`content.js:25-27`) and the map reader's cases (`tiled.js:74-120`) equal `files`
        and `objects`. Those are not exported, so the test reads them from the files' text.
*   **Not in it, because they are the game's:** sounds and loops (`<content>/data/audio.json`), overlays
    (`<content>/data/overlays.json`), moods (`cast.json`). The Python sets (`emit_engine.py:46-47`, `compile.py:61`)
    go. The two data files hold the same ids as the Python sets today (run).
*   **The pack's own `"vocab": 1`** (`emit_engine.py:717`) stays as it is written. It is in `P.json`.
*   **The rule for the engine** is the one `validate` already applies: a command, condition, trigger or page that is
    not in the file is an error that says "needs an engine change" (`emit_engine.py:2193`, `:2243`).
*   How the test calls `buildHandlers` is not settled: in the browser session the suite already runs (guess), or by
    reading the keys from the file's text.

### The page fit, checked by the engine's own fitter

**Pattern copied:** Tuxemon: the engine alone breaks text into pages (`T/tuxemon/ui/text_formatter.py:67-89`), and a
content test loads every map (`T/tests/tuxemon/test_folder_maps_tmx.py`). One model, run by a test over all content.
This reverses D6 and Q5 of 30 Nov (answer 5a).

*   **Today.** `fit.py` models the old game's box. The compile reads the box's numbers from the old build
    (`compile.py:60`), measures each talk page (`:441-448`) and each reply (`:368-369`, `emit_engine.py:988-990`), and
    `fit_check` measures things, follow-ups and scripts (`emit_engine.py:2501-2545`). A page that is too tall is a
    compile error.
*   **After.** The compile measures nothing. At the same places it lists each page: its path in the pack, the
    speaker's name, whether there is a face, the text, and the replies under it. The count of replies that can show
    at once is already worked out there (`conds.most_at_once`, `compile.py:465`, `emit_engine.py:2532`). The list is
    written to `<out>/pages.<chapter>.json`, beside the report. It is not gated and is not part of the game.
*   **The test, `lift.fit`,** compiles each chapter of a game, reads that file, and calls the engine's `fitPage`
    (`game-v2/core/textfit.js:145`) on every page with the game's own `talk.measure`
    (`<content>/data/layouts.json`). A page that does not fit is a failure that names the path and the line. A page
    that fits only without the face is listed, not failed. A reply longer than `reply_cols` is a failure.
*   **So the compiler knows which pages there are, and the engine knows whether one fits.** No box numbers and no
    fitting rule are left in Python. `fit.py`, `test_fit.py` and `golden_pages.json` go.
*   **What stays in the compile:** the page limit (one screen for a sign, two for the rest;
    `emit_engine.py:2552-2575`). It counts pages; it is not a fit model.
*   **What the author gives up:** a line that does not fit no longer stops the compile. The test run reports it.
*   **Verdicts.** The box is wider and taller, so some of today's warnings should go and no new failure should appear
    (guess). The step writes both lists, before and after, into `fit-verdicts.md`. A new failure in the Prologue is
    shown to the author, not silenced.
*   **If this phase falls off,** the old model stays in the compile on `fit.DEFAULTS` (phase 2). It is stricter than
    the game, as today.

The fit check never changes the pack.

### The sample game's sources

**Pattern copied:** Solarus's testing quest: a small game that exists to be tested, one small map per case, kept in the
repository and run headless (`S/tests/testing_quest/`; `S/tests/cmake/AddTests.cmake:59`).

`tools/story/tests/sample-game/story/` (Q7):

| File | Holds |
|---|---|
| `sheets/S.json` | version 3. One scene. `quests`: `sample-errand` (talk `keeper-wren`; free; talk `keeper-wren`; reward 20 XP, 5 gold, `pays_gold`). `staging`: the title, the start, Keeper Wren's place, the encounters, the `drafts` list |
| `SAMPLE-SCRIPT.md` | the keeper's lines and the journal lines |
| `drafts/YARD.md` | a containers draft: the chest, `kind: chest`, `emptied: quest sample-errand advance when stage:sample-errand:1` |
| `titles.json`, `flags.json`, `kinds.json` | as CinderKing's, for the sample |

Half 1's hand-written `game-v2/test/sample-game/data/story/S.json` was not made by these rules. Known differences: its
keeper turns the quest on from a talk (`not:active:sample-errand`), where the compiler starts a quest from `start` or a
trigger; its chest has a second entry ("Empty now.") that a loot container does not get. D5 applies. The sample
play-through of Half 1 (`lift.sample.play`, seven steps) is the judge.

**The second chapter** (phase 8, second part) holds, for good, the five parts the throwaway gate scene had:

| File | Holds |
|---|---|
| `sheets/S.json` | gains, in its setup, a gate that shows a cover and sets the flag `second-day`, written the way the Prologue's east road is (`emit_engine.py:660-668`) |
| `sheets/S2.json` | version 3. A new quest (talk, free, talk); a talk with no condition for Keeper Wren, met again; one trigger; one sound; a second chest; a thing on a free spot of the first chapter's map |
| `SAMPLE-SCRIPT-2.md`, `drafts/YARD-2.md` | the words |

The sample game's `game.json` then lists `{ "chapter": "S2", "file": "data/story/S2.json", "begins": "second-day" }`.
Half 1's seven steps must still pass with it listed: that is the proof, on a second game, that a later chapter does
not leak into an earlier one.

### The boundary check on the compiler

**Pattern copied:** none. Solarus and Tuxemon keep engine and game in separate folders and need no such check. Ours
share `game-v2/` (decision N3 of Half 1), and the check, built in Half 1, guards the line.

Half 1's rule and code (`tests/lift.mjs`: `gameWords`, `blankComments`, `findWords`, `applyAllow`, as in the working
tree) with a third comment form for Python: a `#` comment and a docstring (a string that stands alone as a statement)
are blanked; every other string is searched.

*   **Files read:** `tools/story/*.py`, `game-v2/core/schema.json`.
*   **Files not read:** `tools/story/tests/`, `tools/story/out/`.
*   **Words:** CinderKing's and the sample game's, as Half 1 collects them.
*   **Allow-list:** `tests/boundary-allow.txt`. No line is expected for the compiler.

### Guards

| Guard | Catches | Runs |
|---|---|---|
| The byte gate | any change to the Prologue's pack or items | after every step; in the suite as `lift.compiler.gate` |
| The gate with no old build (`CK96A_BUILD` set to a folder that is not there; `HOME` set to an empty folder) | a read outside the repository | from phase 2 |
| The compiler's unit tests | a broken check | after every step; in the suite as `lift.compiler.unit` |
| The staging comparison | a slip in the one move | once, in phase 3 |
| The id checks | a lost or repeated id | every compile, from phase 1 |
| The compile's stops for a later pack | a `start`, a gate on an earlier map, a thing on a taken spot, a repeated key | every compile, from phase 4 |
| The data checker's `begins` checks | a flag nobody sets; an unmarked entry in a later pack | the suite, from phase 4 |
| The kept saves (Half 1, `tests/saves/`) | an id a save holds that the pack lost | phases 1, 4 and 9 |
| The play-through (`story.play.P`) | a pack that compiles and does not play | phases 3, 4 and 9 |
| `lift.chapters`: the play-through and the kept saves with the stub Chapter 1 listed | a later chapter leaking into the Prologue; a hand-over that does not happen | from phase 4 |
| The boundary check | a game name in the compiler or the schema file | from phase 5 |
| `lift.schema` | the engine and the schema file out of step | from phase 6 |
| `lift.fit` | a page that does not fit the engine's box | from phase 7 |

## Risks and Mitigations

| Risk | How it is handled | Caught by |
|---|---|---|
| **The box.** The count is 9.0 sessions against 7 | The order is fixed. Chapter 1's needs are phases 1 to 4, 4.75 sessions. Every phase ends mergeable. Chapter 1's story, maps and art go ahead meanwhile. **Kill point: the end of session 10 of the rework.** The author then decides: merge what passed and wire Chapter 1, or go on. What falls off: phase 8's second part, then phase 7 (4a) | the phase table |
| A later chapter's entry is live in the Prologue | Every entry is marked, not only some. The data checker refuses an unmarked one. The Prologue play-through and the kept saves run with the stub listed | `begins.every`; `data.begins.unmarked`; `lift.chapters` |
| The card changes which entry wins in the Prologue | With one pack the join does nothing. The step test checks the one-pack case on both games; the play-through runs after the card lands | `one-pack`; `story.play.P` |
| The card reorders a list that is not first-true | It names five lists and `talks`; every other list is joined as today, and the step test checks four of them by name | `lists.kept`; `gate.to` |
| The card waits on Half 1's V2NS (same file) | Phase 4's compiler rows do not wait. Until the card lands, `chapters.takeover` is listed as an expected failure; the other three `lift.chapters` checks pass without it | the card queue |
| A later chapter needs a gate on an old map, or new words for an old thing | The compile stops with the reason. N4 and N5 name the card each would need | `begins.gate`; `begins.spot` |
| The player reaches a later chapter's map before its flag is set | Not proven by the compiler. For Chapter 1 the only way in sets the flag first. `lift.chapters` walks it on the stub | `lift.chapters` |
| Chapter 1's first compile changes `P.json` | Known now: the two east-road entries of N6. Not in Half 2 | the byte gate, at wiring |
| The shorter lists (five people, not 53) make a Prologue check fail | The name is added to the game's data. The pack cannot change | the gate, phase 2 |
| The one move of the setup hides a slip | A test compares the JSON with the Python dict before the dict is deleted | the staging comparison; the gate |
| A draft edit (`- id:`, `- hero:`, `- attach:`) changes a player word | Each edit is a line the player never reads. The gate would show a changed word | the gate |
| Half 1's files change under this design | Phases 0 to 3 need none of them. Phase 5 starts only when Half 1 is merged | the phase table |
| The compiled sample pack plays differently from the hand-written one | D5: the author sees the diff; the sample play-through must pass | `lift.sample.play` |
| The schema file grows into a second copy of `validate` | It holds names, needed fields and defaults only. Checks that need the game's data (is this a person, is this a spot) stay code | review of row 6.1 |
| The engine's handler table cannot be reached by a test | The fallback reads the keys from the file's text. If neither works, `lift.schema` checks the other four parts and says so | phase 6 |
| The engine's fitter fails approved lines | They are shown to the author; no approved line is changed by the compiler | phase 7's two lists |
| A line that does not fit is found late, because the compile no longer says so | `lift.fit` is one command, named in the tool's README beside the compile | row 7.5 |
| The old emitter is needed again | It is on `prologue-frozen`, with its tests | — |
| The sample's second chapter needs engine code | Then "data only" has failed for that mechanic. It is recorded in the mechanics list | phase 8, second part |
| A step type `free` lets a quest have a step nothing moves on | The compile warns when no entry in the chapter advances a `free` step's quest | a unit test |
| The Prologue's sheet grows (the setup is about 190 lines of Python) | It is one file already read by one tool. No mitigation | — |

## Alternatives Considered

### Alternative A: in place, key by key (Pieces 2 and 3 as approved)

Each `STAGING` key moves on its own step, and each draft reader moves onto one shared reader. Lowest risk per step.
Rejected (Q3): 11 to 13 sessions (guess), and "any chapter" comes last, so Chapter 1 waits longest.

### Alternative B: a new emitter beside the old one

A clean emitter from a new schema, with the Prologue's pack as its golden test. Rejected: 10 to 14 sessions (guess);
nothing can be merged until it matches 136,721 bytes; the old emitter holds the author's dated decisions as code, and
each would be found again only by diffing.

### Alternative C: the narrow cut

Stop after phase 4. About five sessions. Not rejected: it is what the kill point leaves. Not the plan, because the
compiler would still name the hero and G7 and G8 would fail.

### Alternative D: copy the old build into the repository

Put the old build's `world.json` and `journal.json` under `tools/story/` and keep reading them. One session less
(guess). Rejected: 25 quests and 53 people of the old game would sit in the repository as a hidden second source, a new
quest would still be refused, and the sample game would need a fake old build.

### Alternative E: a second page fitter, in Python

`fit.py` mirrors `game-v2/core/textfit.js` and is held to it by golden pages; the compile reports a line that does not
fit. Decided on 30 Nov (D6, Q5). Rejected on 1 Dec (5a): two models of one box to keep in step, half a session more,
and neither North Star does it.

### Alternative F: one story number, "at least chapter N"

The save holds a chapter number; the mark is "chapter at least N". It is how RPG Maker and the Pokemon decomp do it
(from memory). The save knows its chapter. Rejected (1a): three engine cards, one landed step test rewritten
(`sprints/cards/v2-chapter/tests/step-869.mjs`), and something must set the number, where the flag is already set by
the Prologue.

### Alternative G: Draft 2's mark, "exactly this chapter"

`chapter:<id>` on entries without a condition, with the cover setting the save's chapter. Rejected (1a): two cards; a
guess rule for which entries to mark; a side quest still open in the next chapter loses its talks (Draft 2's N3); and
showing a picture would change the story's state.

### Alternative H: switch the earlier chapter's entries off

Mark the Prologue's entries "not after Chapter 1 begins". Rejected (2a): `P.json` would change.

### Alternative I: a word list with drift tests

`vocab.json` as bare words, with the verbs' fields kept in Python and two tests to hold three copies together
(Draft 2, Q8). Rejected (3a): the copies remain.

### Alternative J: the engine reads `begins` and marks at load

The loader would add the flag to a later pack's entries, so that a hand-written pack needs no marks. Rejected: the
engine gains a rule the content can already say, the pack on disk would no longer be what the engine runs, and the
data checker gives the same safety.

## Non-Functional Requirements

*   **Speed.** A Prologue compile takes a few seconds today (run). Reading every sheet adds one file per chapter.
*   **Reach.** The compile opens files under `--root`, `--content` and the tools' own folder only.
*   **No new dependency.** Python's standard library, as today. Node only in tests; from phase 7 the fit check is one of them.
*   **Security.** The compiler reads local files and writes into `--out`. It runs no content.

## Future Improvements

*   **CinderKing's data in its own folder**, apart from the engine, after merge 2, as its own small design (answer
    7a). Both North Stars keep engine and game apart. It is renames and paths, no engine logic.
*   **A `when` on gates** (N4, option b), when a chapter must close a way on an old map.
*   **New words for an old thing** (N5, option b), when a chapter must change what an old sign says.
*   **The chapter on the save screen**, worked out from the flags by the rule in "Chapters hand over".
*   **The same "read and never set" check for every flag**, not only `begins`.
*   **Removing the unused condition form `chapter:<id>`** (`game-v2/core/cond.js:22-23`, `:116-117`), with step 869.
*   **A text-by-id file**, as a new pack version with its own design, if a second language is wanted (answer 6).
*   The shared drafts reader, one reader at a time, when a chapter touches one.
*   Ids for scenes and events, so that a `ref` goes by id (D3).
*   The nicer field names for a quest step (`kind`, `who`), as one checked step (Q4).
*   Piece 5, the play report.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

A row marked (Claude) is the compiler, a test, data or a document. A row marked (card) is engine code, written by
Qwen. There is one card, in phase 4. The "Why" column names a Problem (P1 to P9), a Goal (G5 to G12) or a review item
(R1 to R8: the eight items of "What its design must answer").

Every phase ends with the byte gate. A row that touches a file of Half 1 says so. Each phase names its pattern; the
evidence for it is in the Technical Plan.

### Phase 0. The gate

*Pattern:* none. The byte gate is the author's rule.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 0.1 | `tools/story/tests/test_gate.py` | (Claude) | Create the byte gate as a unit test: compile `P` into a temporary folder and compare both files | G5 |
| 0.2 | `tests/lift.mjs` (Half 1's file) | (Claude) | Add `lift.compiler.gate` and `lift.compiler.unit`, which run the Python tests | G5 |
| 0.3 | `tests/v2-status.json`, `tests/README.md` (Half 1 edits both) | (Claude) | Add the two ids; describe them | G5 |

### Phase 1. Fixed ids

*Pattern:* Solarus `project_db.dat` (the id is the name; one index); Tuxemon `slug` and renamed-id migrations.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 1.1 | `story/drafts/FOLLOW-UPS.md` | (Claude) | Add an `- id:` line with today's id to each section | P4, G10 |
| 1.2 | `story/drafts/KEEPSAKES.md` | (Claude) | Add the column `id` with today's slugs | P4, G10 |
| 1.3 | `story/drafts/TALKS.md` | (Claude) | Replace `- ask:` with `- attach:` in the one `## mark` section; describe both in the file's head | P4 |
| 1.4 | `tools/story/emit_engine.py` | (Claude) | Take the written ids in `follow_up` and `keepsake_rows`; resolve `attach` in `deeper`; remove the two slug lines; write the manifest | P4, G10 |
| 1.5 | `tools/story/ids.py` | (Claude) | Create `check` and `mint` | G10 |
| 1.6 | `tools/story/conds.py` | (Claude) | Accept `.` in an id | G10 |
| 1.7 | `game-v2/data/story/manifest.P.json` | (Claude) | Create the first manifest by a compile; commit it | G10 |
| 1.8 | `tools/story/tests/test_ids.py` | (Claude) | Create the id tests | G10 |
| 1.9 | `PROVENANCE.md` | (Claude) | Add a row for the three draft edits | — |

### Phase 2. No old build

*Pattern:* Solarus "the folder is the game"; Tuxemon's cross-reference checks.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 2.1 | `story/drafts/FROM-THE-OLD-GAME.md` | (Claude) | Create it with the fourteen strings, marked approved 30 Nov, each with where it came from | P1, R2 |
| 2.2 | `story/sheets/P.json` | (Claude) | Set `"sheet": 3`. Add `quests` with the four declarations. Replace the five `{"kept": true}` with the strings. Replace the two outside paths in `quotable` with the new draft | P1, P2, R2, R3 |
| 2.3 | `tools/story/sources.py` | (Claude) | Create the `Sources` class | P1, R2 |
| 2.4 | `tools/story/sheet.py` | (Claude) | Accept versions 2 and 3; check `quests` against the schema | R3 |
| 2.5 | `tools/story/compile.py` | (Claude) | Build `Sources` in place of `Build`. Add `--content`. Read every sheet. Refuse `--emit phaser`, `--build`, and a `quotable` path outside `--root`. Remove `write_outputs`, `needs_code`, the `use()` calls, the long-page check and the refusal of new quests. Read `fit.DEFAULTS` | P1, P2, R2, R7 |
| 2.6 | `tools/story/emit_engine.py` | (Claude) | Change `fit_check`, `context_for` and `report` to `Sources`. Move `DELETE` here. Remove the "kept" lists | P1, R2 |
| 2.7 | `tools/story/emit_phaser.py`, `tools/story/capabilities.json` | (Claude) | Delete both | Q2, R7 |
| 2.8 | `tools/story/tests/data/fixture-game/` | (Claude) | Create a small game folder and sources for the unit tests: three people, two quests, one map | R2 |
| 2.9 | `tools/story/tests/helpers.py` | (Claude) | Remove the builds and the old box harness; point at the fixture | R2 |
| 2.10 | `tools/story/tests/test_compile.py`, `test_emit_engine.py`, `test_quote.py` | (Claude) | Re-base on the fixture and on `Sources`; remove the old emitter's cases | R2 |
| 2.11 | `tools/story/tests/test_proof.py`, `tools/story/tests/data/P-proof.json`, `PROLOGUE-SCRIPT-proof.md` | (Claude) | Delete: they test the old emitter's output | Q2 |
| 2.12 | `tools/story/tests/test_sources.py` | (Claude) | Create the tests of `Sources` and of the quest schema | R2, R3 |
| 2.13 | `PROVENANCE.md` | (Claude) | Add a row for the new draft | Q6 |
| 2.14 | `docs/designs/script-compiler/DESIGN.md` | (Claude) | Add one line at the top: the old emitter was retired, and where it lives | Q2 |

`test_fit.py` and `golden_pages.json` test the old box model. They stay until phase 7, running on `fit.DEFAULTS`; the
cases that start the old game's JavaScript go in 2.9.

### Phase 3. New quests and any chapter

*Pattern:* Tuxemon quests as data rows with steps; Solarus placed things as data, not code.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 3.1 | `story/sheets/P.json` | (Claude) | Add `staging` and `notes`. Fold `finds`, `defeats`, `pays_gold`, `kind` and `chapter` into the quest declarations | P3, R3 |
| 3.2 | `tools/story/tests/test_staging_move.py` | (Claude) | Create the comparison of the new `staging` with the Python dict. Run it. Delete it in row 3.4 | G5 |
| 3.3 | `tools/story/sheet.py` | (Claude) | Check `staging` and `notes`; check a `ref` and a `quest-of` | R3 |
| 3.4 | `tools/story/emit_engine.py` | (Claude) | Read the setup from the sheet. Delete `STAGING`, `ASSUMED`, `Ref`'s use as Python data and the chapter check. Read finds, defeats and `pays_gold` from the declared steps. Write a `free` step as nothing. Read sounds and overlays from `Sources`. Replace every written `game-v2` path with `--content`. Read maps from `<content>/data/maps/`, and from `<root>/tools/maps/places/` when it exists | P3, P6, R1, R8 |
| 3.5 | `tools/story/compile.py` | (Claude) | Take moods from `Sources`. Pass `--root` and `--content` to the emitter and the story tree | P6, R5 |
| 3.6 | `story/drafts/DOORS.md` | (Claude) | Create it with the line "Nobody home."; the setup's `doors` names it as a quote | R8 |
| 3.7 | `tools/story/tests/data/stub-c1/` | (Claude) | Create a stub Chapter 1 sheet and script: one person of the cast, one new quest (talk, free, talk), one trigger. It is kept as a test fixture; phase 4 adds to it | G6, P2 |
| 3.8 | `tools/story/tests/test_any_chapter.py` | (Claude) | Create the tests of the stub chapter | G6 |
| 3.9 | `tools/story/README.md` | (Claude) | Create it: the two flags, the sheet's three parts, the quest declaration, how to add a chapter | G6 |

### Phase 4. Chapters hand over

*Pattern:* Solarus `b905`, listed; Tuxemon one entry per story state; RPG Maker "the last page that matches wins".

The compiler rows need nothing from Half 1. The card is queued after Half 1's V2NS has landed.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 4.1 | `tools/story/sources.py` | (Claude) | Read `packs` from `<content>/data/game.json`: each chapter, its file, its `begins`. Load the packs listed before a chapter | P9, G11 |
| 4.2 | `tools/story/emit_engine.py` | (Claude) | Stop on a chapter that is not listed, with the line to add. For a later pack: stop when it has no `begins`, or the flag is not in `story/flags.json`. Add the mark to `talks`, `places`, `journal`, `locks`, `lights`, `encounters`, `triggers`, `patches`, and to each thing's `show` and `says`; add the flag to the pack's `flags` | P9, G11 |
| 4.3 | `tools/story/emit_engine.py` | (Claude) | The stops for a later pack: a `start`; a gate on a map an earlier pack uses; a thing on a spot an earlier pack's thing is on; a key of `things`, `triggers`, `scenes`, `quests`, `texts` or `doors` that an earlier pack has | P9, G11 |
| 4.4 | `tools/story/tests/data/stub-c1/` (row 3.7), and the fixture's `game.json` | (Claude) | Give the stub a talk with no condition and a place for Pella, a thing on a free spot of `brindlemere`, a light and a journal line. List it with `begins: left-for-thornwood` | G11 |
| 4.5 | `tools/story/tests/test_begins.py` | (Claude) | Create the tests of the mark and the stops | G11 |
| 4.6 | `sprints/cards/v2-later-first/` | (Claude) | Write the card: the plan, the step file, the reference `later-first.diff`, `tests/step-927.mjs`, copies of kept saves 7 and 8, `after-landing.patch`. Run the reference against every landed step test and review test | P9, G11 |
| 4.7 | `game-v2/core/content.js` | (card) | `_mergePacks`: later packs first in `talks` and the five first-true lists | P9, G11 |
| 4.8 | `sprints/cards/v2-packs/tests/step-868.mjs` | (Claude) | Apply `after-landing.patch`: line 31 expects the later pack's talks first | G5 |
| 4.9 | `game-v2/test/data-check.mjs` (Half 1 edits it) | (Claude) | The four `begins` checks of "The data checker's part" | G11 |
| 4.10 | `tests/lift.mjs` (Half 1's file) | (Claude) | Add `lift.chapters`: in a scratch copy of the game folder, the stub compiled and listed; the kept saves, the Prologue play-through, and the hand-over on kept saves 7 and 8 | G11 |
| 4.11 | `tests/expected-failures.json` | (Claude) | List `chapters.takeover` until the card has landed; remove it then | G11 |
| 4.12 | `docs/designs/engine-rework/mechanics.md` | (Claude) | Change the row "A chapter begins": a listed flag begins it | G11 |
| 4.13 | `tools/story/README.md` (row 3.9) | (Claude) | Add: how a chapter is listed, what `begins` does, the stops and what to do at each | G11 |

`game-v2/data/game.json` is not changed in Half 2. Chapter 1's pack is listed when Chapter 1 is wired.

### Phase 5. Names out

*Pattern:* Tuxemon `mod.yaml` names the player; Tuxemon behaviours, macros expanded at build time.

Starts when Half 1 is merged: it uses Half 1's boundary rule.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 5.1 | `tools/story/emit_engine.py` | (Claude) | Replace the hero's id with `Sources.hero`. Read `- hero:`. Dispatch events on `type`. Read the `drafts` list. Turn the cellar reader into `searches` and the candles into `item-spots`. Read `hero_voice` and `long_ok`. Reword the Prologue's words in messages and docstrings | P5, G7, R1, R6 |
| 5.2 | `story/sheets/P.json` | (Claude) | Change `staging` to the four new shapes | P5, R1 |
| 5.3 | `story/drafts/TALKS.md` and the other drafts with `- rowan:` | (Claude) | Rename the seven fields to `- hero:` | P5 |
| 5.4 | `tools/story/conds.py`, `tools/story/storytree.py`, `tools/story/compile.py` | (Claude) | Take the hero's id, name and portrait from the game folder; reword the help text | P5, G7 |
| 5.5 | `tests/lift.mjs` (Half 1's file) | (Claude) | Add the Python comment form and `lift.boundary.compiler` | G7 |
| 5.6 | `tools/story/tests/golden/searches/`, `golden/item-spots/` | (Claude) | Create a small draft and its expected things for each | R6, R8 |
| 5.7 | `tools/story/tests/test_kinds_of_draft.py` | (Claude) | Create the golden tests | R6 |
| 5.8 | `PROVENANCE.md` | (Claude) | Add a row for the seven draft edits | — |

### Phase 6. The schema file

*Pattern:* Solarus `EntityData.cpp`: one table of kinds, fields, required, default. The Pokemon decomp's one command
table (from memory).

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 6.1 | `game-v2/core/schema.json` | (Claude) | Create it with the eight parts, from the code as it is. Add `counter` to `objects` | P6, G12, R5 |
| 6.2 | `tools/story/emit_engine.py` | (Claude) | `load_schema` reads the one path and replaces `load_vocab`. Delete `VOCAB_DEFAULT`, `CMD_FIELDS`, `PACK_KEYS`, `AUDIO`, `OVERLAYS`. `validate` takes each entry's fields from `entries` | P6, G12, R5 |
| 6.3 | `game-v2/test/data-check.mjs` (Half 1 edits it) | (Claude) | Read the schema file; delete its own lists (`:33-42`). Check each pack entry's fields against `entries` | P6, G12 |
| 6.4 | `tools/story/tests/test_schema.py` | (Claude) | Create the Python tests | R5 |
| 6.5 | `tests/lift.mjs` (Half 1's file) | (Claude) | Add `lift.schema`. Add the schema file to the files the boundary check reads | G7, G12, R5 |
| 6.6 | `tools/story/README.md` | (Claude) | Add: where a verb's fields are written, and what a new verb needs (one card, one line in the schema file) | G12 |

### Phase 8, first part. Kinds for containers, and the sample game

*Pattern:* Solarus "breed" and "model"; Tuxemon rows by `slug` with field-by-field override; Solarus's testing quest.

Needs Half 1's sample game. Built before phase 7 (D14).

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 8.1 | `story/kinds.json` | (Claude) | Create it with `empty` and `locked` | P8, G8 |
| 8.2 | `tools/story/kinds.py` | (Claude) | Create the loader, the merge and `$hero` | P8, G8, R6 |
| 8.3 | `tools/story/emit_engine.py` | (Claude) | Read `kind:` in `containers`; write a loot entry; read `emptied:`; write a talk step's `takes` | P8, G8, R6 |
| 8.4 | `tools/story/tests/golden/containers/` | (Claude) | Create a draft, a `kinds.json` and the expected things | R6, R8 |
| 8.5 | `tools/story/tests/sample-game/story/` | (Claude) | Create the sample's sources for chapter `S` | G6, R8 |
| 8.6 | `game-v2/test/sample-game/data/story/S.json` (Half 1's file) | (Claude) | Replace it with the compiled pack, after the author has seen the diff. Add `manifest.S.json` beside it | G6, D5 |
| 8.7 | `tests/lift.mjs` (Half 1's file) | (Claude) | Add `lift.sample.compile`: the sample compiles to the committed pack | G6 |

### Phase 7. The page fit

*Pattern:* Tuxemon: the engine paginates; content tests load every map.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 7.1 | `tools/story/compile.py`, `tools/story/emit_engine.py` | (Claude) | List each page and each reply where it is measured today; write `<out>/pages.<chapter>.json`. Remove the measuring, `fit_check`, the split hint and the read of the box's numbers | P7, R4 |
| 7.2 | `docs/designs/compiler-any-game/fit-verdicts.md` | (Claude) | Before row 7.3: write the old model's verdicts for the Prologue. After row 7.4: the engine's | R4 |
| 7.3 | `tools/story/fit.py`, `tools/story/tests/test_fit.py`, `golden_pages.json` | (Claude) | Delete | P7 |
| 7.4 | `tests/lift.mjs` (Half 1's file) | (Claude) | Add `lift.fit`, for CinderKing and for the sample game | P7, R4 |
| 7.5 | `tools/story/README.md` | (Claude) | Add: the compile no longer says whether a line fits; the command that does | P7 |

### Phase 8, second part. The kind `sign`, and the sample's second chapter

*Pattern:* the same as the first part. Solarus's testing quest keeps its test maps; so the gate scene is kept, not
thrown away.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 8.8 | `story/kinds.json`, `story/sheets/P.json` | (Claude) | Add the kind `sign`. Add `"kind": "sign"` to the setup entry of `SIGNS.md` | P8 |
| 8.9 | `tools/story/emit_engine.py`, `tools/story/tests/golden/signs/` | (Claude) | Ask the kind for `screens`; delete `SIGN_WORDS`. Create the golden case | P8, R6 |
| 8.10 | `tools/story/tests/sample-game/story/` | (Claude) | Add the second chapter's sheet, script and draft. Give chapter `S` the gate that sets `second-day` | G6 |
| 8.11 | `game-v2/test/sample-game/data/` (Half 1's folder) | (Claude) | List `S2` with `begins: second-day`. Add the compiled `S2.json` and `manifest.S2.json`, the new `S.json`, one sound, one cover | G6, G11 |
| 8.12 | `tests/lift.mjs` (Half 1's file) | (Claude) | Add `lift.sample.play2`. `lift.sample.compile` covers both chapters | G6, G11 |

If this part is cut, `sign` and `screens` stay as `SIGN_WORDS`, with one allow-list line if the boundary check asks
for it. What then proves "any chapter" and "chapters hand over" is the stub chapter alone.

### Phase 9. The handheld, merge 2

*Pattern:* none. It is the rule of both halves: a test on the handheld (Anbernic RG40XXV), then the merge.

| # | Step | Who |
|---|---|---|
| 9.1 | Compile both games. Run the whole suite, every step test and every review test. The goals pass, for the phases that were built | (Claude) |
| 9.2 | Build both games with `tools/build.mjs` and put them on the handheld, as Half 1's steps 1.3.2 to 1.3.5 | (Claude), the author |
| 9.3 | Say go. Merge into `main`. Update `docs/BACKLOG.md`. Write `docs/design-records/compiler-any-game.md` | the author, (Claude) |

### Named test cases

Each line is one check with a result that can be read off.

| Phase | Cases |
|---|---|
| 0 | `gate.bytes`: both files equal the committed ones. `gate.fails`: with one word changed in a scratch copy of a draft, the gate fails and names the file |
| 1 | `ids.kept`: all 42 reply ids and the four `ks-` ids are those of the committed pack. `ids.reword`: a reply reworded in a scratch copy, heading and sheet together, keeps its id. `ids.missing`: a section with no `- id:` stops the compile and names the section. `ids.twice`: the same id in two sections stops it. `ids.lost`: an id of the manifest that is gone stops it; with `- was:` it passes. `ids.mint`: `mint` prints a line for a new section and changes no file. `ids.dot`: `stage:a.b:1` parses. `ids.saves`: the eight kept saves load with nothing dropped (Half 1's check) |
| 2 | `sources.no-build`: the gate passes with `CK96A_BUILD` and `HOME` pointing at empty folders. `sources.outside`: a `quotable` path of `~/x.json` stops the compile. `sources.calls`: on the fixture, each call of the table returns the listed shape. `quest.schema`: one failing sheet for each field of the declaration (a missing `name`, a `kind` of `"big"`, a step with no `type`, a `fetch` with no `find`, a `defeat` with no `monster`). `quest.twice`: a quest declared in two sheets stops the compile. `quest.undeclared`: a quest named in a scene and declared nowhere stops it. `flags.old`: `--emit phaser` and `--build x` each stop with the branch's name |
| 3 | `staging.same`: the sheet's `staging`, read back, equals the Python dict (run once, before the dict goes). `chapter.none`: a sheet with no `staging` compiles to a pack with empty lists. `chapter.stub`: the stub Chapter 1 compiles; its pack has the new quest, the talk at `stage:<quest>:0` and the trigger. `chapter.free`: the `free` step writes nothing; with no entry that advances the quest, a warning names it. `chapter.cross`: the stub gives words to step 1 of `the-restless-crypt`, which the Prologue's sheet declares, and compiles. `chapter.sound`: a sound added to a scratch `audio.json` is accepted; one not there is refused. `chapter.content`: with `--content` on a scratch copy, no file under `game-v2/` is opened. `play.P`: the Prologue play-through passes |
| 4 | **The compile.** `begins.first`: compiled as the first pack, the Prologue has no mark and the gate passes. `begins.every`: in the stub, every talk, place, journal line, lock, light, encounter, trigger and patch has the flag in its `when`, whether it had a condition or not; none has it twice. `begins.thing`: the stub's thing has the flag in `show` and in each `says` entry. `begins.flags`: the stub's `flags` hold the flag. `begins.unlisted`: a chapter not in `packs` stops the compile and prints the line to add. `begins.missing`: a later pack with no `begins` stops it. `begins.start`: a `start` in the stub stops it and names a trigger. `begins.gate`: a stub gate on `brindlemere` stops it and names the solid thing; one on a map of the stub's own compiles, unmarked. `begins.spot`: a stub thing on a Prologue thing's spot stops it and names both. `begins.key`: a stub `doors` entry `*` stops it. **The card:** the twelve checks of step 927, by the names in "The card"; step 868 after its patch. **The data checker.** `data.begins.first`: a `begins` on the first pack fails. `data.begins.none`: a later pack with none fails. `data.begins.unset`: a flag no earlier pack sets fails and names the flag. `data.begins.unmarked`: a later pack's talk with the flag taken out by hand fails and names the entry. `data.begins.gate`: a later pack's gate on an earlier map fails. **The suite.** `chapters.saves`: with the stub listed, the eight kept saves load with nothing dropped. `chapters.play`: with the stub listed, the Prologue play-through passes and no stub line is drawn. `chapters.quiet`: on kept save 7, A on Pella gives the Prologue's line, the stub's thing is not drawn and has no arrow, and the stub's light and journal line do not show. `chapters.takeover`: on kept save 8, A on Pella gives the stub's line, and the stub's thing, light and journal line show |
| 5 | `names.hero`: the fixture game, whose hero is not `rowan`, compiles, and every hero line in its pack has the fixture hero's id. `names.field`: `- hero:` is read; `- rowan:` stops the compile and names the line. `events.type`: one golden case for each `type`; an event with no entry is an error that names it. `searches.golden`: a draft with a foe in sight, a hidden foe, a loot section, an empty one and `enter` gives the expected things, flags and trigger. `searches.prefix`: with `id_prefix` `x-`, every id and flag starts from `x-`. `spots.golden`: a three-state draft gives the three `says` entries, the `use` lines two to a `say`. `spots.states`: a missing state stops the compile and names the heading. `boundary.compiler`: passes with both games' words; a planted `"rowan"` string in a scratch copy of `emit_engine.py` is reported; `rowan` in a `#` comment or a docstring is not |
| 6 | `schema.path`: with the file moved away in a scratch tree, the compile stops and names the one path. `schema.fields`: a command with a field the file does not list is an error that names the command and the field; one with a needed field missing is too. `schema.entry`: a thing with an unknown field is an error, in the compile and in the data checker. `schema.none-left`: a search of `tools/story/*.py` and `data-check.mjs` finds none of the deleted lists. `schema.engine` (in `lift.schema`): the engine's verbs, trigger kinds, condition forms, data files and map objects equal the file's; with one verb taken out of a scratch copy, the test fails and names it |
| 8, first part | `kinds.same`: with `kinds.json`, the gate passes. `kinds.unknown`: `kind: vault` stops the compile and names the file and the section. `kinds.merge`: an entry's own `mood` wins over the kind's. `kinds.hero`: `$hero` becomes the game's hero id. `kinds.loot`: the golden chest gives one `says` entry with the look, `open: loot` and the `emptied` effect. `kinds.loot-title`: a loot entry with no `title:` stops the compile. `step.takes`: a talk step with `takes` writes `take` before `give`. `sample.compile`: the sample compiles to the committed `S.json`. `sample.play`: Half 1's seven steps pass on it |
| 7 | `fit.pages`: the Prologue's `pages.P.json` lists every page the old check measured (the same paths, run once before `fit.py` goes). `fit.engine`: `lift.fit` passes for both games. `fit.tall`: a page made too tall in a scratch copy of a draft fails and names its path and its words. `fit.measure`: with `cols_wide` halved in a scratch `layouts.json`, a page that fitted fails. `fit.reply`: a reply of `reply_cols + 1` letters fails. `fit.lists`: the two verdict lists are written. `fit.no-python`: a search of `tools/story/` finds no box number and no `fit.py` |
| 8, second part | `kinds.screens`: a `sign` thing of two screens is an error; a thing whose id holds "post" and has no kind is allowed two. `sample.compile`: both chapters compile to the committed packs; every entry of `S2.json` carries `second-day`. `sample.play`: Half 1's seven steps still pass with `S2` listed, and no line of `S2` is drawn. `sample.play2`: after the gate's cover the flag is set; A on Keeper Wren gives the second chapter's line; the new quest is on; the trigger fires and the sound plays; the second chest opens; the thing on the first map is there |
| 9 | The handheld: 60 frames a second, one row per press, the Prologue from kept save 6, the sample game to its end |

### Verification Plan

*   **The gate:** `python3 -m unittest tools/story/tests/test_gate.py`, from `tools/story/tests/`.
*   **The unit tests:** `python3 -m unittest` in `tools/story/tests/` (115 pass, 3 skipped today, run).
*   **The Prologue:** `python3 tools/story/compile.py P --out <scratch>`, then `cmp` with `game-v2/data/story/`.
*   **The sample:** `python3 tools/story/compile.py S --root tools/story/tests/sample-game --content
    game-v2/test/sample-game --out <scratch>`; the same for `S2`.
*   **The data checker:** `node game-v2/test/data-check.mjs --content <game folder>`, for each game.
*   **The suite:** `node tests/run.mjs --v2 --game game-v2 --only story,lift`; then the whole suite.
*   **The card:** `node sprints/cards/v2-later-first/tests/step-927.mjs`; it fails on the code as it is and passes
    with the reference. Then every older step test and the review tests, as the card pipeline runs them.
*   **Each half ends the same way:** the handheld test, then the merge.
*   **Done:** G5 to G12 pass, the handheld test passes, and the author says go.

--------------------------------------------------------------------------------

## What this draft could not verify

*   **Whether the Prologue passes its checks with the shorter lists** of phase 2 (five people, the game's own covers and
    rule lists). Not run.
*   **A quest step's `takes` is not written by the emitter** (run: the only `take` it writes for a person comes from
    `story/drafts/TALKS.md`, `emit_engine.py:1169-1170`). The sample's last step takes the parcel. Row 8.3 therefore
    also writes a talk step's `takes` as `{"take": [...]}` ahead of its `give`, under a golden test. The Prologue has no
    such step, so its pack does not change (guess: not run).
*   **The card's reference against every landed step test and review test.** Only step 868 was run, on a scratch
    copy. Row 4.6 runs the rest.
*   **That no page of the engine reads the order of `places`, `journal`, `locks`, `lights` or `encounters`** other
    than through `core/story.js`. Searched for the function names and for `pack.<list>`; not read line by line.
*   **Whether a free spot exists on `brindlemere`** for the stub's thing. If not, the scratch copy of the map gets one.
*   **How a test calls `buildHandlers`** (phase 6), and whether every field set of `validate` fits the `entries` part
    without losing a check.
*   **Whether the page list of phase 7 holds every page the engine can draw.** It holds every page the compile
    measures today; a page the compile never measured is not in it either way.
*   **How the sample's first chapter sets its flag.** The Prologue's way (a gate with a cover) is assumed to work on
    the sample's two maps.
*   **`tools/story/storytree.html` and `tools/story/quote.py`:** one person's name each (run: a count); not opened at
    those lines.
*   **How a compiled pack is installed** from `tools/story/out/` into `game-v2/data/story/`. The gate compares with the
    installed files and does not install.
*   **RPG Maker's page rule and the Pokemon decomp's tables** are from memory, as in the brief.
*   **The session counts.** All are guesses.
*   **This draft has had no review.** The brief it follows had none either. The EGM review is owed before approval.

--------------------------------------------------------------------------------

*Drafted with EGM*
