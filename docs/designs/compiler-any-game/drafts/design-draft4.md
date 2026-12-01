# The compiler for any game

*   **Author:** Claude, for the author (Carlos)
*   **Status:** Draft 4. Reviewed once (five stages, 1 Dec). Not approved. It takes the author's answer of 1 Dec to
    the review's seven decisions ("All recommended"), cuts the plan to the smaller scope, and fixes the review's
    Blockers and Majors. A second look by stages 7 and 9 is owed before approval.
*   **Date:** 2026-12-01
*   **Brief:** [brainstorm.md](./brainstorm.md)
*   **Review:** [consolidated_review_report.md](./review/consolidated_review_report.md), with the five stage reports
    beside it. The table "Review findings" near the end says what became of each finding.
*   **North Star:** [revisit.md](../engine-rework/north-star/revisit.md), with the studies
    [solarus.md](../engine-rework/north-star/solarus.md) and [tuxemon.md](../engine-rework/north-star/tuxemon.md)
*   **Builds on:** [engine-rework/design.md](../engine-rework/design.md) (Half 1 approved 30 Nov; this is its Half 2),
    [systems-before-ch1/design.md](../systems-before-ch1/design.md) (approved 29 Nov; Pieces 2 and 3)
*   **Answers:** [readiness_rereview_report.md](../engine-rework/review/readiness_rereview_report.md), "Half 2:
    blockers and majors", items 1 to 8; [critic_rereview_report.md](../engine-rework/review/critic_rereview_report.md),
    design findings 1 to 4. The section "Where the earlier review items are answered" maps each one.
*   **Draft 3:** kept at `/tmp/claude-1000/-home-moralec-Work-CinderKing/d5a0fa31-367e-43fe-8f01-8cd3c1f40068/scratchpad/design-draft3.md`
    (a scratch folder; the review's line numbers are Draft 3's).

All paths are from the repository root. Things I ran are marked "(run)"; they wrote only to the session's scratch
folder. Guesses are marked "(guess)". "(from memory)" marks a pattern that was not read from source. Line numbers in
`tools/story/` are those of commit 9135a4e; the folder has not changed since (run). Line numbers in `game-v2/` and
`tests/` are those of the working tree on 1 Dec. `S/`, `Z/` and `T/` are the clones of the Solarus engine, its game
zsdx, and Tuxemon, as in the two studies. No code or data was changed to write this.

**The standing rule** (the author, 1 Dec): copy a proven pattern, do not invent. Each mechanism below names the pattern
it copies, or says "no pattern" and why. The table "Patterns at a glance" lists them all, with the places where this
design departs from the two studies.

**Half 1 today** (run). Its Phase 1.0 is committed (5face96): the mechanics list, the sample game, the data checker
for any game folder, `tests/lift.mjs` with the boundary check, eight kept saves. Of its four cards, V2NA has landed and
is committed (3473e69); V2NW has landed in the working tree and is not committed (`sprints/v2-landed.txt`); V2NR and
V2NS are queued and have not landed (`sprints/queue.json:1582`, `:1600`). `tools/build.mjs` (Half 1's Phase 1.2) does
not exist yet.

--------------------------------------------------------------------------------

## Overview

The story compiler (`tools/story/`) turns approved drafts into a chapter's pack. Today it compiles one chapter of one
game, and it needs two old builds that live outside the repository. This design makes it take any chapter of any game,
from files in the repository only, while the Prologue's pack stays the same bytes.

The compiler keeps its one emitter and is changed in place, along three seams. A seam is a cut after which one side no
longer knows the other:

1.  **The sources seam.** One object, fed from the repository, answers the questions the old build answers today.
2.  **The staging seam.** The Prologue's `STAGING` leaves Python and becomes a part of the Prologue's sheet, in one
    checked move.
3.  **The names seam.** The hero and the Prologue's own place names leave the code.

What Chapter 1 needs (fixed ids, new quests, any chapter, chapters that hand over) is built first.

**It is done in steps** (the author, 1 Dec: "We can make the smaller scope first - test and then do another refactor.
So we don't change all at once."). This design is the first step: the smaller scope, tested on the handheld and merged.
The pieces it puts off are named in "After merge 2: the next step" and in "Future Improvements".

The author, 30 Nov: Chapter 1's story, maps and art may go ahead now. Only its wiring waits, for phases 1 to 4b.

### Phases at a glance

In build order. The numbers are new: Draft 3's phase 8 (first part) is phase 7 here, and its phase 9 is phase 8.

| Phase | What | Pattern copied | Who | Cards | Sessions (guess) |
|---|---|---|---|---|---|
| 0 | The byte gate as a test | No pattern: the author's rule | Claude | 0 | 0.25 |
| 1 | Fixed ids | Tuxemon rows keyed by a written `slug`; Solarus ids are written names, never made from words | Claude | 0 | 0.5 |
| 2 | No old build: the sources seam; one quest table; the old emitter retired | Solarus "the folder is the game"; Tuxemon's cross-reference checks; Tuxemon's one mission table | Claude | 0 | 1.0 |
| 3 | Any chapter: the staging seam; the stub Chapter 1 | The Tuxemon study: logic in the story source, joined to the map by name; Solarus: placed things are data, not code | Claude | 0 | 1.25 |
| 4a | Chapters hand over, the compiler's side: the `begins` flag and the mark | Solarus `b905`, but listed; a build-time macro after Tuxemon's `expand_behavior` | Claude | 0 | 0.5 |
| 4b | Chapters hand over, the engine's side: later packs tried first | RPG Maker: of the pages whose conditions hold, the highest-numbered one is used | Claude; Qwen writes the card's code | 1 | 0.25 |
| | *Chapter 1's needs end here* | | | | *3.75* |
| 5 | Names out; the boundary check on the compiler | Tuxemon `mod.yaml` names the starting player | Claude | 0 | 0.75 |
| 6 | The schema file, five parts | Solarus `EntityData.cpp`: one table of names and fields. A partial copy (see there) | Claude | 0 | 0.5 |
| 7 | Thing kinds for containers; the sample game compiled from its sources | Tuxemon's NPC `template`; Solarus's testing quest | Claude | 0 | 0.5 |
| 8 | The handheld test, merge 2 | No pattern: the rule of both halves | Claude, the author | 0 | 0.75 |
| | **Total** | | | **1** | **6.25** |
| Stretch | The page fit checked by the engine's own fitter | Tuxemon: the engine alone paginates | Claude | 0 | +0.5 |

**The time box, said once.** The rework has 10 sessions; Half 1 planned 3 and may run to the end of session 4
(`docs/design-records/engine-rework.md:29-30`). So Half 2 has 7 sessions if Half 1 takes 3, and 6 if it takes 4. This
plan counts 6.25 and is planned to "about 6" (review decision RD2). **The kill point is the end of session 10 of the
rework.** If it is reached, the author decides: merge what passed, or go on. What falls off, in this order: the stretch
(it starts only if time is left), then phase 7, then phase 6. Phases 0 to 4b come first and are never dropped. Phase 8
is never dropped: it runs on whatever has passed.

The compiler is a tool. Under the hybrid rule it is Claude's work. The one card of phase 4b is engine code, written by
Qwen.

## Words used here

Defined in [engine-rework/design.md, "Words used here"](../engine-rework/design.md) and used here with the same
meaning: Qwen, hybrid rule, card, card pipeline, landed, cards-same-file rule, review test, the hook, the handheld,
kept save, frozen version, Piece N. Defined in
[systems-before-ch1/design.md, "Words used here"](../systems-before-ch1/design.md): pack, sheet, draft, entry, spot,
reply.

*   **The old build:** a copy of the old game outside the repository, at
    `~/Work/localAI/bench/coding-semi/runs/CK96A/qwen3635ba3b/work`. The environment variable `CK96A_BUILD` can point
    the compiler at another copy (`tools/story/compile.py:715`). **The second old build:** another, `.../CK148C/...`,
    which the Prologue's sheet quotes from (`story/sheets/P.json:16-17`).
*   **The old emitter:** `tools/story/emit_phaser.py`, which wrote line edits into an old build. **The emitter:**
    `tools/story/emit_engine.py`, which writes the pack.
*   **`STAGING`:** the Python dict in the emitter that holds the Prologue's setup (`emit_engine.py:68-259`).
    **The setup:** the same data once it is in the sheet, under the key `staging`. Where the Python dict is meant, this
    document writes `STAGING`.
*   **Game sources:** a folder holding `story/` (sheets, scripts, drafts, `quests.json`, `titles.json`, `flags.json`,
    `kinds.json`). CinderKing's is the repository root. The compiler's option for it is `--root`.
*   **Game folder:** a folder holding `data/` and `assets/`. CinderKing's is `game-v2/`. The option is `--content`.
*   **Option:** a word on the command line (`--root`). **Flag:** always a story flag (`left-for-thornwood`).
*   **The byte gate:** compile the Prologue into a scratch folder; `P.json` and `items.P.json` must equal the committed
    `game-v2/data/story/P.json` and `items.P.json`, byte for byte. `items.<chapter>.json` is the chapter's new items,
    written beside the pack (`compile.py:784`). "The byte gate" is always this test. **A gate** alone is a story gate on
    a map exit.
*   **The time box:** the sessions the rework may take. **The talk box:** the box on screen that shows a line.
*   **Reader:** one of the emitter's functions that reads one kind of draft file (signs, containers, keepsakes, the
    cellar). Draft 3 called these "draft kinds"; that term is gone.
*   **Thing kind:** a named set of values for a thing (`empty`, `locked`, `chest`), in `story/kinds.json`.
    **The key `kind`** is in three places, each today's data, and no JSON object holds two of them: a quest's type
    (`main`, `side`), an item's type (`note`, `potion`), and a thing kind (the draft line `kind:`). Prose here says
    "quest type", "item type" and "thing kind".
*   **First pack, later pack:** by the order of `packs` in `data/game.json`. The Prologue's is CinderKing's first pack.
*   **The `begins` flag:** the one flag a later pack names in `game.json`. It is true from the moment that chapter
    starts, for ever. Chapter 1's is `left-for-thornwood`.
*   **The mark:** that flag, added by the compiler to a later pack's entries. Which entries, and where in each, is
    defined once, by the table in "The mark". A `## mark` section of `story/drafts/TALKS.md` is another thing and is
    always written with its `##`.
*   **First-true list:** a list from which the engine takes the first entry whose condition holds. There are six: a
    person's `talks`, `places`, `journal`, `locks`, `lights`, `encounters`.
*   **Stage:** a quest's step number in the save, from 0. `stage:<quest>:0` is "on, the first step not done".
*   **`chapter-N`:** a condition that is true once a main quest whose `chapter` is N has moved (`game-v2/core/cond.js:119-130`).
    **`chapter:<id>`:** a condition on the save's `chapter` value (`cond.js:115-117`); nothing uses it.
*   **Quoting:** how a sheet proves that a line of player text was approved. A plain string must be found, word for
    word, in the chapter's script or in one of the files the sheet lists under `quotable` (`compile.py:690-702`).
    `{"new": "<text>"}` is text with no source yet; the report lists it for the author. `{"kept": true}` meant "take
    the old build's string"; it goes in phase 2.
*   **The schema file:** `game-v2/core/schema.json`, five parts: `commands`, `conditions`, `triggers`, `objects`,
    `pages`.
*   **The stub chapter:** a small Chapter 1 for CinderKing, chapter id `C1`, under `tools/story/tests/data/stub-c1/`,
    used only by tests.
*   **Round:** the name a card runs under in the card queue (`sprints/queue.json`), such as V2NS. **V2NS:** Half 1's
    fourth card, folder `sprints/cards/v2-save-key/`, steps 923 to 926; its step 924 changes `game-v2/core/content.js`.
    **Step test:** a card's own test, `sprints/cards/<folder>/tests/step-<n>.mjs`.
*   **`lift.*`:** the ids of the tests in `tests/lift.mjs`, the suite part Half 1 added. Every id must be listed in
    `tests/v2-status.json`, or the suite refuses to run (`tests/run.mjs:85-87`), and must start with `lift.`
    (`run.mjs:71`).
*   **Merge 2:** the merge of Half 2 into `main`, after its handheld test. Merge 1 is Half 1's.
*   **`srd`:** `data/srd/`, a game's rule files (rules, items, monsters).

## The Problem

**P1. The compiler reads two folders outside the repository.** For the Prologue it takes from them (run): the shape of
three quests; fourteen strings the player reads (five "kept" lines, five of Pella's lines, three quest names, "the Ham
Thief"); and lists it checks against (53 people, 23 quest items, 25 quest lengths, covers, rule items, monsters, five
portraits, six numbers of the talk box). Chapter 1 has no such build. A machine without those folders cannot compile.

**P2. A new quest is refused.** `compile.py:189`: "a whole new quest is not written by this emitter yet".

**P3. Only the Prologue compiles.** `STAGING` has one key, `"P"`; any other chapter stops at `emit_engine.py:361-363`.

**P4. Two kinds of id are made from words.** A follow-up reply's id is made from the reply's words
(`emit_engine.py:980-981`). A keepsake's id is made from its name (`:1417`). A save holds both. A typo fix changes them.

**P5. The compiler carries CinderKing's names.** The hero's id in about 17 code lines; handlers that name the storm, the
night, the cellar and the chapel; report prose about the Prologue; "Rowan" in `conds.py` and `storytree.py`.

**P6. What the engine understands is written out several times.** The verbs and their fields, the condition forms, the
trigger kinds and the pages are in Python (`emit_engine.py:36-43`, `:2128-2137`); the map object kinds are in Python
(`:42`), in the data checker (`game-v2/test/data-check.mjs:42`) and in the map reader (`game-v2/core/tiled.js:74-112`).
Sounds, overlays and moods, which the game's data already has, are written again in Python (`:46-47`, `compile.py:61`).

**P7. The fit check models the wrong talk box.** It models the old game's, 22 and 29 letters wide. The engine's is 28
and 37 (`game-v2/data/layouts.json`, `talk.measure`). A page that is too tall for the old box is a compile error
(`compile.py:441-448`), so Chapter 1 lines written for the engine's box would be refused.

**P8. A new kind of thing needs code.** The line `kind:` in `story/drafts/CONTAINERS.md` is read by nothing.

**P9. A later chapter cannot take over from an earlier one.** The engine joins the packs with the later chapter's
entries after the earlier one's (`game-v2/core/content.js`, `_mergePacks`), and takes the first entry whose condition
holds (`game-v2/core/story.js:10-17`, `:110-133`). Three people of the Prologue end with a talk that has no condition,
and five have a place with none (run). A Chapter 1 talk or place for them would never be reached. And nothing keeps a
Chapter 1 entry out of the Prologue.

## Goals

From the engine-rework design. The measures of G6, G7, G10, G11 and G12 are narrower than Draft 3's; the author
accepted that on 1 Dec (RD2). Each row says what was given up. The record of Half 1 says "engine done" means every
goal's measure passes (`docs/design-records/engine-rework.md:30`); when this design is approved, one amendment line
there records that these are the measures.

| Goal | Measure | Given up, and where it went |
|---|---|---|
| **G5. The Prologue is unchanged** | The byte gate passes at every commit. A step that must change the pack says so and comes with the diff for the author. None is planned | — |
| **G6. Any game and chapter** | The byte gate passes with no old build on the machine. The stub Chapter 1 compiles for CinderKing, with a quest that only `story/quests.json` declares, and loads together with `P.json`. The sample game's chapter compiles from its own sources (phase 7) | A second chapter of the sample game, compiled and played: the next step |
| **G7. No game name in the compiler** | The boundary check passes on `tools/story/*.py`, with CinderKing's words and the sample game's; from phase 6 also on the schema file | General readers. The emitter keeps its handlers for the Prologue's three named events and its readers built for one cellar and one candle rack. Their place names move into the setup; their shape stays: the next step |
| **G8. Define once, use many** | The sample game uses the thing kind `chest`, which CinderKing does not have, with no code change | — |
| **G9. The handheld is unchanged** | The handheld test of Half 1's Phase 1.3, with the freshly compiled packs, before merge 2 | — |
| **G10. Fixed ids** (Piece 2) | Rewording a reply in a scratch copy leaves its id unchanged. A missing or repeated id stops the compile. An id that a kept save holds and the packs no longer have stops the compile | Catching a lost id that no kept save holds (the manifest), and carrying a renamed id into old saves (`- was:`): Future Improvements |
| **G11. Chapters hand over** | With the stub Chapter 1 listed, `begins: left-for-thornwood`: the eight kept saves load with nothing dropped; the Prologue play-through passes; `P.json` is the same bytes. In step 927, on kept save 7 (the flag is not set) Pella's talk, place, light and journal line are the Prologue's; on kept save 8 (the flag is set) they are the stub's. In the Python tests, every entry the table in "The mark" names carries the flag | The same seen in the browser (the hint arrow, the light, the journal page), and on a second game: the next step |
| **G12. One schema** | The five parts are in `game-v2/core/schema.json`. A search of `tools/story/*.py` finds no list of verbs, condition forms, trigger kinds, map object kinds or pages; `data-check.mjs` has no list of map object kinds. A Python test fails when one verb is taken out of a scratch copy of the file | The pack's keys, an entry's fields and the data files in the schema; a test that holds the engine's own lists to the file; the engine reading the file: the next step |

## Non-Goals

*   **Everything the smaller scope cut** (RD1): the manifest, `ids.py`, `mint` and `- was:`; general readers for
    searches and item spots, the event-type table, the `drafts` list, `hero_voice`, `long_ok`; `emptied:`, a step's
    `takes` and the step type `free`; the schema's `entries`, `pack` and `files` parts and the engine half of
    `lift.schema`; the fixture game; the sample game's second chapter and the thing kind `sign`; the browser takeover
    checks; the `pages.<chapter>.json` side file. Each is under "After merge 2: the next step" or "Future
    Improvements", with what brings it back.
*   **One shared drafts reader** (`drafts.py`), and re-filing approved drafts. The readers stay as they are (Q3).
*   **Any change to the pack's shape or version.** The engine's code changes only by the one card of phase 4b.
    `core/cond.js` is not touched: the mark is a plain flag.
*   **A mark on the Prologue's entries.** `P.json` stays as it is (answer 2a).
*   **A chapter number in the save**, compared with "at least" (answer 1a chose the flag). The save's `chapter` value
    stays as it is and is not used.
*   **A text-by-id file** apart from the pack (answer 6a). The script stays the one source of every line.
*   **CinderKing's data in its own folder** (answer 7a): the next step.
*   **A condition on gates or exits**, and **new words for an old thing** in a later chapter.
*   **Removing the condition form `chapter:<id>`** from the engine. Nothing uses it; a later card may take it out.
*   **Piece 5** (the play report), save version 3.
*   **Chapter 1's content**, and the two changes its wiring needs in the Prologue's sheet (open question OQ2).
*   **Fixes to the old emitter.** It is retired (Q2).
*   **A second game.** Only the sample game.

## Decisions

Ids in this document: Q1 to Q9 are the author's answers of 30 Nov. 1a to 7a are his answers to the North Star brief.
RD1 to RD7 are his answers to the review. D1 to D20 are this design's own. An id from another document is always
written with its owner: "Half 1's N3", "Draft 2's N1", "review M5". The letters of "Alternatives Considered" are local
to this document (Half 1's approved "Alternative F" is another thing).

**The author's, 30 Nov** ("all recommended"); the record is in [brainstorm.md, "Decisions"](./brainstorm.md).

| # | Decided | Today |
|---|---|---|
| Q1 | The time box stays 7 sessions, in a fixed order | **Changed by RD2:** planned to about 6 |
| Q2 | `--emit phaser` is retired. The branch `prologue-frozen` keeps it | Stands |
| Q3 | `STAGING` moves in one checked move. No shared drafts reader. *Overrides Piece 3's method, not its result* | Stands |
| Q4 | A quest is declared in the shape the code reads today, with `STAGING`'s fields folded in. *Overrides Piece 3's quest shape* | Stands; the place changed (RD6) |
| Q5 | The engine's talk box is modelled in Half 2, in Python | **Reversed by 5a** |
| Q6 | The strings from the old games go into `story/drafts/FROM-THE-OLD-GAME.md`, with a `PROVENANCE.md` row | Stands |
| Q7 | The sample game's sources are in `tools/story/tests/sample-game/` | Stands |
| Q8 | The word list is `game-v2/core/vocab.json` | **Replaced by 3a** |
| Q9 | A quest is declared once, in the sheet of the chapter where it starts. Every compile reads all sheets | **Replaced by RD6** |
| Draft 2's N1 | Chapter marking is in | **Form replaced by 1a** |
| Draft 2's N2 | An `- id:` line in each reply's section of `story/drafts/FOLLOW-UPS.md` | Stands |

**The author's, 1 Dec**, to the seven questions of the North Star brief: "1a. 2a. 3a. 4a. 5a. 6a. 7A."

| # | Decided | Today |
|---|---|---|
| 1a | One `begins` flag per chapter pack, listed in `game.json`. The compiler adds it to that pack's entries. Later packs are tried first (one engine card). The save screen works the chapter out from the flags | Stands. Its departure from both studies is recorded (RD5) |
| 2a | Where two chapters give the same person something, the later chapter's entry wins when its condition holds; else the earlier one's | Stands |
| 3a | One schema file replaces the word list and its drift tests | Stands, for five parts (RD1) |
| 4a | 7 sessions is the kill point; S2 and `sign` fall off first, then the page fit | **Changed by RD1 and RD2:** S2 and `sign` are out of Half 2; the page fit is the stretch; the fall-off order is in "Phases at a glance" |
| 5a | The page fit is checked by the engine's own fitter, in a test. No fit model in Python | Stands as the aim. **RD4:** it is the stretch; until it is built the old model stays and only warns |
| 6a | No text-by-id file now | Stands |
| 7a | CinderKing's data in its own folder: after merge 2 | Stands: the next step |

**The author's, 1 Dec, to the review's seven decisions:** "All recommended."

| # | Decided |
|---|---|
| RD1 | Cut to the smaller scope of the review's stage 8: about 6.25 sessions and a 0.5 stretch. Every cut item goes to "Future Improvements" or "the next step", with what brings it back |
| RD2 | Plan to about 6 sessions. The narrowed measures of G6, G7, G10, G11 and G12 are accepted |
| RD3 | Drop `- was:`. The compile stops when an id a kept save holds disappears |
| RD4 | The old fit model's failures become warnings. The engine's fitter in a test is a stretch |
| RD5 | Keep answer 1a (a `begins` flag). Record that it departs from both studies, which ask for a progress value, and why: the Prologue already sets `left-for-thornwood`, so `P.json` stays byte-identical |
| RD6 | One `story/quests.json` per game holds the quest declarations. It also ends the double write of a quest that spans two chapters (`content.js`, the "Other objects" branch, today `:185-190`) |
| RD7 | Closing an exit on an old map: a blocking thing with `show`, labelled interim. A condition on exits is for later |

Also the author, 1 Dec: do it in steps; the smaller scope first, tested, then another refactor.

**Made in this design.** D4 and D14 of Draft 3 are gone. D6 was Draft 2's "a Python page fitter held to the engine by
golden pages"; 5a reversed it. D15 to D20 are new.

*   **D1. The byte gate covers `P.json` and `items.P.json`.** The report and the story tree page are not gated. Their
    words change when names leave.
*   **D2. Two options.** `--root` is the game sources; default, the repository. `--content` is the game folder;
    default, `<repository>/game-v2`, found from the tool's own place, not from `--root`.
*   **D3. A reference in the setup keeps scene numbers.** Scenes and events have no ids today.
*   **D5. Compiled wins.** Where the compiled sample pack differs from Half 1's hand-written one, the compiled one
    replaces it after one diff the author sees. The known differences are listed in "The sample game's sources".
*   **D7. The mark goes where the table in "The mark" says**, on every such entry, with or without a condition of its
    own. No guess rule.
*   **D8. Later packs first, in the six first-true lists only.** Things, triggers, patches and gates keep their order.
*   **D9. A thing carries the mark twice:** in `show` and in each `says` entry.
*   **D10. A gate is not marked, because it cannot be.** A later pack's gate on a map an earlier pack uses stops the
    compile. To close a way there, the chapter uses a blocking thing with `show` (RD7, interim).
*   **D11. A later pack's thing may not stand on a cell an earlier pack's thing is on.** Cells are compared, not spot
    names. The compile stops (OQ1).
*   **D12. A chapter must be listed in `game.json` before it compiles.** The compiler reads its `begins` from there.
*   **D13. The stub chapter is kept** as a test fixture.
*   **D15. The lost-id check reads the kept saves.** Default folder `<root>/tests/saves`; option `--saves`.
*   **D16. A quest's record is written by one pack:** the one its declaration names in `pack`.
*   **D17. `story/drafts/DOORS.md` is not created.** Piece 3 asked for it. The door line stays in the setup as new
    text (see "Doors").
*   **D18. The map place files are no longer read.** Maps come from `<content>/data/maps/` and `--maps` only.
*   **D19. `- attach:` takes one or more reply ids.** The one `## mark` section today hits two replies (run).
*   **D20. Phase 4 is two parts.** 4a is the compiler and ends with the byte gate. 4b is the card. Nothing waits for
    the card but Chapter 1's wiring and phase 8.

## Changed from Draft 3

1.  **The scope is smaller** (RD1): 6.25 sessions and a 0.5 stretch, where Draft 3 had 9.0. The list is under
    "Non-Goals".
2.  **The phases are numbered in build order.** Phase 4 is split into 4a and 4b.
3.  **Quests are declared in one `story/quests.json`** (RD6), not in the sheets. A declaration names the pack that
    writes its record. The compiler no longer reads every sheet.
4.  **`- was:` and the manifest are gone** (RD3). The compile checks the kept saves instead.
5.  **The old fit model stays until the stretch and only warns** (RD4).
6.  **How the stub Chapter 1 is compiled is written out:** its folder, the scratch tree, the command, the line in
    `game.json`, the chapter id `C1`.
7.  **The card's round is V2LP.** V2LF is taken (`sprints/queue.json:1175`). The card folder is listed in the card
    format, with its queue entry, and the order of landing and the step-868 patch is fixed.
8.  **Every new `lift.*` id is registered** in `tests/v2-status.json` by the row that adds its test.
    `tests/expected-failures.json` is not used: the v2 suite ignores it (`tests/run.mjs:128`).
9.  **The browser takeover checks are gone.** Step 927 and the Python tests of the mark prove the hand-over.
10. **The setup has a key table. The schema file has a skeleton. The mark has one definition.**
11. **`DOORS.md` is not created; the map place files are no longer read; `- attach:` takes several ids** (D17 to D19).
    Each was found in the code while fixing a review finding.
12. **The pattern claims are corrected**, and 1a's departure from the studies is recorded (RD5).
13. **"After merge 2: the next step"** is new.
14. **Terms:** "time box" and "talk box"; "byte gate" for the test; "option" for the command line; "reader" for Draft
    3's "draft kind"; ids of other documents carry their owner.

## Open Questions

Draft 3's N4 is closed by RD7. Its N5 and N6 are OQ1 and OQ2 here. The open choice of how a test reaches the engine's
handler table (Draft 3, "The schema file") is gone with the engine half of `lift.schema`.

**OQ1. New words for an old thing.** A later chapter cannot change what a Prologue sign says: the first thing on a
cell answers, and that is the Prologue's (see "Things").

*   a. **Not now.** The compile stops when a later pack's thing stands on an earlier pack's thing's cell (D11).
*   b. One more card: a later pack may name an earlier thing's id, and its `says` entries go ahead of the earlier
    ones, as a person's talks do. Its precedents are RPG Maker's pages and Tuxemon's two signs on one spot
    (tuxemon.md, gate 1). It changes a rule that step 868 tests.
*   This draft assumes **a**. The author has not been asked again; the review did not raise it as a decision.

**OQ2. The Prologue's own east road must change when Chapter 1 is wired.** Two entries of `P.json` (run):

*   The stop sign: a third gate on the east exit, `until: chapter-2`, "The road to Thornwood: Chapter 1. It is still
    being written, so for now the Prologue ends here." (`game-v2/data/story/P.json:4113-4114`). Every gate of an exit
    must be open to pass, so no later pack can open it. It must leave the Prologue's sheet.
*   The first east gate is open `until: stage:the-restless-crypt:1-5` (`P.json:4068`). A finished quest has no stage
    (`game-v2/core/cond.js:109-113`), so the road closes again when the crypt quest is done.

Both are content, and both change `P.json`. Neither is in Half 2; the byte gate holds through merge 2. The author
decides, at Chapter 1's wiring, with the diff in hand.

## Critical User Journeys (CUJs)

### CUJ 1: Claude compiles the Prologue on a machine without the old builds

Claude runs `python3 tools/story/compile.py P --out <dir>`. No folder outside the repository is opened. `P.json` is the
committed one, byte for byte.

### CUJ 2: Chapter 1 brings a new quest

The author approves a Chapter 1 script and drafts. Claude adds the quest to `story/quests.json` with `"pack": "C1"`,
and writes `story/sheets/C1.json` with a `staging` part that places its people. `game.json` gains one line in `packs`.
The compile writes `C1.json`. No Python changes.

### CUJ 3: A reply is reworded

The author fixes a typo in a reply's words. Claude changes the sheet and the heading in `FOLLOW-UPS.md`; the section's
`- id:` line stays. The compile passes and the reply's id is the same. A save that recorded the reply as asked still
finds it.

### CUJ 4: The second game has a chest

The sample game's draft says `kind: chest`. Its `story/kinds.json` says what a chest is. The compile writes a thing that
opens the loot screen. CinderKing's compiler files are the same files.

### CUJ 5: Chapter 1 gives Pella something new to say

Pella's last Prologue talk has no condition. Chapter 1's sheet gives her a talk with no condition too. `game.json`
lists Chapter 1's pack with `begins: left-for-thornwood`, so the compiler writes that talk with
`when: "left-for-thornwood"`. The player leaves by the east road, the cover of Chapter 1 shows, and the gate sets the
flag, as it does today. Back in the Kettle, Pella says the new line. A save from before the cover still gets the old one.

### CUJ 6: Chapter 1 puts a notice on the village green

Chapter 1's draft places a notice on a free cell of Brindlemere. The compiler writes the thing with the flag in its
`show` and in each of its `says` entries. Before the cover the cell is empty: nothing is drawn, nothing blocks, A does
nothing and no arrow shows. After the cover the notice stands there.

### CUJ 7: A reply's id is lost by mistake

Claude deletes a follow-up section whose reply kept save 8 has asked. The compile stops and names the save, the list
`asked` and the id. Claude puts the section back, or the author decides that the id may go and the kept save is made
again.

## Technical Plan (Architecture)

### How it fits together

**Pattern copied:** Solarus, "the folder is the game" (`S/src/core/QuestFiles.cpp:303-330`): everything a game is
comes from its own folder, named on the command line.

```text
 <root>/story/quests.json        the game's quest declarations
 <root>/story/sheets/<ch>.json   the chapter's sheet: scenes, staging, notes
 <root>/<script>                 the script the sheet names in "script" (story/PROLOGUE-SCRIPT.md)
 <root>/story/drafts/*.md        the drafts the setup names
 <root>/story/titles.json, flags.json, kinds.json (phase 7)
 <root>/tests/saves/*.json       the game's kept saves, when the folder exists
            |
            v
   tools/story/compile.py <ch> --root <root> --content <game folder> --out <dir>
            |        ^
            |        +-- Sources:  <content>/data/game.json, cast.json, items.json, covers.json, audio.json,
            |                      overlays.json, srd/*.json, maps/*.tmj, and the packs game.json lists before <ch>;
            |                      game-v2/core/schema.json (the engine's, from phase 6)
            v
   <dir>/<ch>.json  items.<ch>.json  emit-engine-report.md  story-tree-<ch>.html
```

**The command line, final:**

```text
python3 tools/story/compile.py <chapter> --out <dir>
        [--root <game sources>] [--content <game folder>] [--maps <folder>]... [--saves <folder>] [--sheet <file>]

python3 tools/story/compile.py P --out <dir>
python3 tools/story/compile.py S --root tools/story/tests/sample-game --content game-v2/test/sample-game --out <dir>
```

*   `--out` is needed and has no default, as today (`compile.py:725`).
*   `--emit`: today the default is `phaser` (`compile.py:721`), so every command in use passes `--emit engine`. From
    phase 2 the default is `engine`. `--emit engine` stays accepted and does nothing, so that those commands still
    run (the review's D4). `--emit phaser` and `--build` stop with one line naming the branch `prologue-frozen`.
*   `--books` (ignored today, `compile.py:726`) and `--owned` (`:729`, `:749-750`; it feeds only the old emitter) go.
*   A `quotable` path that leaves `--root` stops the compile.
*   **Installing a pack** is a copy by hand, as today: `cp <dir>/<ch>.json <dir>/items.<ch>.json
    <content>/data/story/`. The byte gate compares with the installed files and installs nothing.

### Patterns at a glance

Where a row says "no pattern", the mechanism is this design's own.

| Mechanism | Pattern, or "no pattern" and why |
|---|---|
| The byte gate | No pattern: the author's rule (G5) |
| Ids written in the drafts | Tuxemon rows keyed by a written `slug`; Solarus ids are names someone wrote. Neither makes an id from the words |
| The lost-id check against the kept saves | No pattern. Tuxemon's answer to a renamed id is a save upgrader (`T/tuxemon/save_system/save_upgrader.py`, tuxemon.md:541-543). That is card work in `store.js` and is a Future Improvement; until then the compile refuses to lose an id |
| `- attach:` in a `## mark` section | No pattern: it replaces a match by words with a match by id, the same move as the row above |
| `Sources` | Tuxemon's cross-reference checks (`T/tuxemon/database/validator.py`: `has.db_entry`, `has.file`) |
| `story/quests.json` | Tuxemon's one game-wide mission table, quests as rows with steps (`T/mods/tuxemon/db/mission/`, tuxemon.md:90) |
| `STAGING` into the sheet | The Tuxemon study: "Keep Tiled for geometry and named spots; write the logic in the story source and join them by name" (tuxemon.md:654-656). Solarus only for "placed things are data, not code" |
| The `begins` flag, set once, listed in `game.json` | Solarus `game:set_value("b905", true)` (`Z/data/maps/87.lua:38`). **A departure from both studies** (RD5): they ask for a declared progress value, not a flag name (tuxemon.md:671-672; solarus.md:553). A flag was chosen because the Prologue already sets `left-for-thornwood` (`P.json:4076-4082`), so `P.json` stays byte-identical and one engine card is enough, where a story number needs three (revisit.md:242-245) |
| The mark, added by the compiler | No exact pattern. Nearest: Tuxemon's `expand_behavior`, a short line that expands into plain conditions (tuxemon.md:290-292), done at build time as the study advises (tuxemon.md:624-626). Neither project has a tool that adds a condition to every entry of a pack |
| Later packs tried first; the earlier entry is the fallback (2a) | RPG Maker: when several pages' conditions hold, the highest-numbered page is used (the official MZ help, rpgmakerofficial.com, `MZ_help-en/01_09_03.html`). It is the only precedent. Tuxemon starts every matching event and has no order (tuxemon.md:347-349); its two signs on one spot are both gated by hand (tuxemon.md:404-409), which is the rejected Alternative H. This design also applies the rule beyond event pages: to places, journal lines, locks, lights and encounters |
| A later pack's thing is not there until the flag is set | Tuxemon: `create_npc` only while a variable is set (`spyder_paper_town.tmx`, object 158) |
| D11, no two things on one cell | **A departure:** Tuxemon's own case is two signs on one spot (objects 141 and 157). The engine finds only the first thing on a cell (`game-v2/systems/actors.js:232-236`), so the second would never answer |
| Closing a way with a blocking thing (RD7) | Tuxemon object 134, a blocking sign made only while a flag is not set. **Interim.** The studies' real pattern for an exit is a condition on the exit itself: Tuxemon's teleport with `cond3` (tuxemon.md:412-414) and Solarus's door `opening_condition` (solarus.md:260). That needs engine work: the next step |
| The compile's stops for a later pack (`start`, a gate on an old map, a repeated key, unlisted, no `begins`) | No pattern. Each turns an engine load error, or an entry that could never be reached, into a compile error. In the spirit of Tuxemon's validator: fail at check time, not in play |
| The data checker refuses a `begins` flag no earlier pack sets | The fix for Tuxemon's gap: a flag can be read and never set (tuxemon.md:653) |
| The hero from the game folder | Tuxemon's `mod.yaml` names the starting player and sprite. Only that: Tuxemon has no story compiler |
| The schema file | Solarus `EntityData.cpp`: one table of names, fields and what is needed (`S/src/entities/EntityData.cpp:113-128`). **A partial copy:** in Solarus the loader reads the table too (solarus.md:492). Here the engine keeps its own lists until the next step |
| Thing kinds | Tuxemon's NPC `template`: a placed thing names a set of shared values (tuxemon.md:95, :169-174). Solarus's "breed" and "model" only for "the map names the kind"; their values live in Lua, which the study says not to copy (solarus.md:551) |
| `$hero` in a kind | No exact pattern. Nearest: Tuxemon's text placeholders (`${{name}}`, tuxemon.md:470), filled at show time; here at compile time |
| The loot entry's shape | No outside pattern: it copies the entry the cellar's rack has in the pack today (`emit_engine.py:855-859`) |
| The sample game's sources | Solarus's testing quest, a small game kept in the repository to be tested (`S/tests/testing_quest/`; `S/tests/cmake/AddTests.cmake:59`) |
| The boundary check on the compiler | No pattern. Solarus and Tuxemon keep engine and game in separate folders. Ours share `game-v2/` (Half 1's N3) |
| The page fit by the engine's fitter (stretch) | Tuxemon: the engine alone breaks text into pages (`TextFormatter.paginate_translation`, tuxemon.md:469) |

### The Sources object

**Pattern copied:** Tuxemon's cross-reference checks: one helper answers "is there such a person, item, file", and
every check asks it.

One class, `tools/story/sources.py`. It replaces `emit_phaser.Build` everywhere. Appendix A lists every read of the old
builds and which call replaces it.

```text
Sources(content_dir, quests)            quests: the "list" of <root>/story/quests.json, or {} when there is no file
  .npc(person id)    -> {"id", "name", "short"?, "face": bool} or None
  .quest(quest id)   -> the declared quest (see "The quest declarations") or None
  .quest_lengths()   -> {quest id: number of steps}, for quests that declare steps
  .item(item id)     -> {"id", ...} from data/items.json, or None
  .people()          -> [person id]
  .item_ids()        -> [item id]: data/items.json and data/srd/items.json
  .monsters()        -> [monster id]: data/srd/monsters.json
  .covers()          -> [cover id]: data/covers.json
  .speakers()        -> {name or short name}: each person of the cast, and the hero
  .portraits         -> {person id}: the people of the cast with a portrait, and the hero
  .hero              -> {"id", "name"}: cast.json hero.id, game.json start.hero.name
  .sounds, .loops    -> data/audio.json;   .overlays -> data/overlays.json;   .moods -> every mood in cast.json
  .packs             -> data/game.json packs: [{"chapter", "file", "begins"?}]                       (phase 4a)
  .earlier(chapter)  -> the packs listed before that chapter, each loaded from <content>/<its file>   (phase 4a)
```

*   The quest and person calls keep the names and return shapes `Build` has, so the lines that call them do not change.
*   `.earlier` loads the committed pack files, the ones the engine would load. A listed file that is missing stops the
    compile and names it. It never compiles an earlier chapter afresh.
*   The checked lists get shorter: five people in place of 53. That can change an error or a warning. It cannot change
    the pack. If the Prologue then fails a check, the missing name is added to the game's data, not to the compiler.

### The sheet, version 3

`sheet.py` accepts `"sheet": 2` and `"sheet": 3`. Version 3 adds two top-level keys. The Prologue's sheet becomes
version 3 in phase 2 (its `{"kept": true}` entries go then).

| Key | Since | Holds |
|---|---|---|
| `staging` | phase 3 | the setup |
| `notes` | phase 3 | a list of strings for the report: today's `ASSUMED` and `known_gaps` |

The scenes' own `quests` sections stay as they are: they hold a quest's words (`quests.<id>.steps.<n>`: pages, what the
step gives, the received line, the journal line). The label "code only" that `sheet.py:41` gives four sections is
removed with the old emitter; their checks stay. An unknown top-level key is an error, as today.

### The strings from the old games

`story/drafts/FROM-THE-OLD-GAME.md` (Q6) holds the fourteen strings the two old builds supply today, each as one
paragraph under a heading that says where it came from:

```text
## quest name: cellar-rats            (CK96A, data/world.json, quests.side)
Rats in the Kettle

## pella-thrushcombe, Scene 7         (CK148C, data/world.json)
Rowan! I went down for a cask and something went for my ankles.
```

The file is listed in the Prologue sheet's `quotable` in place of the two outside paths (`story/sheets/P.json:16-17`).
The five `{"kept": true}` entries of the sheet become the plain strings, which are then quotes of this file like any
other quote. The strings are not pasted anywhere else. `PROVENANCE.md` gains a row.

### The quest declarations

**Pattern copied:** Tuxemon's missions: one table for the whole game, a quest is a row with steps
(`T/mods/tuxemon/db/mission/`, `MissionModel`). The field names stay the ones the code reads today (Q4).

One file per game, `<root>/story/quests.json` (RD6). A game with no quests needs no file.

```json
{
  "quests": 1,
  "list": {
    "cellar-rats": {
      "name": "Rats in the Kettle", "kind": "side", "chapter": "P", "pack": "P",
      "giver": "pella-thrushcombe", "reward": {"xp": 50, "gold": 10}, "pays_gold": true,
      "steps": [
        {"type": "talk", "npc": "pella-thrushcombe"},
        {"type": "defeat", "monster": "giant-rat", "as": "the Ham Thief",
         "fight": {"id": "ham-thief", "at": "kettle-cellar#crates", "monster": "ham-thief", "backdrop": "cellar", "search": "crates"}},
        {"type": "talk", "npc": "pella-thrushcombe"}
      ]
    }
  }
}
```

| Field | Type | Needed | Meaning |
|---|---|---|---|
| `name` | text | yes | The quest's name. Player text: a quote, or `{"new": …}` |
| `kind` | `"main"` or `"side"` | yes | The quest type. Copied into the pack |
| `chapter` | string or whole number | yes | The label the pack carries today: `"P"`, `1`. The engine reads it only for `chapter-N` (`cond.js:119-130`). It is not a pack id, and nothing compares it with `packs` |
| `pack` | chapter id | yes | The chapter whose pack holds this quest's record (D16): `"P"`, `"C1"`. It must be a chapter listed in `game.json`. It is not copied into the pack |
| `giver` | person id | no | A scene's `gives_quest` may still name another |
| `reward` | `{"xp": number, "gold": number}` | no | Given on the last talk step. `gold` is paid only when `pays_gold` is true (`emit_engine.py:508`); otherwise it is ignored, as today |
| `pays_gold` | true or false | no, false | Since phase 3 |
| `from` | path of a draft | no | The quest's words are in that draft (the keepsakes' quest) |
| `steps` | list of steps | no | Without it the quest has no known length, as `pellas-knight` today |

A step:

| `type` | Other fields | The emitter writes |
|---|---|---|
| `talk` | `npc`: person id | a talk of that person at `stage:<quest>:<n>`, as today |
| `fetch` | since phase 3, `find`: `{"id": thing id, "at": "map#spot", "sprite": "folder:name"}` | a thing, as `STAGING`'s `finds` today |
| `defeat` | `monster`: id; `as`: text, optional; since phase 3, `fight`: `{"id", "at", "monster"?, "backdrop"?, "sprite"?, "search"?}` | a thing that starts the fight, as `STAGING`'s `defeats` today |
| `open` | none | nothing, as today. The crypt quest has one; Chapter 1 will say what it needs |

Rules:

*   **The record.** A pack's `quests` holds the records of the quests whose `pack` is that chapter, and no other. A
    later chapter may give words to a step of an earlier pack's quest; those go into talks, journal lines and things
    only. So `the-restless-crypt` (`"chapter": 1, "pack": "P"`) is written once, in `P.json`, where it is today
    (`P.json:3974-3979`), and Chapter 1 does not write it again. Without this rule the load would throw
    (`content.js`, "Other objects" branch).
*   **Texts.** `name` and `as` are checked as player text when the quest's own pack is compiled, against that
    chapter's script and `quotable` files. Another chapter's compile reads the steps and checks no text.
*   **People.** A step's `npc` is checked against the cast only when a sheet gives that step words. Step 1 of the
    crypt quest names `brother-tobin`, who is not in the cast yet (run).
*   **How a quest starts.** The declaration does not say. A quest is turned on by content, as today: a `quest … on`
    command in the setup's `start` or in a trigger, or a scene's `gives_quest`.
*   **What each phase fills.** Phase 2: `name`, `kind`, `chapter`, `pack`, `giver`, `reward`, and each step's `type`,
    `npc`, `monster`, `as`. `STAGING`'s key `quests` (`emit_engine.py:72-75`) goes then, and `sheet.py`'s check knows
    all of these from phase 2. Phase 3: `pays_gold`, `find` and `fight`, folded in from `STAGING`'s `pays_gold`,
    `finds` and `defeats`.
*   The refusal at `compile.py:189` goes. A quest named in a scene and not declared stops the compile.

The Prologue's four, in short: `lost-things` (talk, fetch, fetch, fetch, talk; reward 25 XP); `cellar-rats` (above);
`the-restless-crypt` (talk, talk, fetch, open, defeat, talk; `chapter: 1`); `pellas-knight`
(`from: story/drafts/KEEPSAKES.md`, no steps).

### The setup (`staging`)

**Pattern copied:** the Tuxemon study: write the logic in the story source and join it to the map by name
(tuxemon.md:654-656). This moves the last block of content out of Python.

The setup is `STAGING["P"]` written as JSON, key for key. It is an object with these keys; any other key is an error.
"Reader" is the function that uses the key (`emit_engine.py`).

| Key | Type | Holds | Reader |
|---|---|---|---|
| `title` | text | the chapter's title | `emit` `:716` |
| `start` | list of commands | the script run on New game | `emit` `:689` |
| `maps` | object | a script's place name to a map id | `at` `:439` |
| `places` | list | where each person stands, with `when` | `emit` `:702` |
| `gates` | object by map | each exit's target and block | `emit` `:641` |
| `spans` | object | a flag and the flag that ends it | `span` `:455` |
| `events` | object by event name | what each of the sheet's scene events becomes (a trigger, a scene, encounters, a cover) | `emit` `:577` |
| `not_data` | object | events that are art, not data; each becomes a line in the report | `emit` `:606` |
| `triggers` | list | triggers written out in full | `emit` `:565` |
| `scenes` | object by scene id | command lists; a `ref` stands for words of the sheet | `emit` `:569` |
| `patches` | list | map patches | `patches` `:1885` |
| `lights` | list | overlays by map and condition | `emit` `:703` |
| `doors` | object | see "Doors" | `emit` `:729` |
| `items` | object by item id | the chapter's new items: item type, icon | `items` `:1835` |
| `signs`, `scenery`, `looks`, `library`, `chapel` | `{"file", "at": {thing id: "map#spot"}}` | a signs draft and where each of its things stands. `library` is also read by the shelves; `chapel` also holds `candles` | `signs` `:562`; `shelves` `:1603`; `chapel_candles` `:1620` |
| `cellar` | `{"file", "map", "while", "backdrop"}` | the one searches draft | `cellar` `:820` |
| `containers`, `keepsakes`, `follow-ups`, `observations`, `voice`, `talks`, `tips` | `{"file"}`; `keepsakes` also `"map"` | one draft file each | the reader of the same name |
| `thoughts` | `{"who", "mood", "roads", "lines"}` | the hero's voice | `thoughts` `:1337` |

Gone from the setup: `quests`, `pays_gold`, `finds`, `defeats` (now in `story/quests.json`) and `known_gaps` (now
`notes`).

What changes in the writing, and nothing else:

| In Python | In the sheet |
|---|---|
| `Ref(scene, event, field="pages", lo=None, hi=None, who=None)` (`emit_engine.py:51-57`): words of the sheet, by scene number and event name | `{"ref": {"scene": 6, "event": "night", "field": "pages", "lo": 1, "hi": 4}}`. `field`, `lo`, `hi` and `who` are written only when the Python gives them. Example: `Ref(6, "night", lo=1, hi=4)` becomes the line above without `"field"` |
| `QuestOn(7)` (`:60-63`): the quest that scene 7's `gives_quest` turns on | `{"quest-of": 7}` |
| the comprehension that builds `scenery.at` (`:169-171`) | the twelve entries written out, in the same order |
| tuples; integer keys | lists; strings |
| Python comments | a `"//"` string beside the entry where the comment says why; otherwise dropped. A `"//"` key is skipped by every reader and is allowed in any object of the setup |

Scene numbers are the sheet's own (`"scene": 0` to `7`).

A test loads the new `staging`, turns `ref` and `quest-of` back into `Ref` and `QuestOn`, and compares it with the
Python dict less the folded keys. Then `STAGING` is deleted. The check at `emit_engine.py:361-363` becomes: a sheet
with no `staging` gets an empty setup. Every reader already returns nothing when its key is missing.

In phase 5 three literals join the setup, so that no place name is left in code: `cellar` gains
`"id_prefix": "cellar-"` (`:833`, `:841`); `chapel.candles` gains `"id": "chapel-candles"`; `thoughts.who` goes and is
read from `Sources.hero`. The readers keep their shape.

### Doors

The setup's `doors` is an object keyed by a door (`"map#door"`) or by `*`, which means any door with no room behind
it. Today it is `{"*": {"line": {"new": "Nobody home."}}}` (`emit_engine.py:157`). The emitter copies it into the pack
as it is (`:729`), and the engine takes the text out of `{"new": …}` (`game-v2/core/story.js:207-231`). So the pack
holds the `new` form, and the byte gate holds it there. The line stays in the setup as new text and is listed in the
report (`:736-738`). `story/drafts/DOORS.md`, which Piece 3 asked for (`systems-before-ch1/design.md:349`), is not
created (D17): moving the line into a draft would change either the pack or the meaning of a quote. No PROVENANCE row
is needed, because no file is made.

`doors` is joined by key across packs, and a repeated key stops the load (`content.js`, "Other objects" branch). The
Prologue has the key `*`. So a later pack may not have it; the compile stops and names the key and the earlier pack.

### Ids (Piece 2)

**Pattern copied:** Tuxemon rows keyed by a written `slug`; Solarus ids are written names. An id is written once and
never made from the words.

*   **Follow-up replies.** Each of the eight sections of `story/drafts/FOLLOW-UPS.md` gains a line `- id: <id>`,
    holding the whole id as the pack has it today (`- id: orwyn.tell-me-about-my-father.done-lost-things`). It must
    start with the section's person id and a dot. The emitter takes the written id; `emit_engine.py:980-981` goes.
*   **Keepsakes.** The table in `story/drafts/KEEPSAKES.md` gains a column `id`, holding today's slug
    (`old-horseshoe`). The emitter takes it; `:1417` goes. The thing stays `ks-<id>` and the item `<id>`.
*   **`## mark`.** A `## mark` section of `story/drafts/TALKS.md` gains `- attach: <reply id> [<reply id> …]` in
    place of `- ask: <words>`. Today's one section (`TALKS.md:27-30`) matches two replies by their words
    (`emit_engine.py:1086-1090`; run), so it gets both ids: `orwyn.tell-me-about-my-father.done-lost-things` and
    `orwyn.tell-me-about-my-father.active-lost-things`. An id that no reply has stops the compile.
*   **`reword`** finds a talk by its person and conditions, not by words. **Thoughts** no longer match words at all
    (`:1343-1346`). Neither changes.
*   **`conds.py`** accepts `.` in an id, because a reply id has dots and a later condition may name one.
*   **Checks in every compile:** a section with no `- id:`, a keepsake row with no id, and the same id twice in one
    chapter each stop the compile and name the file and the section.

**The lost-id check** (RD3, D15). No pattern; see "Patterns at a glance".

*   The compile reads every `*.json` in the kept-saves folder: `--saves <folder>`, or `<root>/tests/saves` when it
    exists. For CinderKing that is `tests/saves/`, Half 1's eight kept saves. A game with no such folder is not
    checked, and the report says so.
*   For each save: every id in `asked` and in `used` must be the `id` of some entry of the pack being written or of
    another listed pack (its committed file); every flag in `flags` must be in the `flags` of one of them.
*   A miss stops the compile and names the save, the list and the id.
*   Today all of them are found: 54 `asked`, 57 `used` and 93 `flags` entries over the eight saves, none missing (run).
*   Why here and not only in Half 1's `lift.saves`: the save reader drops unknown items, quests and maps
    (`game-v2/core/store.js:108-155`), but it keeps an unknown `asked` or `used` id silently. A renamed reply would be
    askable again and no test would say so.
*   There is no `- was:`. An id may change only when the author says so; the kept save is then made again.

No id changes, so the pack does not change.

### Chapters hand over

**Pattern copied.** Neither North Star has chapters (solarus.md §5; tuxemon.md §4). The rows of "Patterns at a
glance" from "The `begins` flag" to "The data checker refuses" say what each rule copies and where it departs.

**What the engine has today** (run).

*   A flag is set and never cleared: there is `set-flag` and no verb to clear one (`game-v2/core/effects.js:8`). This
    is CinderKing's own property; Tuxemon and Solarus can clear a value. The design leans on it: a flag that begins
    Chapter 1 is still true in Chapter 3.
*   The Prologue already sets Chapter 1's flag. The second gate of the east road shows the cover `ch1` and then runs
    `set-flag: left-for-thornwood` (`game-v2/data/story/P.json:4076-4082`). Kept save 7 does not have the flag; kept
    save 8 has it (`tests/saves/P-7-road-open.json`, `P-8-end.json`).
*   Packs are joined with a later pack's entries last (`content.js`, `_mergePacks`). `start` and the plain values
    come from the first pack only. A flag that two packs list is kept once and is no error (the `flags` branch, today
    `:146-153`).
*   The loader reads `chapter` and `file` of a `packs` entry and ignores any other key (`content.js:51-54`, `:77`). So
    `begins` needs no engine change, and the engine never reads it.
*   The save holds `chapter`, always the first pack's (`game-v2/core/state.js:28`). No page shows it.

**In `game.json`.**

```json
"packs": [
  { "chapter": "P",  "file": "data/story/P.json" },
  { "chapter": "C1", "file": "data/story/C1.json", "begins": "left-for-thornwood" }
]
```

**The rules.**

1.  **The first pack has no `begins` and gets no mark.** `game.json` changes only when Chapter 1's pack is listed.
2.  **Every later pack names one `begins` flag.** The compiler reads it from `<content>/data/game.json`. A chapter
    that is not listed there does not compile; the message prints the line to add (D12).
3.  **The compiler marks a later pack** as the table in "The mark" says (D7).
4.  **Nothing new sets the flag.** An earlier chapter's content does, with `set-flag`.
5.  **Later packs are tried first** in the six first-true lists (the card, D8).
6.  **The data checker holds the line across packs** (below).
7.  **Nothing clears a `begins` flag.** Today nothing can. A card that ever adds a verb to clear a flag must add the
    check that it never names a `begins` flag.

#### The mark

This table is the one definition of the mark. "Picked" says how the engine reads the list; all in
`game-v2/core/story.js`.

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
| `scenes`, `quests`, `texts`, `doors` | by key; a key in two packs stops the load | nowhere. The compile stops on a key an earlier pack has | — |
| any list entry with an `id` (`things`, `triggers`, `patches`) | a repeated id stops the load (`content.js`, "Other lists" branch) | — The compile stops on an id an earlier pack has | — |
| `start` | the first pack's only | nowhere. The compile stops when a later pack has a `start`, and says to use a trigger or the gate that sets the flag | — |
| `flags` | joined, none twice | the `begins` flag is added, in the order of `story/flags.json` | — |

How the mark is written:

*   No `when` becomes `"<flag>"`. A string becomes `["<flag>", "<string>"]`. A list gets the flag first. A list is
    "all must hold" (`game-v2/core/cond.js:78-82`). The same for `show`.
*   **"Already has the flag"** means: the condition is exactly the flag, or it is a list with the flag as one of its
    own members. Such an entry is left as it is. `not:<flag>`, or the flag inside any other form, does not count: the
    entry still gets the mark. It can then never be true, and the compile warns.
*   The `if` conditions inside a script are not marked: a script is reached only through a marked entry.
*   The mark is one function. It does not know which lists are first-true: it marks every list of the table that has
    a `when`, and things. The six first-true names are written in two places only, the card's code and its step test.
*   It runs when the lists are complete and before the used flags are collected (`emit_engine.py:701-712`), so that
    the `begins` flag is counted as used. A flag that is used and not in `story/flags.json` is an error (`:2497`).
*   The patches are made later (`:731`) and are marked there.
*   For the first pack the function is not called, so the Prologue's bytes cannot change.

#### Things

Read: `thingsOn` (`story.js:82-99`), `entryFor` (`:141-150`), `game-v2/systems/reach.js:38-39`,
`game-v2/systems/walk.js:350-353`, `game-v2/systems/actors.js:232-236`.

*   A thing whose `show` is false stays in the list, with no picture and not solid (`story.js:91-95`). The engine
    keeps it "so A on its spot can still answer". So the flag in `show` alone is not enough.
*   A thing answers with the first true entry of its `says`. With none, the hint arrow does not offer it and A does
    nothing. So the flag in each `says` entry alone is not enough either: a thing is solid unless told otherwise
    (`story.js:95`), and it would stand in the way unseen.
*   **So a thing gets both** (D9). Before the flag: not drawn, not solid, no arrow, no answer. A thing with no `says`
    entries gets the flag in `show` only.
*   **Two things on one cell** (D11). The first thing on a cell is the one found (`actors.js:232-236`), and things
    keep pack order, so that is the earlier pack's. A later pack's thing on the same cell would never answer. The
    compile resolves each thing's `at` to its map and cell through the spot objects of `<content>/data/maps/<map>.tmj`,
    compares cells, stops, and names both things. Two spots with different names on one cell are caught too.

#### Gates

Read: `gateAt` and `closedBlocks` (`story.js:159-200`), `walk.js:449-463`, `cond.js:16-19`, `:78-82`.

*   A gate is closed while its `until` is false. A gate that should not exist before its chapter must be open then:
    open when "the chapter has not begun, or `until` holds".
*   The condition language cannot say that. A list is "all must hold", and `not:` wraps one condition. There is no
    "or". So no rewriting of `until` carries the mark.
*   Gates are not a first-true list either. Every gate of an exit must be open to pass. A later pack can add a closed
    gate. It can never open an earlier pack's.
*   The exit's target is read from the first gate entry of that exit (`walk.js:457`). If the card put a later pack's
    gates first, an exit whose later gate has no `to` would throw "exit leads nowhere" (`:458-460`). **So the card
    leaves `gates` in pack order.**
*   **The rule (D10).** A gate of a later pack is written as it is, unmarked. It is allowed only on a map that no
    earlier pack uses. A map is "used" by a pack that names it in a place, a thing, a trigger, a gate's `map`, a
    light, a lock, an encounter or a patch; a gate's `to` does not count. On any other map the compile stops.
*   **Closing a way on an old map (RD7, interim).** The message says: block the way with a solid thing that has a
    `show`; the mark then keeps it away until the chapter begins. A thing blocks one cell, not a whole exit. It is a
    workaround. The proven pattern is a condition on the exit itself; it is item 4 of the next step.
*   What this leans on: the player cannot stand on a later chapter's own map before that chapter begins. For Chapter 1
    it holds: the only way to Thornwood is the east gate, and its `do` sets the flag first. The compiler does not
    prove it.

#### Maps are not marked

A door is part of the map file, not of a pack. A door added to a Prologue map for a Chapter 1 room is open at once,
and the room is then empty until the flag is set. A lock written in the later pack would itself be marked and so
could not hold the door shut before the chapter. Nothing checks this. Whoever writes the chapter's sheet must not add
such a door before the chapter is wired; that is Claude, and it is a row of "Risks".

#### Why the Prologue keeps working

*   With one pack the join does nothing: the loop starts at the second pack.
*   With a second pack listed and the flag not set, every marked entry of the second pack is false. So the first true
    entry is the Prologue's, as today.
*   With the flag set, the second pack's entries are tried first. One whose own condition is false falls through to
    the Prologue's entry. That is RPG Maker's rule, and answer 2a.
*   Tried on a scratch copy of `game-v2/core/` with the card's change and a hand-made second pack (run, for Draft 3).
    Kept save 7: Pella's Prologue line, no light, the Prologue's journal line; the second pack's thing has no picture,
    is not solid and has no entry. Kept save 8: the second pack's talk, place, light and journal line. With one pack
    the joined pack equals `P.json`.

#### What of the Prologue shows in Chapter 1

Run: every entry of `P.json` with no condition, or with one that stays true.

| Prologue entry | In Chapter 1 | Wrong? |
|---|---|---|
| The last talk of Elder Maren, Mabel Fenn and Pella, with no condition | Still theirs, until Chapter 1 gives the person an entry that is true | No. It is the fallback (2a). A person Chapter 1 gives nothing keeps her last Prologue words, which may read stale |
| Orwyn's and Old Hollis's talks | All have conditions of the Prologue's quests | No |
| The default places of the five people | Still theirs, until Chapter 1 places the person | No |
| Triggers: all eleven are `once` | Those not yet fired can still fire (the tips) | No: wanted |
| Things: signs, scenery, containers, books | Stay | No: wanted |
| The wheat-field encounters, `when: armed` | Stay, until Chapter 1 gives the same zone its own | No |
| Lights: the morning tint, while `stage:the-restless-crypt:0` | Ends when Maren hands the quest over | No |
| The lock on the house door | Storm night only | No |
| Gates: north, south, west `until chapter-2` | As written | No |
| Gates: the east road's three | The stop sign stays shut; the first shuts again when the crypt quest is done | **Yes, twice.** OQ2 |
| `start` | Only the first pack's runs | A trap for Chapter 1, caught: the compile stops on a later pack's `start` |

#### The data checker's part

`game-v2/test/data-check.mjs:80` asks today only for `chapter` and `file`. Two checks are added, both across packs.
The checks on single entries stay in the compiler: no later pack is written by hand.

| # | Check | The failure's row | Test |
|---|---|---|---|
| 1 | Only later packs have `begins`: the first pack has none; each later pack has one, a flag id | `data/game.json` | `data.begins.first`, `data.begins.none` |
| 2 | An earlier pack sets it: the flag is in the `flags` of an earlier pack, and a `set-flag` with it is somewhere in an earlier pack | `Each pack` | `data.begins.undeclared`, `data.begins.unset` |

The search of check 2 walks the whole earlier pack: every `do`, `win`, `lose` and `else` list, every choice branch,
every scene, a gate's `do`, at any depth.

#### How the stub Chapter 1 is compiled

The stub is CinderKing's, because the kept saves are CinderKing's. Its files are kept in the repository; the tree it
compiles in is scratch.

| | |
|---|---|
| Chapter id | `C1` |
| Kept files | `tools/story/tests/data/stub-c1/`: `sheets/C1.json` (`"sheet": 3, "chapter": "C1", "script": "story/STUB-C1-SCRIPT.md"`), `STUB-C1-SCRIPT.md`, `quests.json` (the stub's one new quest, `"pack": "C1"`), `flags.json` (the stub's own flags), and from phase 4a `drafts/STUB-NOTICE.md` |
| The helper | `tools/story/tests/stub.py`, with `stub_tree(tmp)` for the Python tests and a command line for Node: `python3 tools/story/tests/stub.py <tmp>` builds the tree, compiles, installs, and prints the two folders as JSON |
| Root | `<tmp>/root/story/`: a copy of `story/sheets/`, `story/drafts/` and the `.md` and `.json` files of `story/` (not `story/art/`). Then the stub's sheet, script and drafts are copied in, and the stub's `quests.json` and `flags.json` entries are added to the copies' lists. `<tmp>/root/tests/saves` is a copy of `tests/saves/` |
| Content | `<tmp>/content/data/`: a copy of `game-v2/data/`. `<tmp>/content/assets` is a link to `game-v2/assets`. In the copy's `data/game.json`, `packs` gains `{ "chapter": "C1", "file": "data/story/C1.json", "begins": "left-for-thornwood" }` |
| The command | `python3 tools/story/compile.py C1 --root <tmp>/root --content <tmp>/content --out <tmp>/out` |
| Installed | `cp <tmp>/out/C1.json <tmp>/content/data/story/C1.json`. The stub has no new items |

The tree lists `C1` from phase 3 on, so no phase 3 test breaks when phase 4a starts to ask for the listing (D12).
`game-v2/data/game.json` itself is not changed in Half 2.

What the stub holds. Phase 3: one new quest (talk, talk) given by Pella; one trigger; a journal line at
`stage:the-restless-crypt:1`, which is words for a quest of the Prologue's pack. Phase 4a adds: a talk with no
condition and a place for Pella, a notice on a free cell of `brindlemere`, a light and a journal line.

#### The card

One card, written by Qwen from Claude's card folder. The folder follows the card format
(`docs/designs/card-machine/BRIEF.md:63-69`), in the form Half 1's `sprints/cards/v2-save-key/` has.

| | |
|---|---|
| Round | **V2LP**. Free (run): not in `sprints/queue.json`, `sprints/ready/`, `~/Work/localAI/bench/coding-semi/runs/` or `~/Work/localAI/bench/q1/runs/`. V2LF and V2LF2 are taken (`sprints/queue.json:1175`, `:1203`) |
| Folder | `sprints/cards/v2-later-first/` |
| Step | 927, one step. 926 is the last of V2NS (`sprints/queue.json:1600-1610`) |
| File changed | `game-v2/core/content.js` only: `_mergePacks` and its comment |
| Change 1 | A list `FIRST_TRUE = ['places', 'journal', 'locks', 'lights', 'encounters']`. In the "Other lists" branch, for a key in that list the later pack's entries go ahead of what is joined so far, in their own order. Every other list (`things`, `triggers`, `gates`, `patches`, any new key) is joined as today, the later pack last. `flags` as today |
| Change 2 | In the `talks` branch, a person's talks from the later pack go ahead of the joined ones |
| Not changed | The repeated-id errors; `start` and the plain values; the copy-before-join rule; `loadContent`. `begins` is not read |
| With three packs | The order is third, second, first: each later pack goes ahead in turn |
| Where in the file | The branches are named by their comments (`// flags: skip duplicates`, `// Other lists`, `// talks: join the lists`, `// Other objects`). Today they are at `:146-153`, `:155-164`, `:174-182`, `:185-190`. V2NS's step 924 adds two lines above them (`sprints/cards/v2-save-key/chunk-924.md`), so the card's page gives the lines as they are after V2NS |

The card folder:

| File | Holds |
|---|---|
| `00-OVERVIEW.md` | Why; the step table; "queue after V2NS has landed"; the tests; fail-then-pass; the older test it breaks and the repair; "After landing (Claude)"; the queue entry |
| `chunk-927.md` | The page, in the form of `v2-save-key/chunk-924.md`: the title, "Change `core/content.js` only", why, what to do (Change 1, Change 2, Not changed), the test line, the reference diff |
| `chunks.json` | `[{"id": "chunk-927", "file": "chunk-927.md", "feature": "engine-v2", "integration": false, "title": "core/content.js: later packs first in the first-true lists", "touches": ["core/content.js"], "test": "node plans/v2-later-first/tests/step-927.mjs"}]` |
| `sprint.json` | `{"round": "V2LP", "theme": "engine-v2", "steps": [927]}` |
| `tests/step-927.mjs` | The step test, in Node. Its checks are in Appendix B |
| `assets/P-7-road-open.json`, `assets/P-8-end.json` | Copies of kept saves 7 and 8 (the runner's build has no `tests/saves/`) |
| `assets/C1.json` | The compiled stub pack, copied from `<tmp>/out/C1.json`. It carries the compiler's marks; nothing is marked by hand |
| `later-first.diff` | The reference, written and run by Claude before the card is queued |
| `after-landing.patch` | The repair of step 868 (below) |

The queue entry, added to `sprints/queue.json` in phase 4b, with the marker file `sprints/ready/V2LP`:

```json
{"round": "V2LP", "folder": "v2-later-first", "theme": "engine-v2", "steps": [927], "needs": ["V2NS"],
 "check": "node plans/v2-later-first/tests/step-927.mjs", "cap": 90, "retries": 0, "stop_on_fail": true,
 "start_dir": "/home/moralec/Work/CinderKing/game-v2"}
```

The older test the card breaks:

| Test | Breaks because | Repair, in `after-landing.patch` |
|---|---|---|
| `sprints/cards/v2-packs/tests/step-868.mjs:31` | It expects a person's talks joined with the later pack's last: `[...P.talks[person], P.talks[person][0]]` | Expect `[P.talks[person][0], ...P.talks[person]]`, and reword the message. Nothing is retired |

Run, for Draft 3: step 868 on the scratch copy with the change gives that one failure and no other. A search of
`sprints/cards/*/tests/`, `game-v2/test/review/` and `tests/*.mjs` for a second pack finds only steps 868 and 869, and
869 joins no packs. V2NS's own patch also touches step 869, for another reason; the two patches do not touch the same
lines (guess: not run together).

**The order** (phase 4b):

1.  Phase 4a is done, and V2NS has landed with its `after-landing.patch` applied.
2.  Claude writes the card folder. On a scratch copy of `game-v2/` step 927 fails on the code as it is and passes
    with the reference. With the reference and this card's `after-landing.patch`, every landed step test and every
    review test passes.
3.  Claude adds the queue entry and the marker.
4.  The card lands. The card pipeline copies `core/content.js`, runs every landed card's step tests again, and
    commits the engine file (`sprints/v2pipe.sh:9-21`). In that run it prints one line,
    `FAIL plans/v2-packs/tests/step-868.mjs`. That one line is expected; the pipeline does not stop on it (`:15`).
5.  In the same session Claude runs `patch -p1 < sprints/cards/v2-later-first/after-landing.patch`, then step 868,
    step 927, every landed step test, the review tests, the byte gate and
    `node tests/run.mjs --v2 --game game-v2 --only story,lift`. The patched test and the card folder go into one
    commit, the next after the pipeline's.

Phase 5 does not wait for step 4. Chapter 1's wiring and phase 8 do.

### The names seam

**Pattern copied:** Tuxemon's `mods/tuxemon/mod.yaml` names the starting player and sprite. Half 1 did this for the
engine.

| Today | Becomes |
|---|---|
| `"who": "rowan"` in the emitter (about 17 lines) and the `rowan` checks in `validate` (`:2216`, `:2283`) | `Sources.hero["id"]` |
| The draft field `- rowan: <mood> \| <words>` (`:1101`, `:1155`; seven lines, all in `story/drafts/TALKS.md`: `:45`, `:63`, `:71`, `:80`, `:96`, `:117`, `:195`) | `- hero:`. The seven draft lines are edited; no player word changes. `- rowan:` then stops the compile and names the line |
| "Rowan" in the plain-words conditions (`conds.py:169-177`) | the hero's name, passed in |
| `rowan`, "Rowan" and `portraits:rowan-…` in `storytree.py` (`:50`, `:66`, `:100-151`, `:212-228`, `:419-425`, `:497`) | the hero's id, name and portrait, read from the game folder; `storytree.py` gains `--content` |
| `ASSUMED` (`:261-303`) | the sheet's `notes` (phase 3) |
| The prose of the event handlers (`:580`, `:584`, `:586`, `:621`: "Orwyn at the gate", "enter brindlemere from rowan-house") | built from the entry's own fields |
| `"cellar-"` in the cellar reader (`:833`, `:841`); the candle rack's thing id (`:1616-1659`) | the setup's `cellar.id_prefix` and `chapel.candles.id` |
| Prologue words in messages and docstrings | reworded |
| The help text at `compile.py:727` ("the CinderKing repo") | reworded |

What stays, and is the next step: the handlers that know the events `storm`, `night` and `wear-line` by name
(`:577-599`), the cellar reader and the candle reader as readers for one place each, `SIGN_WORDS` and `LONG_OK`
(`:2548-2549`). None of these words is a game word under Half 1's rule (`tests/lift.mjs`, `gameWords`), except where
`LONG_OK` or a message quotes the Prologue; such a line, if the boundary check finds one, is reworded, or gets one
line in `tests/boundary-allow.txt` that names the next step.

### The talk-box check

*   **Today.** `fit.py` models the old game's talk box. The compile reads the box's six numbers from the old build
    (`compile.py:60`), measures each talk page (`:441-448`) and each reply (`:368-374`, `emit_engine.py:988-990`), and
    `fit_check` measures things, follow-ups and scripts (`emit_engine.py:2501-2545`). A page that is too tall, or a
    reply that is too long, is a compile error.
*   **From phase 2 (RD4).** The six numbers come from `fit.DEFAULTS` (`fit.py:21`), the same six. Every "too tall"
    and "too long" verdict of the old model becomes a warning in the report, worded "by the old game's box". The
    compile no longer stops on one. The Prologue has none today (run: 0 errors), so nothing is hidden by this. Why:
    the old box is narrower than the engine's, so it would refuse Chapter 1 lines that fit the game.
*   **What stays an error:** the page limit (one screen for a sign, two for the rest; `emit_engine.py:2552-2575`). It
    counts pages; it is not a fit model. "The long-page check" that phase 2 removes is another thing: the old
    emitter's `long-page` feature test (`compile.py:438`, `:449`).
*   `fit.py`, `test_fit.py` and `golden_pages.json` stay until the stretch. The cases of `test_fit.py` that run the
    old build's `js/talkbox.js` (`tools/story/tests/helpers.py:26-27`) are deleted in phase 2.

**The stretch: the engine's own fitter, in a test** (5a). Pattern: Tuxemon, where the engine alone paginates.

*   One test, `lift.fit`, walks the compiled pack of each game: every page of every talk, reply, thing and script. It
    calls the engine's `fitPage` (`game-v2/core/textfit.js:145`) on each, with the game's own `talk.measure`
    (`<content>/data/layouts.json`). There is no side file. A page that does not fit is a failure that names its path
    in the pack and its words.
*   When it passes, `fit.py`, `test_fit.py`, `golden_pages.json` and the warnings of phase 2 go.
*   The fit check never changes the pack.

### The schema file

**Pattern copied:** Solarus's `EntityData.cpp`: one table that says, for each kind of entity, its fields and which are
needed. **A partial copy**, said plainly: in Solarus the loader reads the same table. Here, in Half 2, the compiler
and the data checker read it and the engine keeps its own lists (`effects.js:8`, the handlers of `game-v2/main.js`,
`story.js:353`, `tiled.js:74-112`, `cond.js`). Nothing in Half 2 holds the engine to the file. That is item 1 of the
next step. The Tuxemon study warns against checking at start-up on a handheld (tuxemon.md:667-670); a lookup is not a
check, and Solarus does check at load (solarus.md:492).

`game-v2/core/schema.json`, found from the tools' own folder (`tools/story/../../game-v2/core/schema.json`) and, by
the data checker, from the engine folder it already knows. One path; the compile stops if the file is missing.

```json
{
  "schema": 1,
  "commands": {
    "say":      { "needs": ["say"],          "may": ["who", "mood"] },
    "quest":    { "needs": ["quest", "to"],  "may": [] },
    "give":     { "needs": ["give"],         "may": ["gold", "xp", "line"] },
    "set-flag": { "needs": ["set-flag"],     "may": [] }
  },
  "conditions": ["flag", "done", "active", "stage", "chapter", "not", "has", "used", "armed", "gold", "hurt"],
  "triggers":   ["enter", "wear", "win", "level", "hurt"],
  "objects":    ["door", "exit", "block", "zone", "spot", "counter"],
  "pages":      ["shop", "book", "loot"]
}
```

| Part | Holds | Written from | Read by |
|---|---|---|---|
| `commands` | each of the 24 verbs, with its needed and its optional fields | `CMD_FIELDS` (`emit_engine.py:2128-2137`) | the compiler |
| `conditions` | the condition forms | `VOCAB_DEFAULT` (`:36-43`) | the compiler |
| `triggers` | the trigger kinds | the same | the compiler |
| `objects` | the map object kinds, with `counter`, which Python lacks today | the same; `data-check.mjs:42` | the compiler, the data checker |
| `pages` | `shop`, `book`, `loot` | `VOCAB_DEFAULT` | the compiler |

*   **`scene` is not a verb.** The engine's handler table has a key `scene` (`game-v2/main.js:162`), but it is the
    helper that `run` calls (`game-v2/systems/runner.js:55`). A script says `{"run": "<scene id>"}`. `commands` has
    `run` and no `scene`.
*   **Who reads it.** `load_schema` replaces `load_vocab` (`emit_engine.py:316`). `VOCAB_DEFAULT` and `CMD_FIELDS` go.
    The data checker reads `objects` and its own `MAP_OBJECTS` (`data-check.mjs:42`) goes. Its other lists stay:
    `FILES`, `VERSIONED`, `OPTIONAL_FILES`, `SRD`, `PACK_KEYS` (`:33-39`), `ABILITIES` and `FACINGS` (`:40-41`).
    Python's `PACK_KEYS` and the field sets in `validate` stay too.
*   **Not in it, because they are the game's:** sounds and loops (`<content>/data/audio.json`), overlays
    (`<content>/data/overlays.json`), moods (`cast.json`). The Python sets (`emit_engine.py:46-47`, `compile.py:61`)
    go in phase 3. The two data files hold the same ids as the Python sets today (run).
*   **The pack's own `"vocab": 1`** (`emit_engine.py:717`) stays as it is written. It is in `P.json`.
*   **The rule for the engine** is the one `validate` already applies: a command, condition, trigger or page that is
    not in the file is an error that says "needs an engine change" (`:2193`, `:2243`).
*   **The test** is Python, in `test_schema.py`: with one verb taken out of a scratch copy of the file, a compile that
    uses the verb fails and names it; with the file moved away, the compile stops and names the path.

### Kinds

**Pattern copied:** Tuxemon's NPC `template`: a placed thing names a set of shared values. `$hero` and the loot
entry's shape have no outside pattern (see "Patterns at a glance").

One file per game: `<root>/story/kinds.json`.

```json
{
  "kinds": 1,
  "list": {
    "empty":  { "who": "$hero", "mood": "calm", "once": true },
    "locked": { "who": "$hero", "mood": "calm", "once": true },
    "chest":  { "who": "$hero", "mood": "calm", "sprite": "containers:box", "solid": true, "loot": true }
  }
}
```

CinderKing's file holds `empty` and `locked`. The sample game's holds `chest` only.

| Field | Type | Meaning |
|---|---|---|
| `who` | `"$hero"` or a person id | who says the entry's line. `"$hero"` becomes the game's hero id at compile time. Needed when the kind has `once` or `loot` |
| `mood` | a mood | default calm |
| `once` | true or false | said once, then the thing is used |
| `sprite` | `folder:name` | the thing's picture |
| `solid` | true or false | the thing blocks the way |
| `loot` | true or false | the thing opens the loot screen |

Rules:

*   **Where a thing kind is named.** In a containers draft, the entry's `kind:` line, which `CONTAINERS.md` already
    has (`:16`, `:25`). Nowhere else in Half 2.
*   **An entry's own value wins.** The kind's value is used unless the entry gives its own.
*   **Unknown kind.** The compile stops and names the file and the section.
*   **A containers entry with `once`** is written as today (`emit_engine.py:1596-1597`): `show: [not:used:<id>]`, one
    `says` entry with `once` and one `say` by `who`.
*   **A containers entry with `loot`** must have `title:` and may have `items:`. It is written in the shape the
    cellar's rack has today (`:855-859`): one `says` entry, `when: [not:used:<id>]`, whose `do` is the look (said
    once, flag `searched-<id>`), then `open: loot` with the id, title and items.

### The sample game's sources

**Pattern copied:** Solarus's testing quest: a small game that exists to be tested, kept in the repository.

`tools/story/tests/sample-game/story/` (Q7). It grows over three phases, and it replaces Draft 3's fixture game: the
unit tests run on it and on `game-v2/data` (the review's D6).

| Phase | File | Holds |
|---|---|---|
| 2 | `quests.json` | `sample-errand`: `"pack": "S"`, talk `keeper-wren`, fetch, talk `keeper-wren`; reward 20 XP, 5 gold |
| 2 | `titles.json`, `flags.json` | as CinderKing's, for the sample |
| 3 | `sheets/S.json`, `SAMPLE-SCRIPT.md` | version 3, one scene, no `staging` yet; the keeper's lines |
| 5 | `sheets/S.json` | gains a `start` line said by the hero |
| 7 | `sheets/S.json` | gains its full `staging`: the title, the start (the errand turned on), Keeper Wren's place, the encounters, `containers`. `quests.json` gains `pays_gold` and the fetch step's `find` |
| 7 | `drafts/YARD.md`, `kinds.json` | a containers draft: the chest, `kind: chest`; the kind `chest` |

Half 1's hand-written `game-v2/test/sample-game/data/story/S.json` was not made by these rules. With `emptied:` and
`takes` cut (RD1), the compiled pack differs from it in four known ways. D5 applies: the author sees the diff.

| Hand-written today (run) | Compiled |
|---|---|
| The keeper's first talk turns the errand on | The setup's `start` turns it on; her stage-0 talk moves it on, as Orwyn's does |
| The parcel is an item in the chest; emptying the chest moves the errand on | The parcel is a fetch thing on a new spot, `sample-yard#parcel`, picked up with A. The chest is a plain loot chest with one item of the sample's rule items, and does not move the errand |
| The keeper takes the parcel from the bag | Nothing is taken |
| The chest has a second entry, "Empty now." | A loot container has one entry |

So two data files of Half 1's sample game change in phase 7: `S.json` is replaced by the compiled pack, and
`data/maps/sample-yard.tmj` gains one spot object, `parcel`. And Half 1's play-through `lift.sample.play`
(`tests/lift.mjs:204-258`) changes in two of its seven steps: step 5 also presses A on the parcel, and step 6 no
longer asks that the bag has lost the chest's item. It stays seven steps and is the judge.

### The boundary check on the compiler

**Pattern copied:** none. Ours share `game-v2/` (Half 1's N3), and the check, built in Half 1, guards the line.

Half 1's rule and code (`tests/lift.mjs`: `gameWords`, `blankComments`, `findWords`, `applyAllow`) with a third
comment form for Python. A `#` to the end of the line is blanked, and so is a docstring: a string that is the first
statement of a module, class or function. They are found in the same single pass that finds strings, as
`blankComments` does for JavaScript, so a `#` inside a string is not taken for a comment. Every other string is
searched.

*   **Files read:** `tools/story/*.py`; from phase 6 also `game-v2/core/schema.json`.
*   **Files not read:** `tools/story/tests/`, `tools/story/out/`.
*   **Words:** CinderKing's and the sample game's, as Half 1 collects them.
*   **Allow-list:** `tests/boundary-allow.txt`. No line is expected for the compiler; see "The names seam" for the
    one case that may need one.

### Guards

| Guard | Catches | Runs |
|---|---|---|
| The byte gate | any change to the Prologue's pack or items | at every commit; in the suite as `lift.compiler.gate` |
| The byte gate with no old build (`HOME` set to an empty folder, `CK96A_BUILD` to a folder that is not there) | a read outside the repository | from phase 2 |
| The compiler's unit tests | a broken check | at every commit; in the suite as `lift.compiler.unit` |
| The staging comparison | a slip in the one move | once, in phase 3 |
| The id checks | a missing or repeated id | every compile, from phase 1 |
| The lost-id check | an id a kept save holds that the packs lost | every compile, from phase 1 |
| The compile's stops for a later pack | a `start`, a gate on an earlier map, a thing on a taken cell, a repeated key or id, no listing, no `begins` | every compile, from phase 4a |
| The data checker's two `begins` checks | a `begins` in the wrong place; a flag nobody sets | the suite, from phase 4a (`lift.chapters.data`) |
| The kept saves (Half 1, `lift.saves.*`) | an item, quest or map a save holds that the game lost | the suite |
| `lift.chapters.saves`, `lift.chapters.play` | a later chapter that breaks a kept save or leaks into the Prologue | the suite, from phase 4a |
| Step 927 | a hand-over that does not happen; a list reordered that should not be | the card pipeline, from phase 4b |
| The play-through (`story.play.P`) | a pack that compiles and does not play | phases 3, 4b and 8 |
| The boundary check | a game name in the compiler or the schema file | the suite, from phase 5 (`lift.boundary.compiler`) |
| `test_schema.py` | a verb the schema file lost | the unit tests, from phase 6 |
| `lift.sample.compile`, `lift.sample.play` | a sample pack that drifts from its sources, or does not play | the suite, from phase 7 |

## Risks and Mitigations

| Risk | How it is handled | Caught by |
|---|---|---|
| **The time box.** The plan counts 6.25 sessions. Half 2 has 7 if Half 1 takes 3, and 6 if it takes 4 | The margin is 0.75 sessions in the first case. In the second the plan is 0.25 over, and phase 7 is what gives. Chapter 1's needs are the first 3.75 sessions. Every phase ends at a commit that can be merged. The kill point and the fall-off order are in "Phases at a glance" | the phase table |
| A later chapter's entry is live in the Prologue | The mark goes on every entry the table names. The mark function is unit-tested on a hand-made pack with one entry of every list. The Prologue play-through and the kept saves run with the stub listed | `begins.every`; `lift.chapters.play`; `lift.chapters.saves` |
| The card changes which entry wins in the Prologue | With one pack the join does nothing. The step test checks the one-pack case on both games; the play-through runs after the card lands | step 927 `one-pack`; `story.play.P` |
| The card reorders a list that is not first-true | It names five lists and `talks`; every other list is joined as today, and the step test checks four of them by name | step 927 `lists.kept`, `gate.to` |
| The card waits on Half 1's V2NS (same file) | Phase 4a does not wait, and neither does phase 5. Only Chapter 1's wiring and phase 8 wait | the order in "The card" |
| Step 868 fails between the card's landing and its patch | One expected line in the pipeline's output; the patch is applied in the same session | "The card", steps 4 and 5 |
| A later chapter needs a gate on an old map, or new words for an old thing | The compile stops with the reason and the workaround (RD7). OQ1 names the card for the second | `begins.gate`; `begins.cell` |
| The player reaches a later chapter's map before its flag is set | Not proven by the compiler. For Chapter 1 the only way in sets the flag first | the play-through, at wiring |
| A door added to an old map opens onto an empty room | Not checked. Claude writes the sheets and the map requests, and adds no door for a later chapter before that chapter is wired | review of the chapter's map change |
| Chapter 1's first compile changes `P.json` | Known now: the two east-road entries of OQ2. Not in Half 2 | the byte gate, at wiring |
| The shorter lists (five people, not 53) make a Prologue check fail | The name is added to the game's data. The pack cannot change | the byte gate, phase 2 |
| The one move of `STAGING` hides a slip | A test compares the JSON with the Python dict before the dict is deleted | the staging comparison; the byte gate |
| A draft edit (`- id:`, `- hero:`, `- attach:`) changes a player word | Each edit is a line the player never reads | the byte gate |
| The lost-id check stops a compile for an id that is meant to go | The message names the save. The author decides; the kept save is made again with `--save-at` | `ids.lost` |
| Old-box warnings pile up in Chapter 1's report and hide real ones | They carry the words "by the old game's box" and sit in their own part of the report. The stretch removes them | the report |
| Half 1's files change under this design | The table "What each phase needs from Half 1" says which, row by row. The edits add lines | that table |
| The compiled sample pack plays differently from the hand-written one | D5: the author sees the diff; the four differences are known; two steps of the play-through change | `lift.sample.play` |
| The engine and the schema file drift apart | Not guarded in Half 2, and said so. A card that adds a verb edits both by hand. The next step ends it | — |
| The old emitter is needed again | It is on `prologue-frozen`, with its tests | — |
| The Prologue's sheet grows (`STAGING` is about 190 lines of Python) | It is one file already read by one tool. No mitigation | — |

## Alternatives Considered

The letters are local to this document.

### Alternative A: in place, key by key (Pieces 2 and 3 as approved)

Each `STAGING` key moves on its own step, and each reader moves onto one shared reader. Lowest risk per step.
Rejected (Q3): 11 to 13 sessions (guess), and "any chapter" comes last, so Chapter 1 waits longest.

### Alternative B: a new emitter beside the old one

A clean emitter from a new schema, with the Prologue's pack as its golden test. Rejected: 10 to 14 sessions (guess);
nothing can be merged until it matches 136,721 bytes; the old emitter holds the author's dated decisions as code.

### Alternative C: the narrow cut

Stop after phase 4b. About 3.75 sessions. Not rejected: it is what the kill point leaves at worst. Not the plan,
because the compiler would still name the hero and G7 and G8 would fail.

### Alternative D: copy the old build into the repository

Put the old build's `world.json` and `journal.json` under `tools/story/` and keep reading them. Rejected: 25 quests and
53 people of the old game would sit in the repository as a hidden second source, a new quest would still be refused,
and the sample game would need a fake old build.

### Alternative E: a second page fitter, in Python

`fit.py` mirrors `game-v2/core/textfit.js` and is held to it by golden pages. Decided on 30 Nov (Q5). Rejected on
1 Dec (5a): two models of one talk box to keep in step, and neither North Star does it.

### Alternative F: one story number, "at least chapter N"

The save holds a chapter number; the mark is "chapter at least N". It is what both studies ask for (a declared
progress value), and it is RPG Maker's page condition on a variable (from memory). The save knows its chapter.
Rejected (1a, kept by RD5): three engine cards, one landed step test rewritten
(`sprints/cards/v2-chapter/tests/step-869.mjs`), and something must set the number, where the flag is already set by
the Prologue.

### Alternative G: Draft 2's mark, "exactly this chapter"

`chapter:<id>` on entries without a condition, with the cover setting the save's chapter. Rejected (1a): two cards; a
guess rule for which entries to mark; a side quest still open in the next chapter loses its talks; and showing the
cover would set the save's chapter.

### Alternative H: switch the earlier chapter's entries off

Mark the Prologue's entries "not after Chapter 1 begins". It is what Tuxemon's two signs do. Rejected (2a): `P.json`
would change.

### Alternative I: a word list with drift tests

`vocab.json` as bare words, with the verbs' fields kept in Python and two tests to hold three copies together
(Draft 2, Q8). Rejected (3a): the copies remain.

### Alternative J: the engine reads `begins` and marks at load

Rejected: the engine gains a rule the content can already say, and the pack on disk would no longer be what the engine
runs.

### Alternative K: Draft 3 as written

All of it: 9.0 sessions and about a session of design work to close the review's findings. Rejected (RD1): it does not
fit the time box, and about 27 of the review's 76 Blockers and Majors were against features off Chapter 1's path.

### Alternative L: quests declared in the sheets (Q9)

Each quest in the sheet of the chapter where it starts; every compile reads all sheets. Rejected (RD6): it has no
precedent, it needs a stop for a quest declared twice, and it leaves open which pack writes a quest that spans two
chapters.

## Non-Functional Requirements

*   **Speed.** A Prologue compile takes 0.5 seconds today (run). The lost-id check reads eight small files more.
*   **Reach.** The compile opens files under `--root`, `--content`, `--maps`, `--saves` and the tools' own folder only.
*   **No new dependency.** Python's standard library, as today. Node only in tests.
*   **Security.** The compiler reads local files and writes into `--out`. It runs no content.

## After merge 2: the next step

The author, 1 Dec: "We can make the smaller scope first - test and then do another refactor. So we don't change all at
once." So a second refactor is planned. It gets its own design, its own handheld test and its own merge. It holds the
pieces this design puts off that bring the project closer to Solarus and Tuxemon. None of them needs Half 2's shape
undone: each adds to it.

| # | What | Pattern | Sessions (guess) | Why Half 2 does not have to be undone |
|---|---|---|---|---|
| 1 | The engine reads the schema file itself: the loader's, the map reader's and the runner's lists come from `schema.json`, and the schema gains the pack's keys, an entry's fields and the data files | Solarus `EntityData.cpp`, read by the loader too | 1 to 1.5; one or two cards | The file and its five parts stay. Parts are added, and the engine's own lists are replaced by a lookup |
| 2 | Reusable behaviours, expanded at build time, for searches and item spots; with them the event types, the `drafts` list, the thing kind `sign` | Tuxemon's behaviours (`expand_behavior`), expanded in the compiler as the study advises | 1 | The cellar and candle readers become the first two behaviours. Their place names are already in the setup (phase 5), so only the readers change, under the byte gate |
| 3 | The sample game's second chapter, compiled and played: the hand-over proven on a second game, in the browser | Solarus's testing quest keeps its test maps | 0.5 to 0.75 | The sample's sources and `lift.sample.compile` exist (phase 7). A sheet, a draft and one `packs` line are added |
| 4 | A condition on exits, in place of the interim blocking thing | Tuxemon's teleport condition; Solarus's door `opening_condition` | 0.5; one card | Gates gain one optional field. The blocking things already written keep working, and the compile's stop becomes a mark |
| 5 | CinderKing's data in its own folder, apart from the engine (answer 7a) | Both North Stars keep engine and game in separate folders | 0.5 to 1 | `--content` and `tools/build.mjs --content` already take any folder. It is renames and paths |

About 3.5 to 4.75 sessions in all (guess). The order and the cut are for that design.

## Future Improvements

Each with what brings it back. The five items above are not repeated.

*   **A save upgrader for renamed ids**, in `store.js`, on a card, as Tuxemon's `save_upgrader.py`. Back when the
    author wants to rename an id that a kept save holds, and not lose it.
*   **A manifest of every id**, to catch a lost id that no kept save holds. Back when a chapter is in players' hands
    and its kept saves no longer cover it.
*   **`emptied:` on a container, and `takes` on a quest step.** Back when a chapter needs a container that moves a
    quest, or a person who takes a quest item at a step.
*   **The step type `free`.** Back when a quest has a step that only another entry moves on.
*   **The page fit by the engine's fitter**, if the stretch is not reached. Back before Chapter 1's words are frozen.
*   **The browser takeover checks** (the hint arrow, the light, the journal page). Back when the hook shows them; the
    hook additions are engine cards.
*   **New words for an old thing** (OQ1, option b). Back when a chapter must change what an old sign says.
*   **The chapter on the save screen**, worked out from the flags: the last pack of `game.json` whose `begins` flag
    the save holds; with none, the first pack. Back when a save screen shows the chapter (answer 1a).
*   **The same "read and never set" check for every flag**, not only `begins`.
*   **"No two packs name the same `begins` flag"**, in the data checker. Back with the third pack.
*   **Removing the unused condition form `chapter:<id>`** (`game-v2/core/cond.js:115-117`), with step 869.
*   **A text-by-id file**, as a new pack version with its own design, if a second language is wanted (answer 6a).
*   **The shared drafts reader**, one reader at a time, when a chapter touches one.
*   **Ids for scenes and events**, so that a `ref` goes by id (D3).
*   **Piece 5**, the play report.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

A row marked (Claude) is the compiler, a test, data or a document. A row marked (card) is engine code, written by
Qwen. There is one card, in phase 4b.

The "Why" column names a Problem (P1 to P9), a Goal (G5 to G12), a decision (Q, RD or D, as in "Decisions"), or an
earlier review item: RR1 to RR8 are the eight Half 2 items of Half 1's readiness re-review, glossed in "Where the
earlier review items are answered".

**The byte gate holds at every commit.** Rows that cannot pass it alone are one commit; each phase says which. Each
phase names its pattern; the evidence is in the Technical Plan.

### What each phase needs from Half 1

One branch per step (the author, 1 Dec: "all rewrites go into a different branch"). Half 2 is built on its own branch,
`compiler-any-game`, made from `engine-rework` (Half 1) and brought up to date from `main` after merge 1. It merges into
`main` only after its own handheld test and the author's go; if it fails, the branch is dropped and `main` is untouched.
The next step after merge 2 gets its own branch from `main` the same way. Nothing is pushed without the author's go. Where
a row edits a file Half 1 made, it adds lines and the row says so.

| Phase | Reads from Half 1 | Edits of Half 1's files | Waits for |
|---|---|---|---|
| 0 | how `tests/lift.mjs` registers a test | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` | nothing: Phase 1.0 is committed |
| 1 | `tests/saves/` | none | nothing |
| 2 | the sample game folder | none | nothing |
| 3 | the sample game folder | none | nothing |
| 4a | `game-v2/test/data-check.mjs`; `tests/saves/`; `tests/play.mjs` | `data-check.mjs`, `tests/lift.mjs`, `tests/play.mjs`, `tests/v2-status.json`, `tests/README.md`, `docs/designs/engine-rework/mechanics.md` | nothing |
| 4b | `game-v2/core/content.js` as V2NS leaves it | `content.js` (the card); `sprints/cards/v2-packs/tests/step-868.mjs` | V2NS landed, its `after-landing.patch` applied |
| 5 | the boundary functions in `tests/lift.mjs`; `hero.id` in `cast.json` | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` | nothing |
| 6 | `data-check.mjs` | `data-check.mjs` | nothing |
| 7 | the sample game folder; `lift.sample.play` | the sample's `S.json` and `sample-yard.tmj`; `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` | `lift.sample.play` itself says WAIT until `tools/build.mjs` exists (`tests/lift.mjs:205`), so D5's judge runs only after Half 1's Phase 1.2 |
| 8 | Half 1's handheld steps, `tools/build.mjs` | none | merge 1; phase 4b landed |

### The suite ids this design adds

Each is added to `tests/v2-status.json` with status `new`, and described in `tests/README.md`, by the row that adds
the test. No id is added without its line there.

| Id | Added by row | Says WAIT while |
|---|---|---|
| `lift.compiler.gate` | 0.2, 0.3 | the old build is not on the machine (phases 0 and 1 only; row 2.9 removes it) |
| `lift.compiler.unit` | 0.2, 0.3 | never |
| `lift.chapters.saves` | 4a.8 | never |
| `lift.chapters.play` | 4a.8 | never |
| `lift.chapters.data` | 4a.8 | never |
| `lift.boundary.compiler` | 5.6 | never |
| `lift.sample.compile` | 7.7 | never |
| `lift.fit` | S.1 (stretch) | never |

### Phase 0. The byte gate

*Pattern:* none. The byte gate is the author's rule.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 0.1 | `tools/story/tests/test_gate.py` | (Claude) | Create the byte gate as a unit test. It runs `python3 tools/story/compile.py P --emit engine --out <tmp>` as a subprocess and compares `<tmp>/P.json` and `<tmp>/items.P.json` with the two committed files. It is skipped while the old build is missing (`helpers.have_build`) | G5 |
| 0.2 | `tests/lift.mjs` (Half 1's; adds lines) | (Claude) | Add `lift.compiler.gate`, which runs `python3 -m unittest test_gate` in `tools/story/tests/` and calls `suite.wait` when the run reports the skip; and `lift.compiler.unit`, which runs `python3 -m unittest` there | G5 |
| 0.3 | `tests/v2-status.json`, `tests/README.md` (Half 1's; add lines) | (Claude) | Add the two test ids of row 0.2 | G5 |

### Phase 1. Fixed ids

*Pattern:* Tuxemon's written `slug`; Solarus's written names. The lost-id check has no pattern.

Rows 1.1 to 1.4 are one commit.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 1.1 | `story/drafts/FOLLOW-UPS.md` | (Claude) | Add an `- id:` line with today's whole id to each of the eight sections; say so in the file's head | P4, G10 |
| 1.2 | `story/drafts/KEEPSAKES.md` | (Claude) | Add the column `id` with today's four slugs | P4, G10 |
| 1.3 | `story/drafts/TALKS.md` | (Claude) | In the one `## mark` section (`:27-30`), replace `- ask:` with `- attach:` and the two reply ids; describe `- attach:` in the file's head | P4, D19 |
| 1.4 | `tools/story/emit_engine.py` | (Claude) | Take the written ids in `follow_up` (`:958`) and `keepsake_rows` (`:1396`); find the replies of `- attach:` by id in `deeper` (`:1086-1090`); remove the two slug lines (`:980-981`, `:1417`); add the missing-id and repeated-id stops | P4, G10 |
| 1.5 | `tools/story/compile.py` | (Claude) | Add `--saves` and the lost-id check | G10, RD3, D15 |
| 1.6 | `tools/story/conds.py` | (Claude) | Accept `.` in an id | G10 |
| 1.7 | `tools/story/tests/test_ids.py` | (Claude) | Create the id tests | G10 |
| 1.8 | `PROVENANCE.md` | (Claude) | Add a row for the three draft edits | Q6 |

### Phase 2. No old build

*Pattern:* Solarus "the folder is the game"; Tuxemon's cross-reference checks; Tuxemon's mission table.

Rows 2.1 to 2.9 are one commit: the compile cannot pass the byte gate with half of them.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 2.1 | `story/drafts/FROM-THE-OLD-GAME.md` | (Claude) | Create it with the fourteen strings, marked approved 30 Nov, each under a heading that says where it came from | P1, RR2 |
| 2.2 | `story/quests.json` | (Claude) | Create it with the four declarations: what the old build gave, and `kind`, `chapter`, `pack` | P1, P2, RR3, RD6 |
| 2.3 | `story/sheets/P.json` | (Claude) | Set `"sheet": 3`. Replace the five `{"kept": true}` with the plain strings, which are quotes of the new draft. In `quotable`, replace the two outside paths with `story/drafts/FROM-THE-OLD-GAME.md` | P1, RR2 |
| 2.4 | `tools/story/sources.py` | (Claude) | Create the `Sources` class | P1, RR2 |
| 2.5 | `tools/story/sheet.py` | (Claude) | Accept versions 2 and 3. Add the check of `story/quests.json` against the two tables of "The quest declarations" | RR3 |
| 2.6 | `tools/story/compile.py` | (Claude) | Build `Sources` in place of `Build`. Add `--content`. Make `engine` the default of `--emit`; stop on `--emit phaser` and `--build`; remove `--books` and `--owned`. Stop on a `quotable` path outside `--root`. Remove `write_outputs` (`:586`), `needs_code` (`:491`), the `use()` calls (`:80`), the old emitter's `long-page` test (`:438`, `:449`) and the refusal of new quests (`:189`). Read the six numbers from `fit.DEFAULTS`. Turn the fit failures (`:445-447`, `:368-374`) into warnings | P1, P2, P7, RR2, RR7, RD4 |
| 2.7 | `tools/story/emit_engine.py` | (Claude) | Change `emit`, `fit_check`, `context_for` and `report` to `Sources`. Read `kind` and `chapter` from the declaration; delete `STAGING`'s key `quests`. Write a quest's record only into its own pack. Define `DELETE` here (it is imported from the old emitter, `:27`). Remove the "kept" lists and the report's "Old build" line. Turn the fit failures (`:988-990`, `:2501-2545`) into warnings | P1, RR2, D16, RD4 |
| 2.8 | `tools/story/emit_phaser.py`, `tools/story/capabilities.json`; `tools/story/conds.py` | (Claude) | Delete the two files. In `conds.py`, remove `feature` (`:63`) and the line of the docstring about it (`:6`), which nothing calls any more | Q2, RR7 |
| 2.9 | `tools/story/tests/helpers.py`, `tools/story/tests/test_gate.py`, `tests/lift.mjs` | (Claude) | In `helpers.py`, remove the old-build paths and the harness that runs the old build's `js/talkbox.js` (`:14-27` and below); add the paths of `game-v2` and of the sample game. Remove the skip of row 0.1 and the wait of row 0.2. The byte gate's subprocess now runs with `HOME` set to an empty folder | RR2 |
| 2.10 | `tools/story/tests/test_compile.py`, `tools/story/tests/test_emit_engine.py`, `tools/story/tests/test_quote.py`, `tools/story/tests/test_fit.py` | (Claude) | Re-base on `Sources` over `game-v2/data` and over the sample game; remove the old emitter's cases and the cases that run `js/talkbox.js` | RR2 |
| 2.11 | `tools/story/tests/test_proof.py`, `tools/story/tests/data/P-proof.json`, `tools/story/tests/data/PROLOGUE-SCRIPT-proof.md` | (Claude) | Delete: they test the old emitter's output | Q2 |
| 2.12 | `tools/story/tests/sample-game/story/quests.json`, `titles.json`, `flags.json` | (Claude) | Create the sample's first three source files | Q7 |
| 2.13 | `tools/story/tests/test_sources.py` | (Claude) | Create the tests of `Sources` and of the quest declarations | RR2, RR3 |
| 2.14 | `PROVENANCE.md` | (Claude) | Add a row for the new draft | Q6 |
| 2.15 | `docs/designs/script-compiler/DESIGN.md` | (Claude) | Add one line at the top: the old emitter was retired, and where it lives | Q2 |

### Phase 3. Any chapter

*Pattern:* the Tuxemon study, logic in the story source; Solarus, placed things as data.

Rows 3.1 to 3.4 are one commit.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 3.1 | `story/sheets/P.json`, `story/quests.json` | (Claude) | Add `staging` and `notes` to the sheet. Fold `pays_gold`, `finds` and `defeats` into the declarations as `pays_gold`, `find` and `fight` | P3, RR3 |
| 3.2 | `tools/story/tests/test_staging_move.py` | (Claude) | Create the comparison of the new `staging` with the Python dict. Run it | G5 |
| 3.3 | `tools/story/sheet.py` | (Claude) | Check `staging` against the key table: an unknown key is an error; a `ref` and a `quest-of` have the fields given there. Check that `notes` is a list of strings | RR3 |
| 3.4 | `tools/story/emit_engine.py`, `tools/story/tests/test_staging_move.py` | (Claude) | Read the setup from the sheet; a sheet with none gets an empty setup. Read `find`, `fight` and `pays_gold` from the declared steps. Delete `STAGING`, `ASSUMED`, and the classes `Ref` and `QuestOn` as things written in Python (the sheet's `ref` and `quest-of` are read into the same two classes). Delete the test of row 3.2 | P3, RR1 |
| 3.5 | `tools/story/emit_engine.py`, `tools/story/compile.py` | (Claude) | Read sounds, loops, overlays and moods from `Sources`; delete `AUDIO`, `OVERLAYS` (`:46-47`) and the moods at `compile.py:61`. Pass `--root` and `--content` to the emitter and the story tree | P6, RR8 |
| 3.6 | `tools/story/emit_engine.py` | (Claude) | `load_maps` (`:320-352`): read `.tmj` files from the `--maps` folders and then from `<content>/data/maps/`; the installed one wins, as today. Remove the read of `<root>/tools/maps/places/` (D18): all eight of its maps have an installed `.tmj`, which already replaces them (run). Replace every other written `game-v2` path with `--content`; `dev/book-pics/` (`:1874`) is looked for under `<content>` and may be absent | RR8, D18 |
| 3.7 | `tools/story/tests/data/stub-c1/`, `tools/story/tests/stub.py` | (Claude) | Create the stub's kept files and the helper, as "How the stub Chapter 1 is compiled" says | G6, P2 |
| 3.8 | `tools/story/tests/sample-game/story/sheets/S.json`, `SAMPLE-SCRIPT.md` | (Claude) | Create the sample's sheet, with no `staging`, and its script | G6, Q7 |
| 3.9 | `tools/story/tests/test_any_chapter.py` | (Claude) | Create the tests of the stub chapter and of the sample's sheet | G6 |
| 3.10 | `tools/story/README.md` | (Claude) | Create it: the options, the sheet's two new parts, the quest declarations, how to add a chapter, how to install a pack | G6 |

### Phase 4a. Chapters hand over: the compiler

*Pattern:* Solarus `b905`, listed; a build-time macro after Tuxemon's `expand_behavior`.

Rows 4a.1 to 4a.3 are one commit.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 4a.1 | `tools/story/sources.py` | (Claude) | Add `.packs` and `.earlier` | P9, G11 |
| 4a.2 | `tools/story/emit_engine.py` | (Claude) | Stop on a chapter that is not listed, with the line to add. For a later pack: stop when it has no `begins`, or the flag is not in `story/flags.json`. Add the mark function and call it as "The mark" says; add the flag to the pack's `flags` | P9, G11, D7, D9, D12 |
| 4a.3 | `tools/story/emit_engine.py` | (Claude) | The stops for a later pack: a `start`; a gate on a map an earlier pack uses, with the workaround in the message; a thing on a cell an earlier pack's thing is on; a key of `scenes`, `quests`, `texts` or `doors`, or the `id` of any list entry, that an earlier pack has | P9, G11, D10, D11 |
| 4a.4 | `tools/story/tests/data/stub-c1/` | (Claude) | Add to the stub: a talk with no condition and a place for Pella, the notice draft and its thing on a free cell of `brindlemere`, a light, a journal line | G11 |
| 4a.5 | `tools/story/tests/test_begins.py` | (Claude) | Create the tests of the mark and the stops. The mark function is also tested on a hand-made pack with one entry of every list, a lock, an encounter and a patch among them | G11 |
| 4a.6 | `game-v2/test/data-check.mjs` (Half 1's; adds lines) | (Claude) | Add the two `begins` checks of "The data checker's part" | G11 |
| 4a.7 | `tests/play.mjs` (adds an export) | (Claude) | Export the body of `story.play.P` (`:39`) as a function that takes a session and its data, so that a second test can run it. `story.play.P` calls the same function | G11 |
| 4a.8 | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` (Half 1's; add lines) | (Claude) | Add three tests and their ids. `lift.chapters.saves`: build the stub tree with `stub.py`; load the content from it with the engine's own loader; each kept save reads with nothing dropped. `lift.chapters.play`: start a session on `game-v2` with the tree's `data/game.json` and `data/story/C1.json` served over the folder's own (`tests/lib/harness.mjs:27-31`, `:227`, the `overlay`), and run the Prologue play-through. `lift.chapters.data`: the data checker passes on the tree's content, and fails naming the row with each of four breaks | G11 |
| 4a.9 | `docs/designs/engine-rework/mechanics.md` | (Claude) | Change the row "A chapter begins" (`:12`): a listed flag begins it | G11 |
| 4a.10 | `tools/story/README.md` | (Claude) | Add: how a chapter is listed, what `begins` does, the stops and what to do at each, the interim way to close a road | G11, RD7 |

`game-v2/data/game.json` is not changed in Half 2. Chapter 1's pack is listed when Chapter 1 is wired.

### Phase 4b. Chapters hand over: the card

*Pattern:* RPG Maker: of the pages whose conditions hold, the highest-numbered is used.

The order of these rows is the five steps of "The card".

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 4b.1 | `sprints/cards/v2-later-first/` | (Claude) | Write the card folder, file by file as the table in "The card" lists. Run the reference against every landed step test and review test | P9, G11 |
| 4b.2 | `sprints/queue.json`, `sprints/ready/V2LP` | (Claude) | Add the queue entry and the marker, after V2NS has landed | G11 |
| 4b.3 | `game-v2/core/content.js` | (card) | `_mergePacks`: later packs first in the six first-true lists | P9, G11, D8 |
| 4b.4 | `sprints/cards/v2-packs/tests/step-868.mjs` | (Claude) | Apply `after-landing.patch` in the session the card lands; run the checks of step 5 of "The card"; commit | G5 |

### Phase 5. Names out

*Pattern:* Tuxemon `mod.yaml` names the starting player.

Rows 5.1 to 5.3 are one commit.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 5.1 | `tools/story/emit_engine.py` | (Claude) | Replace the hero's id with `Sources.hero`. Read `- hero:`; stop on `- rowan:`. Read `cellar.id_prefix` and `chapel.candles.id`. Build the handlers' report sentences from the entry's fields. Reword the Prologue's words in messages and docstrings | P5, G7, RR1 |
| 5.2 | `story/sheets/P.json` | (Claude) | Add `id_prefix` to `cellar` and `id` to `chapel.candles`; remove `who` from `thoughts` | P5 |
| 5.3 | `story/drafts/TALKS.md` | (Claude) | Rename the seven `- rowan:` fields to `- hero:` | P5 |
| 5.4 | `tools/story/conds.py`, `tools/story/storytree.py`, `tools/story/compile.py` | (Claude) | Take the hero's id, name and portrait from the game folder; `storytree.py` gains `--content`; reword the help text | P5, G7 |
| 5.5 | `tools/story/tests/sample-game/story/sheets/S.json` | (Claude) | Add a `start` line said by the hero | G7 |
| 5.6 | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` (Half 1's; add lines) | (Claude) | Add the Python comment form to `blankComments`, and the test `lift.boundary.compiler` with its id | G7 |
| 5.7 | `tools/story/tests/test_names.py` | (Claude) | Create the tests of the hero and of `- hero:` | G7 |
| 5.8 | `PROVENANCE.md` | (Claude) | Add a row for the seven draft edits | Q6 |

### Phase 6. The schema file

*Pattern:* Solarus `EntityData.cpp`, as a partial copy.

Rows 6.1 to 6.3 are one commit.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 6.1 | `game-v2/core/schema.json` | (Claude) | Create it with the five parts, from the code as it is. `objects` has `counter` | P6, G12, RR5 |
| 6.2 | `tools/story/emit_engine.py` | (Claude) | `load_schema` reads the one path and replaces `load_vocab`. Delete `VOCAB_DEFAULT` and `CMD_FIELDS` | P6, G12, RR5 |
| 6.3 | `game-v2/test/data-check.mjs` (Half 1's) | (Claude) | Read `objects` from the schema file; delete `MAP_OBJECTS` (`:42`) only. `ABILITIES`, `FACINGS` and the lists at `:33-39` stay | P6, G12 |
| 6.4 | `tools/story/tests/test_schema.py` | (Claude) | Create the Python tests | G12 |
| 6.5 | `tests/lift.mjs` (Half 1's; adds a line) | (Claude) | Add the schema file to the files `lift.boundary.compiler` reads | G7 |
| 6.6 | `tools/story/README.md` | (Claude) | Add: where a verb's fields are written, and what a new verb needs today (one card, and one line in the schema file, by hand) | G12 |

### Phase 7. Thing kinds, and the sample game

*Pattern:* Tuxemon's NPC `template`; Solarus's testing quest.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 7.1 | `story/kinds.json` | (Claude) | Create it with `empty` and `locked` | P8, G8 |
| 7.2 | `tools/story/kinds.py` | (Claude) | Create the loader, the "entry's own value wins" rule, and `$hero` | P8, G8 |
| 7.3 | `tools/story/emit_engine.py` | (Claude) | Read `kind:` in `containers` (`:1566`); write a loot entry | P8, G8 |
| 7.4 | `tools/story/tests/test_kinds.py`, `tools/story/tests/golden/containers/` | (Claude) | Create a draft, a `kinds.json`, the expected things, and the tests | P8 |
| 7.5 | `tools/story/tests/sample-game/story/` | (Claude) | Complete the sample's sources: the full `staging`, `drafts/YARD.md`, `kinds.json`, `find` and `pays_gold` in `quests.json` | G6, G8 |
| 7.6 | `game-v2/test/sample-game/data/story/S.json`, `game-v2/test/sample-game/data/maps/sample-yard.tmj` (Half 1's) | (Claude) | Add the spot `parcel` to the map. Replace `S.json` with the compiled pack, after the author has seen the diff | G6, D5 |
| 7.7 | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` (Half 1's) | (Claude) | Add `lift.sample.compile` with its id: the sample compiles to the committed pack, byte for byte. Change steps 5 and 6 of `lift.sample.play` as "The sample game's sources" says | G6, D5 |

### Phase 8. The handheld, merge 2

*Pattern:* none. It is the rule of both halves: a test on the handheld (Anbernic RG40XXV), then the merge.

| # | Step | Who |
|---|---|---|
| 8.1 | Compile both games. Run the whole suite, every step test and every review test. Each goal's measure passes, for the phases that were built | (Claude) |
| 8.2 | Build both games with `tools/build.mjs` and put them on the handheld, as Half 1's steps 1.3.2 to 1.3.5 | (Claude), the author |
| 8.3 | Say go. Merge into `main`. Update `docs/BACKLOG.md`. Write `docs/design-records/compiler-any-game.md` | the author, (Claude) |

### Stretch. The page fit

*Pattern:* Tuxemon: the engine alone paginates. Only if time is left before phase 8.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| S.1 | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` | (Claude) | Add `lift.fit` with its id, for CinderKing and for the sample game: it walks the compiled packs | P7, 5a |
| S.2 | `docs/designs/compiler-any-game/fit-verdicts.md` | (Claude) | Write the old model's warnings for the Prologue and the engine's verdicts, side by side. A new failure in the Prologue is shown to the author | P7 |
| S.3 | `tools/story/compile.py`, `tools/story/emit_engine.py`, `tools/story/fit.py`, `tools/story/tests/test_fit.py`, `tools/story/tests/golden_pages.json` | (Claude) | Remove the measuring and `fit_check`; delete the three files | P7, 5a |
| S.4 | `tools/story/README.md` | (Claude) | Add: the compile does not say whether a line fits; `node tests/run.mjs --v2 --game game-v2 --only lift.fit` does | P7 |

### Named test cases

Each name is one check with a result that can be read off. The Python cases run inside `lift.compiler.unit`.

| Phase | Cases |
|---|---|
| 0 | `gate.bytes`: both files equal the committed ones. `gate.fails`: with one word changed in a scratch copy of a draft, the comparison fails and names the file |
| 1 | `ids.kept`: the 42 reply ids of the pack (25 different) and the four `ks-` thing ids are those of the committed pack. `ids.reword`: a reply reworded in a scratch copy, heading and sheet together, keeps its id. `ids.missing`: a section with no `- id:` stops the compile and names the section. `ids.twice`: the same id in two sections stops it. `ids.attach`: an `- attach:` id that no reply has stops it. `ids.lost`: with one follow-up section taken out of a scratch copy, the compile stops and names a kept save, `asked` and the id. `ids.no-saves`: with `--saves` on an empty folder the compile passes and the report says no save was checked. `ids.dot`: `stage:a.b:1` parses |
| 2 | `sources.no-build`: the byte gate passes with `HOME` set to an empty folder and `CK96A_BUILD` to a folder that is not there. `sources.outside`: a `quotable` path of `~/x.json` stops the compile. `sources.calls`: on the sample game, each call of `Sources` returns the listed shape. `quest.schema`: one failing `quests.json` for each rule (a missing `name`, a `kind` of `"big"`, no `pack`, a `pack` that is not listed, a step with no `type`, a `defeat` with no `monster`). `quest.undeclared`: a quest named in a scene and not declared stops the compile. `quest.record`: the Prologue's pack holds the four records, as today. `options.old`: `--emit phaser` and `--build x` each stop with the branch's name; `--emit engine` is accepted. `fit.warns`: a page made too tall in a scratch copy of the script is a warning that says "by the old game's box", and the compile passes |
| 3 | `staging.same`: the sheet's `staging`, read back, equals the Python dict (run once, before the dict goes). `staging.key`: an unknown key in `staging` is an error that names it. `chapter.none`: the sample's sheet, which has no `staging`, compiles to a pack with empty lists. `chapter.stub`: the stub Chapter 1 compiles in its tree; its pack has the new quest's record, Pella's talk at `stage:<quest>:0` and the trigger. `chapter.cross`: the stub's journal line for `the-restless-crypt` is in `C1.json`; the quest's record is not; no key of `C1.json`'s `quests` is in `P.json`'s. `chapter.sound`: a sound added to a scratch `audio.json` is accepted; one not there is refused. `chapter.content`: the sample's sheet naming `pella-thrushcombe` is refused, though she is in `game-v2/data/cast.json`: the lists come from `--content`. `story.play.P`: the Prologue play-through passes |
| 4a | **The compile.** `begins.first`: compiled as the first pack, the Prologue has no mark and the byte gate passes. `begins.every`: on the hand-made pack, every talk, place, journal line, lock, light, encounter, trigger and patch has the flag in its `when`, whether it had a condition or not; none has it twice; a `not:<flag>` entry gets it and a warning. `begins.stub`: the same holds for every such entry the stub has. `begins.thing`: the stub's notice has the flag in `show` and in each `says` entry. `begins.flags`: the stub's `flags` hold the flag. `begins.unlisted`: a chapter not in `packs` stops the compile and prints the line to add. `begins.missing`: a later pack with no `begins` stops it. `begins.start`: a `start` in the stub stops it and names a trigger. `begins.gate`: a stub gate on `brindlemere` stops it and names the blocking thing; one on a map of the stub's own compiles, unmarked. `begins.cell`: a stub thing on a Prologue thing's cell stops it and names both, also when the two spots have different names. `begins.key`: a stub setup with `doors: {"*": …}` stops it and names the key `*` and `data/story/P.json`. `begins.id`: a stub trigger with the id `p4-rats` stops it. `begins.earlier`: with `P.json` taken out of the tree the compile stops and names the file. **The data checker** (inside `lift.chapters.data`). `data.begins.first`: a `begins` on the first pack fails, row `data/game.json`. `data.begins.none`: a later pack with none fails, the same row. `data.begins.undeclared`: the flag taken out of the first pack's `flags` fails, row `Each pack`, and names the flag. `data.begins.unset`: the `set-flag` taken out of the first pack's gate fails, the same row, and names the flag. **The suite.** `lift.chapters.saves`: with the stub listed, the two packs load with no error and the eight kept saves read with nothing dropped. `lift.chapters.play`: with the stub listed, the Prologue play-through passes |
| 4b | The checks of step 927, by the names in Appendix B. Step 868 after its patch. Every landed step test and review test. `story.play.P` |
| 5 | `names.hero`: the sample's sheet compiles, and its `start` line is said by `tamsin`. `names.field`: `- hero:` is read; `- rowan:` stops the compile and names the line. `names.setup`: with `id_prefix` `x-` in a scratch copy of the sheet, the cellar's thing ids and its trigger id start with `x-`, and its flags are `searched-x-…` and `beaten-x-…`. `lift.boundary.compiler`: passes with both games' words; a planted `"rowan"` string in a scratch copy of `emit_engine.py` is reported; `rowan` in a `#` comment or a docstring is not; `"# rowan"` inside a string is |
| 6 | `schema.path`: with the file moved away in a scratch tree, the compile stops and names the one path. `schema.fields`: a command with a field the file does not list is an error that names the command and the field; one with a needed field missing is too. `schema.verb`: with one verb taken out of a scratch copy, a compile that uses it fails and names it. `schema.none-left`: a search of `tools/story/*.py` finds neither `VOCAB_DEFAULT` nor `CMD_FIELDS`, and `data-check.mjs` has no `MAP_OBJECTS`. `schema.counter`: a map with a `counter` object passes the compile's map check |
| 7 | `kinds.same`: with `story/kinds.json`, the byte gate passes. `kinds.unknown`: `kind: vault` stops the compile and names the file and the section. `kinds.own`: an entry's own `mood` wins over the kind's. `kinds.hero`: `$hero` becomes the game's hero id. `kinds.loot`: the golden chest gives one `says` entry with the look and `open: loot`. `kinds.loot-title`: a loot entry with no `title:` stops the compile. `lift.sample.compile`: the sample compiles to the committed `S.json`. `lift.sample.play`: the seven steps pass on it |
| 8 | The handheld: 60 frames a second; every press of a key moves the cursor one row, none lost; the Prologue from kept save 6; the sample game to its end |
| Stretch | `fit.engine`: `lift.fit` passes for both games. `fit.tall`: a page made too tall in a scratch copy fails and names its path and its words. `fit.measure`: with `cols_wide` (a number of `talk.measure`) halved in a scratch `layouts.json`, a page that fitted fails. `fit.no-python`: a search of `tools/story/` finds no `fit.py` and no talk-box number |

### Verification Plan

*   **The byte gate:** `python3 -m unittest test_gate`, run in `tools/story/tests/`.
*   **The unit tests:** `python3 -m unittest`, run in `tools/story/tests/`. Today 115 run and 3 are skipped (run).
    The count falls in phase 2, when the old emitter's tests go.
*   **The Prologue:** `python3 tools/story/compile.py P --out <scratch>`, then `cmp` with `game-v2/data/story/`. Before
    phase 2 the command needs `--emit engine`.
*   **The stub:** `python3 tools/story/tests/stub.py <scratch>`.
*   **The sample:** `python3 tools/story/compile.py S --root tools/story/tests/sample-game --content
    game-v2/test/sample-game --out <scratch>`.
*   **The data checker:** `node game-v2/test/data-check.mjs --content <game folder>`, for each game.
*   **The suite:** `node tests/run.mjs --v2 --game game-v2 --only story,lift`; then the whole suite.
*   **The card:** `node sprints/cards/v2-later-first/tests/step-927.mjs`; it fails on the code as it is and passes
    with the reference. Then every older step test and the review tests, as the card pipeline runs them.
*   **Done:** the handheld test passes and the author says go. Each goal's measure passes for the phases that were
    built; a goal whose phase fell off at the kill point is named in the design record as not met.

--------------------------------------------------------------------------------

## Review findings

Every id of the [consolidated review](./review/consolidated_review_report.md), for the design record. "Review D1" to
"review D8" are its disagreements.

| # | Finding | Outcome | Note |
|---|---|---|---|
| B1 | The plan does not fit the time box | fixed | 6.25 sessions and a stretch (RD1, RD2). The kill point is said once, in "Phases at a glance". The Risks row gives the margin |
| B2 | How the stub Chapter 1 is compiled is not given | fixed | "How the stub Chapter 1 is compiled": folder, tree, command, the `game.json` line, chapter id `C1`, the helper `stub.py`. The tree lists `C1` from phase 3, so no phase 3 test breaks later |
| B3 | The suite wiring breaks `run.mjs --v2` | fixed | "The suite ids this design adds": each id is registered by the row that adds it and starts with `lift.`. `expected-failures.json` is not used |
| B4 | Round name V2LF is taken | fixed | V2LP; checked in `queue.json`, `sprints/ready/` and both run folders |
| E1 | The key `kind` means two things in one setup entry | fixed | Both users are cut (the `drafts` list, `sign`). The glossary says where the key `kind` remains and that no object holds two |
| E2 | The browser takeover checks | fixed | Cut. `lift.chapters` keeps the kept saves, the play-through and the data checker. No expected-failure entry |
| M1 | The setup has no key list | fixed | The key table in "The setup", `Ref`'s signature and one example; an unknown key is an error; `STAGING` is written where the Python dict is meant |
| M2 | The shape of `schema.json` is not given | fixed | A skeleton and a table of the five parts. `scene` is not a verb, with the reason. `ABILITIES` and `FACINGS` stay (row 6.3). The glossary and G12 name the same five parts |
| M3 | The mark's scope is stated several ways | fixed | The table in "The mark" is the one definition; the glossary, D7 and rule 3 point to it. "Already has the flag" is defined; `not:<flag>` still gets the mark |
| M4 | Hand-over details are open | fixed | `.earlier` loads the committed packs under `--content`; a missing one stops the compile. D11 compares cells. D11's departure from Tuxemon's two signs is in "Patterns at a glance". Repeated flags are no error |
| M5 | Dependence on Half 1 is stated three ways | fixed | "What each phase needs from Half 1". The line "phases 0 to 3 need nothing" is gone: it was false |
| M6 | The final `--emit` behaviour; the byte gate before phase 2 | fixed | "The command line, final". The gate is a subprocess; it is skipped and says WAIT while the old build is missing, until row 2.9 |
| M7 | Phase 4 and the card are not ordered; the card format | fixed | 4a and 4b. The card folder file by file, the queue entry in full, the five-step order. The stub pack in `assets/` is the compiled one. Branches are named by their comments |
| M8 | The quest declaration's fields are inconsistent | fixed | `kind`, `chapter` and `pack` are there from phase 2. `chapter` is a label, not a pack id. `pellas-knight` has no steps; `free` is cut. `reward.gold` and how a quest starts are said |
| M9 | Where the record of a quest across two chapters lives | fixed | `quests.json` with `pack` (RD6, D16). `chapter.cross` and `lift.chapters.saves` load the two packs together |
| M10 | The old fit model as a hard error on Chapter 1 | fixed | Warnings from phase 2 (RD4); the engine's fitter is the stretch |
| M11 | Pattern claims wrong or missing | fixed | "Patterns at a glance": 1a's departure, the mark as the design's own, the exit condition as the real pattern, the labels for the stops, `$hero`, D11 and the loot shape. The claim at the top is reworded |
| M12 | Terms collide | fixed | Time box and talk box; byte gate; option and flag; reader; "the mark" against `## mark`; the key `kind`; other documents' ids carry their owner; the alternatives' letters are local |
| M13 | Terms undefined or borrowed | fixed | The glossary's pointer names the borrowed terms; new entries for round, V2NS, step test, `lift.*`, merge 2, quoting, `srd`, `chapter-N`. Plan rows name code by file and line |
| M14 | The document's order and maps | fixed | "Changed from Draft 3" follows Decisions. "Where the earlier review items are answered" maps them. The "Why" legend covers Q, RD and D. The open choice about `buildHandlers` is gone with the engine half |
| M15 | `chapter.content` contradicts the schema path | fixed | The case now shows that the lists come from `--content`; it claims nothing about files opened |
| M16 | The data checker's rules and tests do not match | fixed | Two checks, four tests, the row each failure names. The checks on single entries stay in the compiler |
| M17 | The first-true list in four places | fixed | One sentence in "The mark": the mark function does not know the set. It is written in the card and its test only. No schema attribute (review D3) |
| M18 | The doors are not explained | fixed | "Doors". `DOORS.md` is not created (D17), so no PROVENANCE row. `begins.key` names the key `*`. A Risks row names Claude |
| M19 | `lift.schema` reads JavaScript as text | deferred | The engine half is the next step, item 1. A Python test meanwhile. The Risks table says the drift is not guarded in Half 2 |
| S1 | The manifest and `- was:` | fixed | Cut (RD1, RD3). The lost-id check reads the kept saves |
| S2 | The phase 5 generalisation | deferred | The next step, item 2. Phase 5 keeps the hero, `- hero:`, the prose and three literals |
| S3 | `emptied:`, `takes`, `free` | deferred | Future Improvements. The cost is in "The sample game's sources": four differences and two changed play-through steps |
| S4 | The fixture game, S2 and `sign` | fixed | The fixture game is replaced by the sample game and `game-v2/data` (review D6). S2 and `sign` are the next step, items 2 and 3 |
| S5 | The schema's `entries` part | deferred | The next step, item 1 |
| S6 | The `pages.<ch>.json` side file | fixed | Cut. The stretch's `lift.fit` walks the pack |
| N1 | Phases out of number order | fixed | Renumbered; D14 is gone |
| N2 | Too much code-level detail | fixed | The read table and step 927's checks are appendices. The test matrix stays in the plan: the plan's rows cite it |
| N3 | Leftover options | fixed | `mint` is cut; the save-chapter rule is a Future Improvement; the map place files are no longer read (D18) |
| N4 | Wrong counts | fixed | Six first-true lists; "115 run, 3 skipped"; the "five places" sentence is gone |
| N5 | The gate command path | fixed | `python3 -m unittest test_gate`, run in `tools/story/tests/` |
| N6 | One test with two names; "one row per press"; `CK96A_BUILD` | fixed | `story.play.P` everywhere; the handheld case is reworded; the variable is defined in the glossary and used one way |
| N7 | Small undefined points | fixed | In the glossary and "The command line, final": `chapter-N`, `chapter:<id>`, `--out`, stages from 0, `items.<ch>.json`, the script named by the sheet. The Python comment form is said. `.` in ids has its reason |
| N8 | "Any list entry with an `id`" | fixed | Row 4a.3 and the table in "The mark" |
| N9 | Phase 2 leftovers; row 3.4 overloaded | fixed | Rows 2.6 and 2.8 list them; the old row 3.4 is rows 3.4 to 3.6; all seven `- rowan:` lines are named in `TALKS.md` |
| N10 | Gate after every commit; the gate scene; PROVENANCE "Why" | fixed | "At every commit", with the rows that form one commit. The gate scene is not in this design. The PROVENANCE rows cite Q6 |
| N11 | Citation fixes | fixed | Pagination, behaviours, templates, the setup's precedent, the Pokemon claim, the names seam, the ids. RPG Maker's rule cites the official help |
| N12 | "A flag set once" is CinderKing's own | fixed | Said in "What the engine has today"; rule 7 |
| N13 | Wording | fixed | "(run)" is defined before use; the mark's rules are a list; the compile time is measured; answers are cited as 1a to 7a |
| N14 | `--emit engine` accepted and ignored | rejected | Kept, as review D4 concludes: today's default is `phaser`, so every command in use passes it |
| Review D1 | Ask the author again about 1a | fixed | Asked as the review's decision 5; RD5 keeps it and records the departure |
| Review D2 | Is dropping the page fit harmless | fixed | No; RD4 |
| Review D3 | The first-true list as a schema attribute | rejected | As the review concludes. See M17 |
| Review D4 | `--emit engine` | fixed | Kept, with the reason |
| Review D5 | The engine imports `schema.json` | deferred | The next step, item 1 |
| Review D6 | What replaces the fixture game | fixed | The sample game and `game-v2/data` |
| Review D7 | A full setup schema | rejected | A table of the top-level keys, as the review concludes; the comparison test guards the move |
| Review D8 | Browser observations the hook lacks | fixed | Cut; a Future Improvement with what brings it back |
| — | "No two packs name the same `begins` flag" (part of M16) | deferred | Future Improvements: with two packs it cannot happen to matter |

Three things in this draft are not from the review. They were found in the code while fixing it: D17 (`DOORS.md`),
D18 (the map place files) and D19 (`- attach:` takes several ids).

## Where the earlier review items are answered

RR1 to RR8 are the items of "Half 2: blockers and majors" in Half 1's
[readiness re-review](../engine-rework/review/readiness_rereview_report.md). CR1 to CR4 are design findings 1 to 4 of
its [critic re-review](../engine-rework/review/critic_rereview_report.md).

| Item | In short | Answered in |
|---|---|---|
| RR1 | Prologue code in the emitter outside `STAGING` | "The names seam", in part: the hero, the prose and the literals leave. The named event handlers stay: the next step, item 2 |
| RR2 | The table of every read is incomplete | Appendix A |
| RR3 | The quest schema | "The quest declarations" |
| RR4 | `fit.py` models the old talk box | "The talk-box check" |
| RR5 | `load_vocab`'s path; a drift test | "The schema file": one path from the tools' own folder. The drift test is the next step, item 1 |
| RR6 | Grammars for searches, item spots and the sign kind | Not in Half 2: the next step, item 2. `kind:` in a containers draft: "Kinds" |
| RR7 | The needs-code features; compiled against hand-written | They go with the old emitter (rows 2.6, 2.8). D5 |
| RR8 | Nits | `DOORS.md`: "Doors". `--content`'s default: D2. `counter`: "The schema file". Moods: row 3.5 |
| CR1 | The compiler still holds CinderKing | "The names seam" |
| CR2 | Removing the old build is bigger than one step | Phase 2, Appendix A, "The quest declarations" |
| CR3 | Kinds mix inputs, fields and commands | "Kinds" |
| CR4 | The sample's `story/` files; maps through `--content` | "The sample game's sources"; row 3.6 |

## Appendix A: every read of the old builds, and its new source

Checked against `compile.py`, `emit_engine.py`, `emit_phaser.py`, `story/sheets/P.json` and `tools/story/tests/` (run,
for Draft 3: a search for every use of the build object).

| # | Read today | Where | New source |
|---|---|---|---|
| 1 | The talk box's six numbers | `compile.py:60` (`build.js`), used at `emit_engine.py:986` | `fit.DEFAULTS` (`fit.py:21`), the same six numbers; none after the stretch |
| 2 | A person | `compile.py:149`, `:274`, `:462`, `:478` | `Sources.npc`: `<content>/data/cast.json`, `people` |
| 3 | A person's old lines, for "kept" | `compile.py:168` | none: the two kept lines become quotes of `FROM-THE-OLD-GAME.md` |
| 4 | A quest | `compile.py:182`, `:474`; `emit_engine.py:473`, `:492` | `Sources.quest`: `story/quests.json` |
| 5 | A quest's or step's old value, for "kept" | `compile.py:191`, `:200` | none: no quest field is kept in the Prologue (run) |
| 6 | A quest item | `compile.py:206`, `:279` | `Sources.item`: `<content>/data/items.json`, `list` |
| 7 | Journal pages, for "kept" | `compile.py:211` | none: the three kept pages become quotes |
| 8 | Closed gates' lines, for "kept" | `compile.py:223` | none: no gate line is kept in the Prologue (run). The line is removed |
| 9 | Quest lengths | `compile.py:282`; `emit_engine.py:463`, `:2532`, `:2594` | `Sources.quest_lengths`: the declared steps |
| 10 | Every quest of the world, for one "needs code" feature | `compile.py:288` | removed with the old emitter |
| 11 | Who may speak in the script | `compile.py:424` | `Sources.speakers` |
| 12 | What the old game's code can do | `compile.py:438`, `:492` (`emit_phaser.detect`, `capabilities.json`) | removed with the old emitter |
| 13 | Who has a portrait | `compile.py:453`; `emit_engine.py:2510` | `Sources.portraits` |
| 14 | People's names for the fit check | `emit_engine.py:2505` | `Sources.npc` |
| 15 | A defeat step's monster and name | `emit_engine.py:751-753` | the declared step's `monster` and `as` |
| 16 | Rule items and monsters | `emit_engine.py:2582-2588` | `Sources.item_ids`, `Sources.monsters`: `<content>/data/srd/` only |
| 17 | Covers | `emit_engine.py:2589` | `Sources.covers` |
| 18 | Every person and quest item, to check ids | `emit_engine.py:2590-2591` | `Sources.people`, `Sources.item_ids` |
| 19 | The second old build, as quotable text | `story/sheets/P.json:16-17`; `compile.py:694-701` | `story/drafts/FROM-THE-OLD-GAME.md`; the two paths leave `quotable` |
| 20 | The default folder | `compile.py:715`, `:734`, `:746` | removed |
| 21 | The report's "Old build" line and "Kept" section | `emit_engine.py:2622`, `:2646` | removed |
| 22 | The tests' builds | `tools/story/tests/helpers.py:14`, `:17`, `:26-27`; `skipUnless(have_build …)` in `test_compile`, `test_emit_engine`, `test_fit`, `test_proof`, `test_quote` | `game-v2/data` and the sample game |

Rows 8, 10, 12, 20 and 21 are removed. Rows 14 and 16 to 18 read `build.world[...]` or `build.folder` directly today;
those four lines change to the `Sources` calls named.

## Appendix B: the checks of step 927

For the card folder. The test runs in Node on the sample game's data, with a second and a third pack made in the test,
and on CinderKing's data with the compiled stub pack from `assets/C1.json`.

| Check | Passes when |
|---|---|
| `one-pack` | With one pack, `content.pack` equals the pack file, for the sample game and for `data/story/P.json` |
| `talks.later-first` | A person with talks in two packs: the joined list is the second pack's, then the first's |
| `lists.later-first` | `places`, `journal`, `locks`, `lights`, `encounters`: the second pack's entries first, each pack's own order kept |
| `lists.kept` | `things`, `triggers`, `gates`, `patches`: the first pack's, then the second's. `flags`: joined, none twice |
| `three-packs` | Third, second, first in each of the six first-true lists |
| `pick.before` | With no `begins` flag in the state: `talkFor`, `placesOn`, `lockFor`, `lightFor`, `encounterFor` and `journal().now` give the first pack's answer |
| `pick.after` | With the flag: each gives the second pack's answer |
| `pick.fallback` | With the flag, and the second pack's entry held false by its own condition: the first pack's answer |
| `gate.to` | An exit with a gate in both packs, the second with no `to`: the first gate entry of that exit still has the `to` |
| `errors.same` | A thing id and a quest id that repeat an earlier pack's: the same `ContentError` as today, naming the later file |
| `untouched` | What `getJson` gave is not changed. A `packs` entry with `begins` loads the same as one without |
| `saves` | CinderKing's data with `assets/C1.json` as the second pack, and the copies of kept saves 7 and 8: both read with nothing dropped. On 7, Pella's talk, her place, the light and the journal line are the Prologue's, and the stub's notice has no picture, is not solid and has no entry. On 8 they are the stub's, and the notice is there |

It fails on the code as it is (`talks.later-first`, `lists.later-first`, `three-packs`, `pick.after`, `saves`) and
passes with the reference.

--------------------------------------------------------------------------------

## What this draft could not verify

*   **Whether the Prologue passes its checks with the shorter lists** of phase 2 (five people, the game's own covers
    and rule lists). Not run.
*   **The compiled sample pack.** Not run: the sample has no sources yet. The four differences from the hand-written
    pack are read from the two files, not seen in a diff. Whether a fetch thing's pick-up and a plain loot chest play
    through `lift.sample.play` with only steps 5 and 6 changed is a guess. Which rule item the chest holds is not
    chosen.
*   **`lift.chapters.play`.** That the body of `story.play.P` can be exported and run in a second session with two
    data files served over the folder's own. The `overlay` exists (`tests/lib/harness.mjs:27-31`); the export was not
    tried.
*   **The card's reference against every landed step test and review test**, and together with V2NS's patch. Only
    step 868 was run, on a scratch copy, for Draft 3. Row 4b.1 runs the rest.
*   **That no page of the engine reads the order of `places`, `journal`, `locks`, `lights` or `encounters`** other
    than through `core/story.js`. Searched for the function names and for `pack.<list>`; not read line by line.
*   **Whether a free cell exists on `brindlemere`** for the stub's notice. If not, the tree's copy of the map gets a
    spot.
*   **Whether the boundary check passes on the compiler with no allow-list line** after phase 5. The words were
    looked for by eye in the handlers, not by running the check on Python.
*   **Whether dropping the map place files changes the report.** It cannot change the maps the compile sees (a `.tmj`
    replaces a place file's entry whole, `emit_engine.py:337-351`); the report's "source" lines were not compared.
*   **`tools/story/storytree.html` and `tools/story/quote.py`:** one person's name each (run: a count); not opened at
    those lines.
*   **The study citations.** Those the review's critic confirmed, and the ones it gave, were spot-checked against
    `tuxemon.md`, `solarus.md` and `revisit.md` (run: 17 places). The clones `S/`, `Z/` and `T/` were not opened for
    this draft. RPG Maker's page rule is the review's own check of the official help; I did not open the page.
    Alternative F's "page condition on a variable" is from memory.
*   **The session counts.** All are guesses, and the review's stage 8 made most of them.
*   **This draft has had no second review.** Stages 7 and 9 are owed once more before approval.

--------------------------------------------------------------------------------

*Drafted with EGM*
