# The compiler for any game

*   **Author:** Claude, for the author (Carlos)
*   **Status:** Draft 5, approved by the author 1 Dec ("Yes"; record: docs/design-records/compiler-any-game.md). Reviewed twice on 1 Dec: once in five stages, then the one allowed re-review by review stages
    7 and 9. **The review cap is reached, so there is no further review round.** This draft fixes the
    re-review's one Blocker, its 23 Majors and its Nits. The table "Re-review findings" near the end gives, for each
    finding, the line of this file where it is fixed, so that the main session can check the fixes against the two
    reports.
*   **Date:** 2026-12-01
*   **Brief:** [brainstorm.md](./brainstorm.md)
*   **Review:** [consolidated_review_report.md](./review/consolidated_review_report.md), with the five stage reports
    beside it; the table "Review findings" says what became of each finding. **Re-review:**
    [critic_rereview_report.md](./review/critic_rereview_report.md) (review stage 7) and
    [readiness_rereview_report.md](./review/readiness_rereview_report.md) (review stage 9); the table "Re-review
    findings" says what became of each of theirs.
*   **North Star:** [revisit.md](../engine-rework/north-star/revisit.md), with the studies
    [solarus.md](../engine-rework/north-star/solarus.md) and [tuxemon.md](../engine-rework/north-star/tuxemon.md)
*   **Builds on:** [engine-rework/design.md](../engine-rework/design.md) (Half 1 approved 30 Nov; this is its Half 2),
    [systems-before-ch1/design.md](../systems-before-ch1/design.md) (approved 29 Nov; Pieces 2 and 3)
*   **Answers:** [readiness_rereview_report.md](../engine-rework/review/readiness_rereview_report.md), "Half 2:
    blockers and majors", items 1 to 8; [critic_rereview_report.md](../engine-rework/review/critic_rereview_report.md),
    design findings 1 to 4. The section "Where the earlier review items are answered" maps each one.
*   **Earlier drafts, kept:** [drafts/design-draft3.md](./drafts/design-draft3.md) and
    [drafts/design-draft4.md](./drafts/design-draft4.md). They are lasting copies in this design's own folder, not
    scratch files. The first review's line numbers point into Draft 3. The re-review's line numbers point into Draft 4.

All paths are from the repository root. Things I ran are marked "(run)"; they wrote only to the session's scratch
folder. Guesses are marked "(guess)". "(from memory)" marks a pattern that was not read from source. Line numbers in
`tools/story/` are those of commit 9135a4e; the folder has not changed since (run). Line numbers in `game-v2/` and
`tests/` are those of the working tree at the end of 1 Dec: after cards V2NA, V2NW and V2NR, and with card V2NS's
files as they landed in the working tree (they moved lines of `game-v2/systems/` and `game-v2/core/`; this draft
cites the lines as they are now). When a card page is written, its lines are cited again from the file as it then
is. `S/`, `Z/` and `T/` are the clones of the Solarus engine, its game
zsdx, and Tuxemon, as in the two studies. No code or data was changed to write this.

**The standing rule** (the author, 1 Dec): copy a proven pattern, do not invent. Each mechanism below names the pattern
it copies, or says "no pattern" and why. The table "Patterns at a glance" lists them all, with the places where this
design departs from the two studies.

**Half 1 today** (run, 1 Dec). Its Phase 1.0 is committed (5face96): the mechanics list, the sample game, the data
checker for any game folder, `tests/lift.mjs` with the boundary check, eight kept saves. Of its four cards, V2NA and
V2NW have landed and are committed (3473e69; 0c1dbcc, with its repairs in 1ad881a; `sprints/v2-landed.txt`). Two
more landed while this draft was being written. V2NR is committed (4c5c604, with its repairs in 56c1c4b). V2NS, the
fourth and last, has landed in the working tree (`sprints/v2-landed.txt`, `v2-save-key`): its files are there
(`core/content.js`, `core/store.js`, `hook.js`, `pages/menu.js`, `pages/title.js`), and they were not yet committed
when this draft was closed, nor its `after-landing.patch` applied. `tools/build.mjs` (Half 1's Phase 1.2) does not
exist yet. The branch checked out in the repository is `engine-rework`.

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

**It is done in two refactors** (the author, 1 Dec: "We can make the smaller scope first - test and then do another
refactor. So we don't change all at once."). This design is the first refactor: the smaller scope, tested on the
handheld and merged. The pieces it puts off are named in "After merge 2: the second refactor" and in "Future
Improvements".

The author, 30 Nov: Chapter 1's story, maps and art may go ahead now. Only its wiring waits, for phases 0 to 4b.

### Phases at a glance

In build order. The numbers are new. Draft 3's phases 0 to 3, 5 and 6 keep their numbers. Its phase 4 is 4a and 4b
here. Its phase 7 (the page fit) is the stretch. The first part of its phase 8 (thing kinds, the sample game) is
phase 7. The second part of its phase 8 (the sample game's second chapter, the thing kind `sign`) is cut, to the
second refactor. Its phase 9 is phase 8.

| Phase | What | Pattern copied | Who | Cards | Sessions (guess) |
|---|---|---|---|---|---|
| 0 | The byte gate as a test | No pattern: the author's rule | Claude | 0 | 0.25 |
| 1 | Fixed ids | Tuxemon rows keyed by a written `slug`; Solarus ids are written names, never made from words | Claude | 0 | 0.5 |
| 2 | No old build: the sources seam; one quest table; the old emitter retired | Solarus "the folder is the game"; Tuxemon's cross-reference checks; Tuxemon's one mission table | Claude | 0 | 1.0 |
| 3 | Any chapter: the staging seam; the stub Chapter 1 | The Tuxemon study: logic in the story source, joined to the map by name; Solarus: placed things are data, not code | Claude | 0 | 1.25 |
| 4a | Chapters hand over, the compiler's side: the `begins` flag and the mark | Solarus `b905`, but listed (a departure, RD5); a build-time macro after Tuxemon's `expand_behavior` | Claude | 0 | 0.5 |
| 4b | Chapters hand over, the engine's side: later packs tried first | RPG Maker: of the pages whose conditions hold, the highest-numbered one is used | Claude; Qwen writes the card's code | 1 | 0.25 |
| | *Chapter 1's needs end here* | | | | *3.75* |
| 5 | Names out; the boundary check on the compiler | Tuxemon `mod.yaml` names the starting player | Claude | 0 | 0.75 |
| 6 | The schema file, five parts | Solarus `EntityData.cpp`: one table of names and fields. A partial copy (see there) | Claude | 0 | 0.5 |
| 7 | Thing kinds for containers; the sample game compiled from its sources | Tuxemon's NPC `template`; Solarus's testing quest | Claude | 0 | 0.5 |
| 8 | The handheld test, merge 2 | No pattern: the rule of both halves | Claude, the author | 0 | 0.75 |
| | **Total** | | | **1** | **6.25** |
| Stretch | The page fit checked by the engine's own fitter | Tuxemon: the engine alone paginates | Claude | 0 | +0.5 |

The session counts are the same as Draft 4's. Draft 5 moves three small pieces of work earlier (the pack list into
phases 1 and 2, the listing rule and a later pack's `from` into phase 3); they come out of phase 4a, and the sum
does not change (guess).

#### The time box, said once

The rework has 10 sessions; Half 1 planned 3 and may run to the end of session 4
(`docs/design-records/engine-rework.md:29-30`). So Half 2 has 7 sessions if Half 1 takes 3, and 6 if it takes 4. This
plan counts 6.25 and is planned to "about 6" (RD2). **The kill point is the end of session 10 of the rework.** If it
is reached, the author decides: merge what passed, or go on.

**What falls off, in this order:** the stretch (it starts only if time is left), then phase 7, then phase 6. Phases 0
to 4b come first and are never dropped. Phase 8 is never dropped: it runs on whatever has passed. Phase 5 is not on
the list. Dropping phases 7 and 6 frees 1.0 session; a slip larger than that reaches the kill point, and the author
decides there. If he stops then, phase 5 is what is left out, and the result is Alternative C.

**What is lost with each, said plainly.**

| Falls off | Goals that then fail | What stays unsolved |
|---|---|---|
| The stretch | None | P7 in part: the old fit model stays, and only warns (RD4) |
| Phase 7 | **G8 fails whole:** its one measure is the sample game's `chest`. **The third clause of G6 fails:** the sample game is not compiled from its sources, and its pack stays the hand-written one | P8: the line `kind:` is still read by nothing. CUJ 4 does not happen |
| Phase 6 | **G12 fails whole.** G7 is met for the Python files only: there is no schema file for the boundary check to read | P6: the lists stay written several times |

**Phase 7 falling off is the likely case if Half 1 takes 4 sessions.** Half 2 then has 6 sessions and this plan
counts 6.25, so phase 7 goes by plan, not by accident. In that case "engine done" is **not reached at merge 2**: Half
1's record says "engine done" means every goal's measure passes, and G8 and the third clause of G6 would not pass. The
design record then names both as not met, and phase 7 becomes the first item of the second refactor. The author is
asked at the kill point, before the merge. No measure is moved to make the goals pass without phase 7.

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
*   **`STAGING`:** the Python dict in the emitter that holds the Prologue's staging data (`emit_engine.py:68-259`).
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
*   **Reader:** one of the emitter's functions that reads one draft file (the signs, the containers, the keepsakes,
    the cellar's searches). The word is used for nothing else here: the engine's code that loads a map or a save is
    called a loader. Draft 3 called the readers "draft kinds"; that term is gone.
*   **Thing kind:** a named set of values for a thing (`empty`, `locked`, `chest`), in `story/kinds.json`.
    **The key `kind`** is in three places in the data, and no JSON object holds two of them: a quest's type (`main`,
    `side`), an item's type (`note`, `potion`), and a thing kind (the draft line `kind:`). For these three, prose here
    says "quest type", "item type" and "thing kind". The plain word "kind" is still used in its everyday sense (a
    trigger kind, a map object kind).
*   **Step:** one of three things, and said with its owner wherever the section does not make the owner plain. A
    **quest step** is an entry of a quest's `steps`; in "The quest declarations" the bare word means this. A **card
    step** is a numbered step of a card (step 927), and its test is a step test. A **play-through step** is one of
    the numbered moves of a play-through test. The word is used for nothing else: numbered lists in this document
    have points, and the work after merge 2 is the second refactor.
*   **The first refactor, the second refactor:** this design is the first refactor of the compiler. The second
    refactor is the work planned for after merge 2, with its own design, branch, handheld test and merge (see "After
    merge 2: the second refactor"). Draft 4 called it "the next step". Half 1 and Half 2 are the two halves of the
    engine rework; they are not counted as refactors here.
*   **Review stage:** one of the numbered stages of the design review (review stages 7 and 9 made the re-review). It
    has nothing to do with a quest's stage, below.
*   **`DELETE`:** a marker object in the compiler's code. A sheet field written as `null` becomes `DELETE`, and the
    emitter then leaves that field out. It is compared by identity, so there must be exactly one such object.
*   **First pack, later pack:** by the order of `packs` in `data/game.json`. The Prologue's is CinderKing's first pack.
*   **The `begins` flag:** the one flag a later pack names in `game.json`. It is true from the moment that chapter
    starts, for ever. Chapter 1's is `left-for-thornwood`.
*   **The mark:** that flag, added by the compiler to a later pack's entries. Which entries, and where in each, is
    defined once, by the table in "The mark". A `## mark` section of `story/drafts/TALKS.md` is another thing and is
    always written with its `##`.
*   **First-true list:** a list from which the engine takes the first entry whose condition holds. There are six: a
    person's `talks`, `places`, `journal`, `locks`, `lights`, `encounters`.
*   **Stage:** a quest's step number in the save, from 0. `stage:<quest>:0` is "on, the first quest step not done".
*   **`chapter-N`:** a condition that is true once a main quest whose `chapter` is N has moved (`game-v2/core/cond.js:119-130`).
    **`chapter:<id>`:** a condition on the save's `chapter` value (`cond.js:115-117`); nothing uses it.
*   **Quoting:** how a sheet proves that a line of player text was approved. A plain string must be found, word for
    word, in the chapter's script or in one of the files the sheet lists under `quotable` (`compile.py:690-702`).
    `{"new": "<text>"}` is text with no source yet; the report lists it for the author. `{"kept": true}` meant "take
    the old build's string"; it goes in phase 2.
*   **The schema file:** `game-v2/core/schema.json`, five parts: `commands`, `conditions`, `triggers`, `objects`,
    `pages`.
*   **The stub Chapter 1:** a small Chapter 1 for CinderKing, chapter id `C1`, under
    `tools/story/tests/data/stub-c1/`, used only by tests. Short form: "the stub". It has no other name here.
*   **Round:** the name a card runs under in the card queue (`sprints/queue.json`), such as V2NS. **V2NS:** Half 1's
    fourth card, folder `sprints/cards/v2-save-key/`, card steps 923 to 926; its step 924 changes
    `game-v2/core/content.js`. **Step test:** a card's own test, `sprints/cards/<folder>/tests/step-<n>.mjs`.
*   **A card folder's two paths:** a card folder is kept at `sprints/cards/<folder>/`. The card pipeline copies every
    card folder into a scratch copy of `game-v2/` as `plans/<folder>/` and runs the step tests there
    (`sprints/v2pipe.sh:10`, `:12`). So a command inside a card (`chunks.json`, the queue entry's `check`) says
    `plans/<folder>/…`, and a command run by hand from the repository root says `sprints/cards/<folder>/…`. Both name
    the same files.
*   **The main checkout:** the repository folder `~/Work/CinderKing`. The card pipeline copies a landed card's files
    into it and commits there, on whatever branch is checked out (`sprints/v2pipe.sh:4`, `:9`, `:16`).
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
(`:42`), in the data checker (`game-v2/test/data-check.mjs:42`) and in the engine's map loader (`game-v2/core/tiled.js:74-112`).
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
there records that these are the measures (plan row 8.3 writes it). **If phase 7 falls off, G8 and the third clause
of G6 fail, and "engine done" is not reached at merge 2;** see "The time box, said once".

| Goal | Measure | Given up, and where it went |
|---|---|---|
| **G5. The Prologue is unchanged** | The byte gate passes at every commit. A commit that must change the pack says so and comes with the diff for the author. None is planned | — |
| **G6. Any game and chapter** | (1) The byte gate passes with no old build on the machine. (2) The stub Chapter 1 compiles for CinderKing, with a quest that only `story/quests.json` declares, and loads together with `P.json` through the engine's own loader (`chapter.loads`). (3) The sample game's chapter compiles from its own sources (phase 7; this clause fails if phase 7 falls off) | A second chapter of the sample game, compiled and played: the second refactor |
| **G7. No game name in the compiler** | The boundary check passes on `tools/story/*.py`, with CinderKing's words and the sample game's; from phase 6 also on the schema file | General readers. The emitter keeps its handlers for the Prologue's three named events and its readers built for one cellar and one candle rack. Their place names move into the setup; their shape stays: the second refactor |
| **G8. Define once, use many** | The sample game uses the thing kind `chest`, which CinderKing does not have, with no code change. Phase 7 is its only measure: it fails whole if phase 7 falls off | — |
| **G9. The handheld is unchanged** | The handheld test of Half 1's Phase 1.3, with the freshly compiled packs, before merge 2 | — |
| **G10. Fixed ids** (Piece 2) | Rewording a reply in a scratch copy leaves its id unchanged. A missing or repeated id stops the compile. An id that a kept save holds and the packs no longer have stops the compile | Catching a lost id that no kept save holds (the manifest), and carrying a renamed id into old saves (`- was:`): Future Improvements |
| **G11. Chapters hand over** | With the stub Chapter 1 listed, `begins: left-for-thornwood`: the eight kept saves load with nothing dropped; the Prologue play-through passes; `P.json` is the same bytes. In step 927, on kept save 7 (the flag is not set) Pella's talk, place, light and journal line are the Prologue's; on kept save 8 (the flag is set) they are the stub's. In the Python tests, every entry the table in "The mark" names carries the flag | The same seen in the browser (the hint arrow, the light, the journal page), and on the sample game: the second refactor |
| **G12. One schema** | The five parts are in `game-v2/core/schema.json`. The named search `schema.none-left` is the measure: `tools/story/*.py` holds neither `VOCAB_DEFAULT` nor `CMD_FIELDS` (the two places where Python lists the verbs, condition forms, trigger kinds, map object kinds and pages today), and `data-check.mjs` holds no `MAP_OBJECTS`. A Python test fails when one verb is taken out of a scratch copy of the file | The pack's keys, an entry's fields and the data files in the schema; a test that holds the engine's own lists to the file; the engine reading the file: the second refactor. Fails whole if phase 6 falls off |

## Non-Goals

*   **Everything the smaller scope cut** (RD1). The table "Where each cut item went" under "Future Improvements" has
    one row for each: where it went and what brings it back, or that it is dropped and what replaced it. In short: the
    manifest and `- was:`; general readers for searches and item spots, the event-type table and the `drafts` list;
    `emptied:`, a quest step's `takes` and the quest step type `free`; the schema's `entries`, `pack` and `files`
    parts and the engine half of `lift.schema`; the sample game's second chapter and the thing kind `sign`; the
    browser takeover checks; the setup keys `hero_voice` and `long_ok`. Three are dropped for good, each replaced by
    something this design has: `ids.py` with `mint`, the fixture game, and the `pages.<chapter>.json` side file.
*   **One shared drafts reader** (`drafts.py`), and re-filing approved drafts. The readers stay as they are (Q3).
*   **Any change to the first pack's shape, or to the pack version.** The engine's code changes only by the one card
    of phase 4b. `core/cond.js` is not touched: the mark is a plain flag. A later pack differs from the first in one
    key, `from` (see "A later pack's `from`"); the Prologue's pack does not change.
*   **A mark on the Prologue's entries.** `P.json` stays as it is (answer 2a).
*   **A chapter number in the save**, compared with "at least" (answer 1a chose the flag). The save's `chapter` value
    stays as it is and is not used.
*   **A text-by-id file** apart from the pack (answer 6a). The script stays the one source of every line.
*   **CinderKing's data in its own folder** (answer 7a): the second refactor.
*   **A condition on gates or exits**, and **new words for an old thing** in a later chapter.
*   **Removing the condition form `chapter:<id>`** from the engine. Nothing uses it; a later card may take it out.
*   **Piece 5** (the play report), save version 3.
*   **Chapter 1's content**, and the two changes its wiring needs in the Prologue's sheet (open question OQ2).
*   **Fixes to the old emitter.** It is retired (Q2).
*   **A second game.** Only the sample game.

## Decisions

Ids in this document: Q1 to Q9 are the author's answers of 30 Nov. 1a to 7a are his answers to the North Star brief.
RD1 to RD7 are his answers to the review. D1 to D25 are this design's own. An id from another document is always
written with its owner, in one form: "Half 1's N3", "Draft 2's N1", "review M5", "review D4" (a finding or a
disagreement of the first review), "re-review C-M3" or "re-review R-X1" (a finding of the critic's or of the
readiness re-review). The letters of "Alternatives Considered" are local to this document (Half 1's approved
"Alternative F" is another thing).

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
| 4a | 7 sessions is the kill point; the sample game's second chapter (Draft 3 called it S2) and the thing kind `sign` fall off first, then the page fit | **Changed by RD1 and RD2:** the sample game's second chapter and `sign` are out of Half 2; the page fit is the stretch; the fall-off order is in "Phases at a glance" |
| 5a | The page fit is checked by the engine's own fitter, in a test. No fit model in Python | Stands as the aim. **RD4:** it is the stretch; until it is built the old model stays and only warns |
| 6a | No text-by-id file now | Stands |
| 7a | CinderKing's data in its own folder: after merge 2 | Stands: the second refactor |

**The author's, 1 Dec, to the review's seven decisions:** "All recommended."

| # | Decided |
|---|---|
| RD1 | Cut to the smaller scope of review stage 8: about 6.25 sessions and a 0.5 stretch. Every cut item goes to "Future Improvements" or "the next step" (now called the second refactor), with what brings it back |
| RD2 | Plan to about 6 sessions. The narrowed measures of G6, G7, G10, G11 and G12 are accepted |
| RD3 | Drop `- was:`. The compile stops when an id a kept save holds disappears |
| RD4 | The old fit model's failures become warnings. The engine's fitter in a test is a stretch |
| RD5 | Keep answer 1a (a `begins` flag). Record that it departs from both studies, which ask for a progress value, and why: the Prologue already sets `left-for-thornwood`, so `P.json` stays byte-identical |
| RD6 | One `story/quests.json` per game holds the quest declarations. It also ends the double write of a quest that spans two chapters (`content.js`, the "Other objects" branch, today `:186-193`) |
| RD7 | Closing an exit on an old map: a blocking thing with `show`, labelled interim. A condition on exits is for later |

On RD1, in Draft 5: every cut item now has one row in the table "Where each cut item went" (under "Future
Improvements"). Three of them are not kept for later but dropped, because something this design already has does
their job: `ids.py` with `mint` (the lost-id check, RD3), the fixture game (the sample game, review D6), and the
`pages.<chapter>.json` side file (the stretch's `lift.fit` walks the pack, 5a). That reads RD1 as "every cut item has
a recorded home". The author has not been asked about these three; if he wants any of them back, its row says what
it was.

Also the author, 1 Dec: do it in two refactors; the smaller scope first, tested, then another refactor. And: "all
rewrites go into a different branch", which is one branch for each rewrite (the reviews call this rule "one branch
per step").

**Made in this design.** D4 and D14 of Draft 3 are gone. D6 was Draft 2's "a Python page fitter held to the engine by
golden pages"; 5a reversed it. D15 to D20 were new in Draft 4. D21 to D25 are new in Draft 5; each answers a
re-review finding.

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
*   **D12. A chapter must be listed in `game.json` before it compiles** (from phase 3). The compiler reads its place
    in `packs`, and its `begins`, from there.
*   **D13. The stub Chapter 1 is kept** as a test fixture.
*   **D15. The lost-id check reads the kept saves.** Default folder `<root>/tests/saves`; option `--saves`.
*   **D16. A quest's record is written by one pack:** the one its declaration names in `pack`.
*   **D17. `story/drafts/DOORS.md` is not created.** Piece 3 asked for it. The door line stays in the setup as new
    text (see "Doors").
*   **D18. The map place files are no longer read.** Maps come from `<content>/data/maps/` and `--maps` only.
*   **D19. `- attach:` takes one or more reply ids.** The one `## mark` section today hits two replies (run).
*   **D20. Phase 4 is two parts.** 4a is the compiler and ends with the byte gate. 4b is the card. Nothing waits for
    the card but Chapter 1's wiring and phase 8.
*   **D21. A later pack's `from` is written under the pack's own chapter id** (re-review R-X1). The first pack's
    `from` stays as it is. No engine code and no data-checker code changes for it. See "A later pack's `from`".
*   **D22. The pack list is read from phase 1** (re-review C-M1, R-M1): `compile.py` reads `packs` of
    `<content>/data/game.json`; from phase 2 `Sources` holds it.
*   **D23. A later pack is written with `"start": []`** (re-review R-M4). A later chapter whose setup would put
    anything into `start` stops the compile.
*   **D24. A quest with `from` takes its name and giver from that draft** (re-review R-M3), as the code does today;
    it may not also write `name`.
*   **D25. The setup key `chapel` becomes `shrine` in phase 5** (re-review R-M6), because `chapel` is one of
    CinderKing's map ids and the boundary check would report it.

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
13. **"After merge 2: the second refactor"** is new (Draft 4 called it "the next step").
14. **Terms:** "time box" and "talk box"; "byte gate" for the test; "option" for the command line; "reader" for Draft
    3's "draft kind"; ids of other documents carry their owner.

## Changed from Draft 4

Draft 4 was re-reviewed once. Its scope, its decisions and its session counts stand. What changed:

1.  **A later pack's `from`** is written under the pack's own chapter id (D21). As Draft 4 had it, the compiled stub
    Chapter 1 could not load beside `P.json`.
2.  **The pack list is read from phase 1** (D22), and the listing rule (D12) and a later pack's `from` and `start`
    are in phase 3, where the first later pack is compiled. `chapter.loads` is a new test: the compiled stub and
    `P.json` go through the engine's own loader.
3.  **The follow-up ids are counted out.** Eight ids come from `FOLLOW-UPS.md`, one for each section. The other 17 of
    the pack's 25 different reply ids are already written in `TALKS.md`.
4.  **The branches are said in full:** which branch is checked out when each card lands, and how V2NS reaches
    `compiler-any-game` before phase 4b.
5.  **Two pattern claims are corrected:** the Tuxemon study's warning to "pick one rule" for overrides is recorded as
    a departure, and RPG Maker is no longer called the only precedent.
6.  **What is lost if phase 7 falls off** is said in "The time box, said once": G8 and the third clause of G6.
7.  **Words:** "the second refactor" for Draft 4's "the next step"; "reader", "step", "stage" and "S2" have one
    meaning each.
8.  **Plan fixes:** the setup's defaults; `pellas-knight`'s name (D24); a later pack's `start` (D23); the setup key
    `chapel` (D25); what phase 2 deletes and keeps; the commit groups; the rule for edits to Half 1's files; rows
    3.4 and 4b.1 to 4b.4; a spot's cell in `load_maps`; the table of Half 1's files; a home for every cut item.
9.  **Drafts 3 and 4 are kept** in `drafts/`, beside this file.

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

### CUJ 4: The sample game has a chest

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

#### The command line, final

```text
python3 tools/story/compile.py <chapter> --out <dir>
        [--root <game sources>] [--content <game folder>] [--maps <folder>]... [--saves <folder>] [--sheet <file>]

python3 tools/story/compile.py P --out <dir>
python3 tools/story/compile.py S --root tools/story/tests/sample-game --content game-v2/test/sample-game --out <dir>
```

*   `--out` is needed and has no default, as today (`compile.py:725`).
*   `--emit`: today the default is `phaser` (`compile.py:721`), so every command in use passes `--emit engine`. From
    phase 2 the default is `engine`. `--emit engine` stays accepted and does nothing, so that those commands still
    run (review D4). `--emit phaser` and `--build` stop with one line naming the branch `prologue-frozen`.
*   `--books` (ignored today, `compile.py:726`) and `--owned` (`:729`, `:749-750`; it feeds only the old emitter) go.
*   `--root` exists today (`compile.py:727`). `--content` is added in phase 1, because the pack list is needed
    there (D22); `--saves` too.
*   A `quotable` path that leaves `--root` stops the compile.
*   **Installing a pack** is a copy by hand, as today: `cp <dir>/<ch>.json <dir>/items.<ch>.json
    <content>/data/story/`. The byte gate compares with the installed files and installs nothing.

### Patterns at a glance

Where a row says "no pattern", the mechanism is this design's own. A cell holds the claim; the reasons for the
departures are in the prose under the table.

| Mechanism | Pattern, or "no pattern" and why |
|---|---|
| The byte gate | No pattern: the author's rule (G5) |
| Ids written in the drafts | Tuxemon rows keyed by a written `slug`; Solarus ids are names someone wrote. Neither makes an id from the words |
| The lost-id check against the kept saves | No pattern. Tuxemon's answer to a renamed id is a save upgrader (`T/tuxemon/save_system/save_upgrader.py`, tuxemon.md:541-543). That is card work in `store.js` and is a Future Improvement; until then the compile refuses to lose an id |
| `- attach:` in a `## mark` section | No pattern: it replaces a match by words with a match by id, the same move as the row above |
| `Sources` | Tuxemon's cross-reference checks (`T/tuxemon/database/validator.py`: `has.db_entry`, `has.file`) |
| `story/quests.json` | Tuxemon's one game-wide mission table, keyed by id (`T/mods/tuxemon/db/mission/`, tuxemon.md:90). Only that is copied. Tuxemon's missions are graphs of steps (tuxemon.md:190-203); the typed quest steps in a row here are the shape the code reads today (Q4) |
| The fourteen strings in `FROM-THE-OLD-GAME.md` (Q6) | No pattern: a one-time move of approved text into the repository |
| The sheet, version 3 (`staging`, `notes`) | No pattern of its own: it is the container for the row below |
| `STAGING` into the sheet | The Tuxemon study: "Keep Tiled for geometry and named spots; write the logic in the story source and join them by name" (tuxemon.md:654-656). Solarus only for "placed things are data, not code" |
| The `begins` flag, set once, listed in `game.json` | Solarus `game:set_value("b905", true)` (`Z/data/maps/87.lua:38`). **A departure from both studies** (RD5); see "Departure 1" below |
| The mark, added by the compiler | No exact pattern. Nearest: Tuxemon's `expand_behavior`, a short line that expands into plain conditions (tuxemon.md:290-292), done at build time as the study advises (tuxemon.md:624-626). Neither project has a tool that adds a condition to every entry of a pack |
| Later packs tried first; the earlier entry is the fallback (2a) | RPG Maker: when several pages' conditions hold, the highest-numbered page is used (the official MZ help, rpgmakerofficial.com, `MZ_help-en/01_09_03.html`). It is the only precedent **for a conditional fallback**; see "Departure 2" below |
| The rules for joining packs: five of them, by list | **A departure, against a warning of the Tuxemon study** (tuxemon.md:660-663: "If we ever stack packs, pick one rule"). No pattern; see "Departure 3" below |
| A later pack's `from` under its chapter id (D21); a later pack's `"start": []` (D23) | No pattern: each fits a later pack to the join the engine already has, with no engine change |
| A later pack's thing is not there until the flag is set | Tuxemon: `create_npc` only while a variable is set (`spyder_paper_town.tmx`, object 158) |
| D11, no two things on one cell | **A departure:** Tuxemon's own case is two signs on one spot (objects 141 and 157). The engine finds only the first thing on a cell (`game-v2/systems/actors.js:235-239`), so the second would never answer |
| Closing a way with a blocking thing (RD7) | Tuxemon object 134, a blocking sign made only while a flag is not set. **Interim.** The studies' real pattern for an exit is a condition on the exit itself: Tuxemon's teleport with `cond3` (tuxemon.md:412-414) and Solarus's door `opening_condition` (solarus.md:260). That needs engine work: the second refactor, item 4 |
| The compile's stops for a later pack (a non-empty `start`, a gate on an old map, a repeated key, unlisted, no `begins`) | No pattern. Each turns an engine load error, or an entry that could never be reached, into a compile error. In the spirit of Tuxemon's validator: fail at check time, not in play |
| Doors: the `*` line stays in the setup as new text (D17) | No pattern: it keeps what the pack holds today |
| The old fit model's failures become warnings (RD4) | No pattern: an interim rule until the stretch |
| The data checker refuses a `begins` flag no earlier pack sets | The fix for Tuxemon's gap: a flag can be read and never set (tuxemon.md:653) |
| The hero from the game folder | Tuxemon's `mod.yaml` names the starting player and sprite. Only that: Tuxemon has no story compiler |
| The schema file | Solarus `EntityData.cpp`: one table of names, fields and what is needed (`S/src/entities/EntityData.cpp:113-128`). **A partial copy, twice over.** In Solarus the loader reads the table too (solarus.md:492); here the engine keeps its own lists until the second refactor. And the field table is copied for commands only: `objects` holds the names of the map object kinds, with no fields for each kind |
| Thing kinds | Tuxemon's NPC `template`, for one idea only: a placed thing names a set of shared values (tuxemon.md:95, :169-174). Tuxemon's template is a set of looks named by a database row. A kind here also carries behaviour (`once`, `loot`, `solid`); that part has no precedent. Solarus's "breed" and "model" only for "the map names the kind"; their values live in Lua, which the study says not to copy (solarus.md:551) |
| `$hero` in a kind | No exact pattern. Nearest: Tuxemon's text placeholders (`${{name}}`, tuxemon.md:470), filled at show time; here at compile time |
| The loot entry's shape | No outside pattern: it copies the entry the cellar's rack has in the pack today (`emit_engine.py:855-859`) |
| The sample game's sources | Solarus's testing quest, a small game kept in the repository to be tested (`S/tests/testing_quest/`; `S/tests/cmake/AddTests.cmake:59`) |
| The boundary check on the compiler | No pattern. Solarus and Tuxemon keep engine and game in separate folders. Ours share `game-v2/` (Half 1's N3) |
| The page fit by the engine's fitter (stretch) | Tuxemon: the engine alone breaks text into pages (`TextFormatter.paginate_translation`, tuxemon.md:469) |

#### Where this design departs from the two studies

**Departure 1: a flag, not a progress value.** Both studies ask for one declared progress value. Solarus's own
answer is one saved key for the whole game (solarus.md:553); Tuxemon's study asks for a declared progress value in
place of loose flag names (tuxemon.md:671-672). This design has one flag for each chapter instead. The reason is the
Prologue: it already sets `left-for-thornwood` (`P.json:4076-4082`), so `P.json` stays byte-identical and one engine
card is enough. A story number needs three cards (revisit.md:242-245) and something to set it. The author kept the
flag knowing this (RD5).

**Departure 2: later packs first, as a conditional fallback.** "The later one wins" has precedents in Tuxemon as
well as RPG Maker, and Draft 4 was wrong to call RPG Maker the only one. Tuxemon has two later-layer-wins rules
(tuxemon.md:51-52): for assets, the last mod listed wins; for database rows, a later mod's row is merged over the
earlier one field by field. Both replace by key, whatever the state of the game. What only RPG Maker has is the
fallback this design needs: the later entry wins while its condition holds, and the earlier one answers otherwise.
Tuxemon's events are no precedent for an order either: every matching event starts, so order picks no winner
(tuxemon.md:347-349), and its two signs on one spot are both gated by hand (tuxemon.md:404-409), which is the
rejected Alternative H. This design also applies the rule beyond event pages: to places, journal lines, locks,
lights and encounters.

**Departure 3: five join rules, where the Tuxemon study says to pick one.** The study lists Tuxemon's three override
rules (assets: the last wins; data: merged by field; event plugins: the first wins) under what not to copy, and says:
"If we ever stack packs, pick one rule. And do not build mod stacking at all until a second game needs it"
(tuxemon.md:660-663). This design does not follow that. With the card of phase 4b, packs are joined under five
rules:

| # | What | Rule | Since |
|---|---|---|---|
| 1 | The six first-true lists | the later pack's entries first | the card of phase 4b |
| 2 | `things`, `triggers`, `gates`, `patches`, any other list | the earlier pack's first; a repeated `id` is a load error | card V2-packs (step 868) |
| 3 | Keyed objects: `scenes`, `quests`, `texts`, `doors`, `from` | joined by key; a repeated key is a load error | the same |
| 4 | `flags` | joined; a repeat is kept once | the same |
| 5 | `start` and the plain values | the first pack's only | the same |

Rules 2 to 5 are in the engine today. This design adds rule 1 and keeps the rest. It does not pick one rule,
because no one rule gives both the hand-over and a working game:

*   "Earlier first, everywhere" is today's rule for lists, and it is the problem P9: a later chapter's talk or place
    is never reached.
*   "Later first, everywhere" breaks gates and things. Every gate of an exit must be open, and the exit's target is
    read from the first gate entry of that exit (`game-v2/systems/walk.js:459`), so a later gate with no `to` would
    make the exit lead nowhere. The first thing on a cell is the one that answers (`actors.js:235-239`).
*   "The later row replaces the earlier one by key", Tuxemon's data rule, is a replacement, not a fallback. It
    would need an id on every entry and would switch the Prologue's entry off for saves that have not begun the
    later chapter.

What this costs, plainly: whoever writes a later chapter must know which rule each list follows. The table in "The
mark" is the one place that says it, and the compile's stops catch the cases where rule 2 or rule 3 would lose an
entry without a word (a thing on a taken cell, a gate on an old map, a repeated key or id). The second sentence of
the warning is also not followed to the letter: packs were stacked before this design (card V2-packs), for chapters
of one game, not for a second game. Getting to one rule is not planned; the second refactor's item 4 (a condition on
exits) removes the gate case and would be the time to look again.

### The Sources object

**Pattern copied:** Tuxemon's cross-reference checks: one helper answers "is there such a person, item, file", and
every check asks it.

One class, `tools/story/sources.py`. It replaces `emit_phaser.Build` everywhere. Appendix A lists every read of the old
builds and which call replaces it.

```text
Sources(content_dir, quests)            quests: the "list" of <root>/story/quests.json, or {} when there is no file
  .npc(person id)    -> {"id", "name", "short"?, "face": bool} or None
  .quest(quest id)   -> the declared quest (see "The quest declarations") with "id" added, or None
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
  .packs             -> data/game.json packs: [{"chapter", "file", "begins"?}]                       (phase 2)
  .earlier(chapter)  -> the packs listed before that chapter, each loaded from <content>/<its file>   (phase 2)
  .others(chapter)   -> every other listed pack whose file exists, loaded the same way                (phase 2)
```

*   The quest and person calls keep the names and return shapes `Build` has (`emit_phaser.py:74-79` adds `"id"` to a
    quest, so `Sources.quest` does too), so the lines that call them do not change.
*   **The pack list, and when it is read (D22).** Phase 1 needs it for the lost-id check, phase 2 for the quest rule
    "`pack` must be listed", phase 3 to know whether a chapter is the first pack or a later one. So it does not wait
    for phase 4a. In phase 1, `compile.py` gains `--content` and one function that reads `packs` from
    `<content>/data/game.json` and loads the listed files. In phase 2 that function moves into `Sources` as `.packs`,
    `.earlier` and `.others`. Phase 4a adds no call to `Sources`.
*   `.earlier` loads the committed pack files, the ones the engine would load. A listed earlier file that is missing
    stops the compile and names it. It never compiles an earlier chapter afresh. `.others` is for the lost-id check
    only: a later pack whose file is not there yet is left out, and the report says so. That is the case when a
    chapter is listed before its first compile.
*   A chapter id listed twice in `packs` stops the compile. So does a chapter id of `sheet`, `script` or `vocab` (see
    "A later pack's `from`").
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
quest step gives, the received line, the journal line). The label "code only" that `sheet.py:41` gives four sections
is removed with the old emitter; their checks stay. An unknown top-level key is an error, as today.

Two forms go in phase 2, in both versions, because nothing can answer them without the old build. `{"kept": true}`
(`sheet.py:66-68`) is an error that says to write the string. The scene quest key `new` (`sheet.py:35`) is an error
that says to declare the quest in `story/quests.json`; its one use was the refusal at `compile.py:189`.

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
| `name` | text | yes, unless `from` is given | The quest's name. Player text: a quote, or `{"new": …}`. With `from` it may not be written (D24) |
| `kind` | `"main"` or `"side"` | yes | The quest type. Copied into the pack |
| `chapter` | string or whole number | yes | The label the pack carries today: `"P"`, `1`. The engine reads it only for `chapter-N` (`cond.js:119-130`). It is not a pack id, and nothing compares it with `packs` |
| `pack` | chapter id | yes | The chapter whose pack holds this quest's record (D16): `"P"`, `"C1"`. It must be a chapter listed in `packs` of `game.json` (read from phase 2, D22). It is not copied into the pack |
| `giver` | person id | no | A scene's `gives_quest` may still name another. With `from` it may not be written |
| `reward` | `{"xp": number, "gold": number}` | no | Given on the last talk step. `gold` is paid only when `pays_gold` is true (`emit_engine.py:508`); otherwise it is ignored, as today |
| `pays_gold` | true or false | no, false | Since phase 3 |
| `from` | path of a draft under `--root` | no | The quest's name and giver are read from that draft's `## quest <id>` section, as the code does today (`emit_engine.py:480-482`; `story/drafts/KEEPSAKES.md:33`). They are approved words of a draft, so they are not checked as quotes; `KEEPSAKES.md` is not in the sheet's `quotable` and does not need to be |
| `steps` | list of steps | no | Without it the quest has no known length, as `pellas-knight` today |

A quest step:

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
(`"kind"`, `"chapter"`, `"pack": "P"`, `"from": "story/drafts/KEEPSAKES.md"`; no `name`, no `giver`, no `steps`). So
the Prologue's own file passes the rules above.

### The setup (`staging`)

**Pattern copied:** the Tuxemon study: write the logic in the story source and join it to the map by name
(tuxemon.md:654-656). This moves the last block of content out of Python.

The setup is `STAGING["P"]` written as JSON, key for key. It is an object with these keys; any other key is an error.
The third column says which function of `emit_engine.py` uses the key today, and where.

| Key | Type | Holds | Used by (`emit_engine.py`) |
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
| `signs`, `scenery`, `looks`, `library`, `chapel` (`shrine` from phase 5, D25) | `{"file", "at": {thing id: "map#spot"}}` | a signs draft and where each of its things stands. `library` is also read by the shelves; `chapel` also holds `candles` | `signs` `:562`; `shelves` `:1603`; `chapel_candles` `:1620` |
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
| Python comments | a `"//"` string beside the entry where the comment says why; otherwise dropped. A `"//"` key is skipped wherever the setup is read, and is allowed in any object of the setup |

Scene numbers are the sheet's own (`"scene": 0` to `7`).

A test loads the new `staging`, turns `ref` and `quest-of` back into `Ref` and `QuestOn`, and compares it with the
Python dict less the folded keys. Then `STAGING` is deleted.

**A sheet with no `staging`, or with some keys missing.** The check at `emit_engine.py:361-363` becomes: such a sheet
gets the default for every key it does not have. That is new code, not what happens today: `emit` reads most keys by
direct index (`st["scenes"]` `:569`, `st["events"]` `:577`, `st["not_data"]` `:606`, `st["gates"]` `:641`,
`st["start"]` `:689`, `st["places"]` `:702`, `st["lights"]` `:703`, `st["title"]` `:716`, `st["doors"]` `:729`,
`self.st["maps"]` `:439`, `self.st["spans"]` `:455`, `self.st["items"]` `:1835`), and a missing key would raise
`KeyError`. So one function, `setup_of(sheet)`, returns the setup with the defaults filled in, and the lines that
index it do not change.

| Key | Default |
|---|---|
| `start`, `places`, `triggers`, `patches`, `lights` | `[]` |
| `maps`, `gates`, `spans`, `events`, `not_data`, `scenes`, `doors`, `items` | `{}` |
| `title` | the chapter id, with a warning in the report: "the setup has no title" |
| every draft key (`signs` to `tips`, `cellar`, `thoughts`) | not there: its reader returns nothing, as today (`self.st.get(...)`) |

The two places that index `st["events"]["cover"]` (`:618`, `:668`) are reached only when the sheet has a cover
event; with no `cover` in the setup they report an error that names the event.

In phase 5 the place names that are left in code join the setup:

*   `cellar` gains `"id_prefix": "cellar-"` (`:833`, `:841`).
*   The key `chapel` is renamed `shrine` (D25), its `candles` gains `"id": "chapel-candles"`, and the function
    `chapel_candles` becomes `shrine_candles`. The headings it looks for in the draft (`## chapel-candles-before`,
    `-light`, `-after`; `:1632`) and every `"chapel-candles-" + …` literal (`:1641-1655`, `:1699`) are built from that
    `id`. The draft file and the thing ids in the pack do not change.
*   `thoughts.who` goes and is read from `Sources.hero`.

The readers keep their shape.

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

*   **Reply ids today** (run). The Prologue's pack has 63 replies; 42 carry an id, and 25 of those ids are
    different (one reply id may sit under several talks: `pella-thrushcombe.anything-to-eat` is in five). The 25 come
    from two files:
    *   **17 are already written.** A `## reply <person> <name>` heading in `story/drafts/TALKS.md` gives
        `<person>.<name>` (`emit_engine.py:1153`): `orwyn.wardens`, `pella-thrushcombe.knight` and the rest. Nothing
        changes for them.
    *   **8 are made from words,** one for each of the eight sections of `story/drafts/FOLLOW-UPS.md`
        (`emit_engine.py:980-981`): the person, the reply's words, and the heading's condition when it has one. Two
        headings may share their words and differ in the condition: `orwyn: Tell me about my father
        (active:lost-things)` and `… (done:lost-things)` are two sections and give two ids.
*   **Follow-up replies.** Each of the eight sections gains exactly one line `- id: <id>`, holding the whole id as
    the pack has it today (`- id: orwyn.tell-me-about-my-father.done-lost-things`). One section gives one id,
    however many replies carry it. It must start with the section's person id and a dot. The emitter takes the
    written id; `emit_engine.py:980-981` goes. The section parser (`:926-956`) learns the `- id:` line.
*   **Keepsakes.** The table in `story/drafts/KEEPSAKES.md` gains `id` as its 11th column, after the ten there are,
    because the table is read by position (`emit_engine.py:1414-1424`). It holds today's slug (`old-horseshoe`). The
    emitter takes it; `:1417` goes. The thing stays `ks-<id>` and the item `<id>`.
*   **`## mark`.** A `## mark` section of `story/drafts/TALKS.md` gains `- attach: <reply id> [<reply id> …]` in
    place of `- ask: <words>`. Today's one section (`TALKS.md:27-30`) matches two replies by their words
    (`emit_engine.py:1086-1090`; run): the two follow-up sections named above. So it gets both ids:
    `orwyn.tell-me-about-my-father.done-lost-things` and `orwyn.tell-me-about-my-father.active-lost-things`. An id
    that no reply has stops the compile. The field pattern at `emit_engine.py:1050` gains `attach` (and `hero` in
    phase 5).
*   **`reword`** finds a talk by its person and conditions, not by words. **Thoughts** no longer match words at all
    (`:1343-1346`). Neither changes.
*   **`conds.py`** accepts `.` in an id, because a reply id has dots and a later condition may name one.
*   **Checks in every compile:** a follow-up section with no `- id:`, a keepsake row with no id, and the same id
    twice in one chapter each stop the compile and name the file and the section.

**The lost-id check** (RD3, D15). No pattern; see "Patterns at a glance".

*   The compile reads every `*.json` in the kept-saves folder: `--saves <folder>`, or `<root>/tests/saves` when it
    exists. For CinderKing that is `tests/saves/`, Half 1's eight kept saves. A game with no such folder is not
    checked, and the report says so.
*   **Which packs are searched** (D22): the pack being written, and every other pack that `packs` of
    `<content>/data/game.json` lists, each read from its committed file. From phase 1 `compile.py` reads that list
    itself; from phase 2 it is `Sources.others`. When the Prologue is compiled, that is the Prologue's new pack alone.
    When the stub Chapter 1 is compiled in its tree, it is the new `C1` pack and the tree's `data/story/P.json`, so
    the Prologue's ids in the kept saves are found.
*   **What is searched,** for each save (`save: 2`):
    *   every id in `asked` must be the `id` of a reply: `talks.<person>[i].replies[j].id`. A reply under another
        reply's `then` would count too; the Prologue has none (run);
    *   every id in `used` must be the `id` of an entry of `things` or `triggers`;
    *   every flag in `flags` must be in the `flags` list of one of the packs.
*   A miss stops the compile and names the save, the list and the id.
*   Today all of them are found by exactly these three rules: 54 `asked`, 57 `used` and 93 `flags` entries over
    the eight saves, none missing (run, 1 Dec).
*   Why here and not only in Half 1's `lift.saves`: the engine's save loading drops unknown items, quests and maps
    (`game-v2/core/store.js:111-155`), but it keeps an unknown `asked` or `used` id silently. A renamed reply would be
    askable again and no test would say so.
*   There is no `- was:`. An id may change only when the author says so; the kept save is then made again.

No id changes, so the pack does not change.

### Chapters hand over

**Pattern copied.** Neither North Star has chapters (solarus.md §5; tuxemon.md §4). The rows of "Patterns at a
glance" from "The `begins` flag" to "The data checker refuses", and the three departures under that table, say what
each rule copies and where it departs.

#### What the engine has today

All of it run.

*   A flag is set and never cleared: there is `set-flag` and no verb to clear one (`game-v2/core/effects.js:8`). This
    is CinderKing's own property; Tuxemon and Solarus can clear a value. The design leans on it: a flag that begins
    Chapter 1 is still true in Chapter 3.
*   The Prologue already sets Chapter 1's flag. The second gate of the east road shows the cover `ch1` and then runs
    `set-flag: left-for-thornwood` (`game-v2/data/story/P.json:4076-4082`). Kept save 7 does not have the flag; kept
    save 8 has it (`tests/saves/P-7-road-open.json`, `P-8-end.json`).
*   Packs are joined with a later pack's entries last (`content.js`, `_mergePacks`). `start` and the plain values
    come from the first pack only. A flag that two packs list is kept once and is no error (the `flags` branch, today
    `:148-155`). A keyed object (`scenes`, `quests`, `texts`, `doors`, and also `from`) is joined by key, and a key
    that an earlier pack has stops the load (the "Other objects" branch, today `:186-193`).
*   The loader reads `chapter` and `file` of a `packs` entry and ignores any other key (`content.js:51-54`, `:79`). So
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

1.  **The first pack has no `begins` and gets no mark.** It is compiled exactly as today. `game.json` changes only
    when Chapter 1's pack is listed.
2.  **Every later pack names one `begins` flag.** The compiler reads it from `<content>/data/game.json`. A chapter
    that is not listed there does not compile; the message prints the line to add (D12, from phase 3).
3.  **The compiler marks a later pack** as the table in "The mark" says (D7).
4.  **Nothing new sets the flag.** An earlier chapter's content does, with `set-flag`.
5.  **Later packs are tried first** in the six first-true lists (the card, D8).
6.  **The data checker holds the line across packs** (below).
7.  **Nothing clears a `begins` flag.** Today nothing can. A card that ever adds a verb to clear a flag must add the
    check that it never names a `begins` flag.
8.  **A later pack's `from` is under its own chapter id, and its `start` is empty** (D21, D23; the two sections
    after "The mark").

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
| `from` | by key, as the row above. Every compiled pack has it, so a second pack with the same three keys would stop the load | nowhere. A later pack writes its three fields one level down, under its own chapter id (see "A later pack's `from`") | — |
| any list entry with an `id` (`things`, `triggers`, `patches`) | a repeated id stops the load (`content.js`, "Other lists" branch) | — The compile stops on an id an earlier pack has | — |
| `start` | the first pack's only | nowhere. A later pack is written with `"start": []`. The compile stops when a later chapter's setup would put anything into it, and says to use a trigger instead, or the gate that sets the flag (see "A later pack's `start`") | — |
| `flags` | joined, none twice | the `begins` flag is added, in the order of `story/flags.json` | — |

How the mark is written:

*   No `when` becomes `"<flag>"`. A string becomes `["<flag>", "<string>"]`. A list gets the flag first. A list is
    "all must hold" (`game-v2/core/cond.js:78-82`). The same for `show`.
*   **"Already has the flag"** means: the condition is exactly the flag, or it is a list with the flag as one of its
    own members. Such an entry is left as it is. `not:<flag>`, or the flag inside any other form, does not count: the
    entry still gets the mark. It can then never be true, and the compile warns.
*   The `if` conditions inside a script are not marked: a script is reached only through a marked entry.
*   The mark is one function. It does not know which lists are first-true: it marks every list to which the table
    gives a place for the flag (a `when`; for things, `show` and `says`). Replies have a `when` too and are not
    marked, as the table says. The first-true names are written in two places only, the card's code and its step
    test: five names in the list `FIRST_TRUE`, and `talks` in a branch of its own.
*   It runs when the lists are complete and before the used flags are collected (`emit_engine.py:701-712`), so that
    the `begins` flag is counted as used. A flag that is used and not in `story/flags.json` is an error (`:2497`).
*   The patches are made later (`:731`) and are marked there.
*   For the first pack the function is not called, so the Prologue's bytes cannot change.

#### A later pack's `from`

Re-review R-X1, a Blocker. It is fixed in the compiler, with no engine code.

*   **The problem** (run). The emitter writes `"from": {"sheet": …, "script": …, "vocab": 1}` into every pack
    (`emit_engine.py:717`). The join treats `from` like any other keyed object, so the second compiled pack stops
    the load: `C1.json: from has the id "sheet", already in an earlier pack` (`content.js:186-193`). Step 868 never
    showed it, because its second pack is made by hand and has no `from`. Draft 4's stub could not have loaded
    beside `P.json`.
*   **The fix (D21).** The first pack's `from` is written exactly as today. A later pack's `from` holds the same
    three fields one level down, under the pack's own chapter id:

    ```json
    "from": { "C1": { "sheet": "story/sheets/C1.json", "script": "story/STUB-C1-SCRIPT.md", "vocab": 1 } }
    ```

    The join then adds one key, `C1`, to the first pack's `from`, and finds no repeat.
*   **Tried** (run, 1 Dec): `_mergePacks`, copied as it is from `content.js:122-199`, on `P.json` and a second pack.
    It was run on the file before V2NS's change and again on the file after it, with the same results. With the
    same three keys it throws the error above. With the chapter id as the key it loads, and the joined
    `from` is the Prologue's three fields and `"C1": {…}`. With one pack the joined pack still equals `P.json`.
*   **Why this one.**
    *   No engine code changes. The card of phase 4b stays as planned, and the stub loads from phase 3, before the
        card exists.
    *   `P.json` is the same bytes: the first pack takes the code path of today (rule 1).
    *   Half 1's data checker needs no change. It asks only that each pack has a key `from`
        (`game-v2/test/data-check.mjs:38-39`, `:113-114`), and a later pack has one.
    *   Python's `PACK_KEYS` and the order of the keys stay (`emit_engine.py:32-33`, `:2157`;
        `tools/story/tests/test_emit_engine.py:65`). Only the check at `:2167` learns the later form: for the first
        pack the three keys, for a later pack one key, the chapter id, holding the three.
    *   Nothing in the engine reads `from` (run: a search of `game-v2/core/`, `game-v2/systems/`, `game-v2/pages/`
        and `game-v2/main.js`). The pack still says which sheet and script it was compiled from.
*   **What it costs.** The key has two shapes, by the pack's place in `packs`, and the joined `from` mixes the first
    pack's three fields with one key for each later pack. Nobody reads it, so nothing breaks; `tools/story/README.md`
    says so (row 4a.10).
*   **Two stops keep it safe:** a chapter id listed twice in `packs`, and a chapter id of `sheet`, `script` or
    `vocab`, each stop the compile.
*   **Not chosen.** Leaving `from` out of a later pack also loads (run). But then the data checker and `validate`
    would each need an exception for a missing key, the first in a file of Half 1's, and the pack would no longer say
    where it came from. Teaching the join "`from`: the first pack wins" is one condition at `content.js:134`, but it
    is engine code, on a card, and the stub could then not load before phase 4b.
*   **Tests.** `chapter.from` and `chapter.loads` (phase 3); `lift.chapters.saves` (phase 4a); step 927's
    `from.joined` and `saves`.

#### A later pack's `start`

Re-review R-M4. The emitter always writes `start` (`emit_engine.py:689`, `:719`), and `validate` (`:2161`) and the
data checker (`data-check.mjs:113`) ask for the key in every pack. The engine runs the first pack's only.

*   **A later pack is written with `"start": []`** (D23).
*   What would go into a chapter's `start`: the setup's `start` list, and the `intro` and `tutorial` pages of the
    setup's `voice` draft, which `thoughts()` appends to it (`emit_engine.py:1383-1394`).
*   **The stop.** For a later pack, a setup `start` that is not empty, or a `voice` draft with an `intro` or a
    `tutorial`, stops the compile. The message says the lines would never run, and says to use a trigger instead, or
    the gate that sets the flag.
*   The other parts of `voice` (`before`, `reword`) and the key `thoughts` are allowed in a later pack. They change
    talks and things, which are marked.

#### Things

Read: `thingsOn` (`story.js:82-99`), `entryFor` (`:141-150`), `game-v2/systems/reach.js:38-39`,
`game-v2/systems/walk.js:351-354` (the thing lookup), `game-v2/systems/actors.js:235-239` (the thing loop).

*   A thing whose `show` is false stays in the list, with no picture and not solid (`story.js:91-95`). The engine
    keeps it "so A on its spot can still answer". So the flag in `show` alone is not enough.
*   A thing answers with the first true entry of its `says`. With none, the hint arrow does not offer it and A does
    nothing. So the flag in each `says` entry alone is not enough either: a thing is solid unless told otherwise
    (`story.js:95`), and it would stand in the way unseen.
*   **So a thing gets both** (D9). Before the flag: not drawn, not solid, no arrow, no answer. A thing with no `says`
    entries gets the flag in `show` only.
*   **Two things on one cell** (D11). The first thing on a cell is the one found (`actors.js:235-239`), and things
    keep pack order, so that is the earlier pack's. A later pack's thing on the same cell would never answer. The
    compile resolves each thing's `at` to its map and cell, compares cells, stops, and names both things. Two spots
    with different names on one cell are caught too.
*   **Where the cell comes from.** `load_maps` keeps only the names of a map's spots today
    (`emit_engine.py:321-352`), so the check cannot be written on it as it is. Row 4a.3 makes `load_maps` keep each
    spot's cell as well: the `.tmj` object's `x` and `y`, each divided by the map's tile size and rounded down, which
    is the engine's own rule (`game-v2/core/tiled.js:70-71`, `:108-109`). The spot names it returns do not change,
    so nothing else that calls it changes.

#### Gates

Read: `gateAt` and `closedBlocks` (`story.js:159-200`), `walk.js:448-465` (the exit block), `cond.js:16-19`,
`:78-82`.

*   A gate is closed while its `until` is false. A gate that should not exist before its chapter must be open then:
    open when "the chapter has not begun, or `until` holds".
*   The condition language cannot say that. A list is "all must hold", and `not:` wraps one condition. There is no
    "or". So no rewriting of `until` carries the mark.
*   Gates are not a first-true list either. Every gate of an exit must be open to pass. A later pack can add a closed
    gate. It can never open an earlier pack's.
*   The exit's target is read from the first gate entry of that exit (`walk.js:459`). If the card put a later pack's
    gates first, an exit whose later gate has no `to` would throw "exit leads nowhere" (`:460-462`). **So the card
    leaves `gates` in pack order.**
*   **The rule (D10).** A gate of a later pack is written as it is, unmarked. It is allowed only on a map that no
    earlier pack uses. A map is "used" by a pack that names it in a place, a thing, a trigger, a gate's `map`, a
    light, a lock, an encounter or a patch; a gate's `to` does not count. On any other map the compile stops.
*   **Closing a way on an old map (RD7, interim).** The message says: block the way with a solid thing that has a
    `show`; the mark then keeps it away until the chapter begins. A thing blocks one cell, not a whole exit. It is a
    workaround. The proven pattern is a condition on the exit itself; it is item 4 of the second refactor.
*   What this leans on: the player cannot stand on a later chapter's own map before that chapter begins. For Chapter 1
    it holds: the only way to Thornwood is the east gate, and its `do` sets the flag first. The compiler does not
    prove it.

#### Maps are not marked

A door is part of the map file, not of a pack. A door added to a Prologue map for a Chapter 1 room is open at once,
and the room is then empty until the flag is set. A lock written in the later pack would itself be marked and so
could not hold the door shut before the chapter. Nothing checks this. Whoever writes the chapter's sheet must not add
such a door before the chapter is wired; that is Claude, and it is a row of "Risks and Mitigations".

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
| `start` | Only the first pack's runs | A trap for Chapter 1, caught: a later pack's `start` is always empty, and the compile stops when the chapter's setup tries to fill it |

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
| Root | `<tmp>/root/story/`: a copy of `story/sheets/`, `story/drafts/` and the `.md` and `.json` files of `story/` (not `story/art/`). Then the stub's sheet, script and drafts are copied in. The stub's quests are merged into the `list` object of the copy of `quests.json`, and its flags into the `flags` object of the copy of `flags.json` (`{"flags": {…}}`, `compile.py:744`). `<tmp>/root/tests/saves` is a copy of `tests/saves/` |
| Content | `<tmp>/content/data/`: a copy of `game-v2/data/`, with the committed `data/story/P.json` in it. `<tmp>/content/assets` is a link to `game-v2/assets`. In the copy's `data/game.json`, `packs` gains `{ "chapter": "C1", "file": "data/story/C1.json", "begins": "left-for-thornwood" }` |
| The command | `python3 tools/story/compile.py C1 --root <tmp>/root --content <tmp>/content --out <tmp>/out` |
| Installed | `cp <tmp>/out/C1.json <tmp>/content/data/story/C1.json`. The stub has no new items |

**Why the phase 3 compile passes its own checks.**

*   The tree lists `C1` from phase 3 on, and phase 3 is where the compiler starts to ask for the listing (D12). `C1`
    is the second entry of `packs`, so it is a later pack: its `from` is under `C1` and its `start` is `[]`.
*   The lost-id check finds the kept saves' Prologue ids in the tree's `data/story/P.json`, which is a listed pack
    (D22). Draft 4 read no pack list before phase 4a, so every Prologue id would have looked lost.
*   The quest rule "`pack` must be listed" finds both `P` and `C1`.
*   `chapter.loads` then puts the tree's `P.json` and the installed `C1.json` through the engine's `loadContent`.
*   In phase 3 the stub's entries carry no mark yet: the mark is phase 4a. Nothing loads the stub in a game before
    phase 4a's suite tests, so an unmarked stub is seen only by the Python tests and by `chapter.loads`.

`game-v2/data/game.json` itself is not changed in Half 2.

What the stub holds. Phase 3: one new quest (talk, talk) given by Pella; one trigger; a journal line at
`stage:the-restless-crypt:1`, which is words for a quest of the Prologue's pack. That journal line is written as a
scene event, `{"event": "journal", "quest": "the-restless-crypt", "stage": 1, "text": …}`
(`emit_engine.py:1814-1826`). A scene's `journal` section is not used for it: that form wants one page for every
stage of the quest (`compile.py:293-300`). Phase 4a adds: a talk with no condition and a place for Pella, a notice on
a free cell of `brindlemere`, a light and a journal line.

One test needs a map that no earlier pack uses (`begins.gate`). The kept stub has no such map, and the default tree
gets none, so that the suite's tests load CinderKing's maps only. For that one test `stub_tree(tmp, own_map=True)`
copies the sample game's `sample-yard.tmj` into the tree's `data/maps/` as `stub-road.tmj`, with its `id` set to
`stub-road`, and adds `stub-road` to `maps` in the tree's `game.json`. The compile reads only the object names of a
map, so the copy's pictures do not matter.

#### The card

One card, written by Qwen from Claude's card folder. The folder follows the card format
(`docs/designs/card-machine/BRIEF.md:63-69`), in the form Half 1's `sprints/cards/v2-save-key/` has. Paths that start
with `plans/` are the same files as seen by the card pipeline (see "A card folder's two paths" in "Words used
here").

| | |
|---|---|
| Round | **V2LP**. Free (run): not in `sprints/queue.json`, `sprints/ready/`, `~/Work/localAI/bench/coding-semi/runs/` or `~/Work/localAI/bench/q1/runs/`. V2LF and V2LF2 are taken (`sprints/queue.json:1175`, `:1203`) |
| Folder | `sprints/cards/v2-later-first/`; in a card's own commands, `plans/v2-later-first/` |
| Card step | 927, one card step. 926 is the last of V2NS (`sprints/queue.json:1600-1610`) |
| File changed | `game-v2/core/content.js` only: `_mergePacks` and its comment |
| Change 1 | A list `FIRST_TRUE = ['places', 'journal', 'locks', 'lights', 'encounters']`. In the "Other lists" branch, for a key in that list the later pack's entries go ahead of what is joined so far, in their own order. Every other list (`things`, `triggers`, `gates`, `patches`, any new key) is joined as today, the later pack last. `flags` as today |
| Change 2 | In the `talks` branch, a person's talks from the later pack go ahead of the joined ones |
| Not changed | The repeated-id errors; the "Other objects" branch, and so how `from` is joined; `start` and the plain values; the copy-before-join rule; `loadContent`. `begins` is not read |
| With three packs | The order is third, second, first: each later pack goes ahead in turn |
| Where in the file | The branches are named by their comments (`// flags: skip duplicates`, `// Other lists`, `// talks: join the lists`, `// Other objects`). They are at `:148-155`, `:156-166`, `:175-185`, `:186-193` in the file as V2NS leaves it: its step 924 added two lines above them (`:58-59`), and that file landed in the working tree on 1 Dec. The card's page cites the lines again when it is written |

The card folder:

| File | Holds |
|---|---|
| `00-OVERVIEW.md` | Why; the table of card steps; "queue after V2NS has landed"; the tests; fail-then-pass; the older test it breaks and the repair; "After landing (Claude)"; the queue entry |
| `chunk-927.md` | The page, in the form of `v2-save-key/chunk-924.md`: the title, "Change `core/content.js` only", why, what to do (Change 1, Change 2, Not changed), the test line, the reference diff |
| `chunks.json` | `[{"id": "chunk-927", "file": "chunk-927.md", "feature": "engine-v2", "integration": false, "title": "core/content.js: later packs first in the first-true lists", "touches": ["core/content.js"], "test": "node plans/v2-later-first/tests/step-927.mjs"}]` |
| `sprint.json` | `{"round": "V2LP", "theme": "engine-v2", "steps": [927]}` |
| `tests/step-927.mjs` | The step test, in Node. Its checks are in Appendix B |
| `assets/P-7-road-open.json`, `assets/P-8-end.json` | Copies of kept saves 7 and 8 (the runner's build has no `tests/saves/`). The precedent is `sprints/cards/v2-save-key/assets/P-6-morning.json` |
| `assets/C1.json` | The compiled stub pack, copied from `<tmp>/out/C1.json`. It carries the compiler's marks and its `from` under `C1`; nothing is written by hand |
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

**The order** (phase 4b). Points 2 to 5 are plan rows 4b.1 to 4b.4. Point 1 is what must be true before row 4b.1
starts; it has no row of its own.

1.  **Before anything.** Phase 4a is done. V2NS has landed, its `after-landing.patch` is applied and committed on
    `engine-rework`, and `compiler-any-game` has merged `engine-rework`, so that Half 2's branch holds
    `core/content.js` as V2NS leaves it. The main checkout is on `compiler-any-game`. ("The branches", in the plan,
    says how.)
2.  **Row 4b.1.** Claude writes the card folder. On a scratch copy of `game-v2/` step 927 fails on the code as it is
    and passes with the reference. With the reference and this card's `after-landing.patch`, every landed step test
    and every review test passes. The card folder is committed, on `compiler-any-game`.
3.  **Row 4b.2.** Claude adds the queue entry and commits `sprints/queue.json`. Then, with the main checkout shown to
    be on `compiler-any-game`, Claude writes the marker `sprints/ready/V2LP`. The marker is not committed, as no
    marker is.
4.  **Row 4b.3.** The card lands. The card pipeline copies `core/content.js` into the main checkout, runs every
    landed card's step tests again, and commits the engine file on the branch that is checked out, which is
    `compiler-any-game` (`sprints/v2pipe.sh:9-21`). In that run it prints one line,
    `FAIL plans/v2-packs/tests/step-868.mjs`. That one line is expected; the pipeline does not stop on it (`:15`).
5.  **Row 4b.4.** In the same session Claude runs `patch -p1 < sprints/cards/v2-later-first/after-landing.patch`,
    then step 868, step 927, every landed step test, the review tests, the byte gate and
    `node tests/run.mjs --v2 --game game-v2 --only story,lift`. The patched test goes into one commit, the next after
    the pipeline's.

Phase 5 does not wait for point 4. Chapter 1's wiring and phase 8 do.

### The names seam

**Pattern copied:** Tuxemon's `mods/tuxemon/mod.yaml` names the starting player and sprite. Half 1 did this for the
engine.

| Today | Becomes |
|---|---|
| `"who": "rowan"` in the emitter (about 17 lines) and the `rowan` checks in `validate` (`:2216`, `:2283`) | `Sources.hero["id"]` |
| The draft field `- rowan: <mood> \| <words>` (`:1101`, `:1155`; seven lines, all in `story/drafts/TALKS.md`: `:45`, `:63`, `:71`, `:80`, `:96`, `:117`, `:195`) | `- hero:`. The seven draft lines are edited; no player word changes. The field pattern at `:1050` gains `hero` and loses `rowan`. A line `- rowan:` then stops the compile and names the line; that is new code, because a field the pattern does not know is passed over without a word today |
| "Rowan" in the plain-words conditions (`conds.py:169-177`) | the hero's name, passed in |
| `rowan`, "Rowan" and `portraits:rowan-…` in `storytree.py` (`:50`, `:66`, `:100-151`, `:212-228`, `:419-425`, `:497`) | the hero's id, name and portrait, read from the game folder. `storytree.py` takes `--content` since row 3.5 |
| `ASSUMED` (`:261-303`) | the sheet's `notes` (phase 3) |
| The prose of the event handlers (`:580`, `:584`, `:586`, `:621`: "Orwyn at the gate", "enter brindlemere from rowan-house") | built from the entry's own fields |
| `"cellar-"` in the cellar reader (`:833`, `:841`) | the setup's `cellar.id_prefix` |
| The setup key `chapel`, read as `self.signs("chapel")` (`:562`) and `self.st.get("chapel")` (`:1620`); the candle reader's `"chapel-candles…"` literals and its messages (`:1628-1655`, `:1699`) | The key becomes `shrine` (D25). The literals are built from `shrine.candles.id`, and the messages name the setup key |
| Prologue words in messages and docstrings | reworded |
| The help text at `compile.py:727` ("the CinderKing repo") | reworded |

**Why `chapel` must go** (re-review R-M6). The boundary check takes every map id of six letters or more as a game
word (`tests/lift.mjs:54-58`, `LONG_WORD` at `:29`), and `chapel` is one of CinderKing's map ids
(`game-v2/data/game.json:53`). The word is matched at a `-` or a `.` as well, so `"chapel-candles-"` and
`"chapel.candles.at"` count. Draft 4 moved only the thing id and said "none of these words is a game word"; that
was wrong for `chapel`.

A rough count, to see what else is left (run, 1 Dec: both games' words, by Half 1's rule, searched in
`tools/story/*.py` outside `STAGING` and `ASSUMED`, with `#` comments dropped by a simple rule and docstrings not
dropped): `rowan` in `emit_engine.py`, `conds.py` and `storytree.py`; `chapel` 16 times, `rowan-house` twice, and
`brindlemere`, `orwyn` and `brass-key` once each, all in `emit_engine.py`. Each has a row above. No other file has a
hit.

What stays, and is for the second refactor: the handlers that know the events `storm`, `night` and `wear-line` by
name (`:577-599`), the cellar reader and the candle reader as readers for one place each, `SIGN_WORDS` and `LONG_OK`
(`:2548-2549`). `storm`, `night`, `wear-line`, `cellar` and the words of `SIGN_WORDS` are not game words under Half
1's rule. `LONG_OK` holds the first words of one Prologue tale, "Three hundred years ago", which has no game word in
it. So no line of `tests/boundary-allow.txt` is planned. If the real check, once it can read Python, finds a word
this count missed, the line is reworded; an allow-list line is the last resort and must name the second refactor.

### The talk-box check

*   **Today.** `fit.py` models the old game's talk box. The compile reads the box's six numbers from the old build
    (`compile.py:60`), measures each talk page (`:441-448`) and each reply (`:368-374`, `emit_engine.py:988-990`), and
    `fit_check` measures things, follow-ups and scripts (`emit_engine.py:2501-2545`). A page that is too tall, or a
    reply that is too long, is a compile error.
*   **From phase 2 (RD4).** The six numbers come from `fit.DEFAULTS` (`fit.py:17`), the same six. Every "too tall"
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
needed. **A partial copy, twice over,** said plainly. First, in Solarus the loader reads the same table. Here, in
Half 2, the compiler and the data checker read it and the engine keeps its own lists (`effects.js:8`, the handlers of
`game-v2/main.js`, `story.js:353`, `tiled.js:74-112`, `cond.js`). Nothing in Half 2 holds the engine to the file.
That is item 1 of the second refactor. Second, the table of fields is copied for commands only: `objects` is a list
of names, with no fields for each map object kind, where Solarus's table has them for every kind. The Tuxemon study
warns against checking at start-up on a handheld (tuxemon.md:667-670); a lookup is not a check, and Solarus does
check at load (solarus.md:492).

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

**Pattern copied:** Tuxemon's NPC `template`, for one idea: a placed thing names a set of shared values. The
behaviour a kind carries (`once`, `loot`, `solid`) has no precedent there. `$hero` and the loot entry's shape have no
outside pattern either (see "Patterns at a glance").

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
unit tests run on it and on `game-v2/data` (review D6). The sample game's hero has the id `tamsin`, and its one
person is `keeper-wren` (`game-v2/test/sample-game/data/cast.json`, Half 1's).

| Phase | File | Holds |
|---|---|---|
| 2 | `quests.json` | `sample-errand`: `"pack": "S"`, talk `keeper-wren`, fetch, talk `keeper-wren`; reward 20 XP, 5 gold |
| 2 | `titles.json`, `flags.json` | as CinderKing's, for the sample |
| 3 | `sheets/S.json`, `SAMPLE-SCRIPT.md` | version 3, one scene, no `staging` part at all; the keeper's lines |
| 5 | `sheets/S.json` | gains a `staging` part that holds one key only, `start`: one line said by the hero. Every other key takes its default |
| 7 | `sheets/S.json` | its `staging` is filled out: the title, the start (the errand turned on), Keeper Wren's place, the encounters, `containers`. `quests.json` gains `pays_gold` and the fetch step's `find` |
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
(`tests/lift.mjs:204-258`) changes in two of its seven play-through steps: step 5 also presses A on the parcel, and
step 6 no longer asks that the bag has lost the chest's item. It stays seven steps and is the judge. All three are
changes to files Half 1 made, not added lines; rows 7.6 and 7.7 make them in one commit.

### The boundary check on the compiler

**Pattern copied:** none. Ours share `game-v2/` (Half 1's N3), and the check, built in Half 1, guards the line.

Half 1's rule and code (`tests/lift.mjs`: `gameWords`, `blankComments`, `findWords`, `applyAllow`) with a third
comment form for Python. A `#` to the end of the line is blanked, and so is a docstring: a string that is the first
statement of a module, class or function. They are found in the same single pass that finds strings, as
`blankComments` does for JavaScript, so a `#` inside a string is not taken for a comment. Every other string is
searched. This changes Half 1's `blankComments`: it gains a second argument, the language, and its JavaScript path
stays as it is.

*   **Files read:** `tools/story/*.py`; from phase 6 also `game-v2/core/schema.json`.
*   **Files not read:** `tools/story/tests/`, `tools/story/out/`.
*   **Words:** CinderKing's and the sample game's, as Half 1 collects them. Among them is every map id of six
    letters or more, which is why the setup key `chapel` is renamed (D25).
*   **Allow-list:** `tests/boundary-allow.txt`. No line is planned for the compiler. "The names seam" lists the words
    a rough count found and what becomes of each, and says what is done if the real check finds another.

### Guards

| Guard | Catches | Runs |
|---|---|---|
| The byte gate | any change to the Prologue's pack or items | at every commit; in the suite as `lift.compiler.gate` |
| The byte gate with no old build (`HOME` set to an empty folder, `CK96A_BUILD` to a folder that is not there) | a read outside the repository | from phase 2 |
| The compiler's unit tests | a broken check | at every commit; in the suite as `lift.compiler.unit` |
| The staging comparison | a slip in the one move | once, in phase 3 |
| The id checks | a missing or repeated id | every compile, from phase 1 |
| The lost-id check | an id a kept save holds that the listed packs lost | every compile, from phase 1 |
| `chapter.loads` | a compiled later pack that the engine's loader refuses beside the first (the `from` key, a repeated key or id) | the unit tests, from phase 3 |
| The compile's stops for a later pack | a setup that fills `start`, a gate on an earlier map, a thing on a taken cell, a repeated key or id, no listing, no `begins` | every compile: the listing from phase 3, the rest from phase 4a |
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
| **The time box.** The plan counts 6.25 sessions. Half 2 has 7 if Half 1 takes 3, and 6 if it takes 4 | In the second case phase 7 goes, and with it G8 and the third clause of G6: "engine done" is then not reached at merge 2. The author decides at the kill point. See the prose under this table | the phase table; "The time box, said once" |
| A later chapter's entry is live in the Prologue | The mark goes on every entry the table names. The mark function is unit-tested on a hand-made pack with one entry of every list. The Prologue play-through and the kept saves run with the stub listed | `begins.every`; `lift.chapters.play`; `lift.chapters.saves` |
| The card changes which entry wins in the Prologue | With one pack the join does nothing. The step test checks the one-pack case on both games; the play-through runs after the card lands | step 927 `one-pack`; `story.play.P` |
| The card reorders a list that is not first-true | It names five lists, and `talks` in a branch of its own; every other list is joined as today, and the step test checks four of them by name | step 927 `lists.kept`, `gate.to` |
| The card waits on Half 1's V2NS (same file) | Phase 4a does not wait, and neither does phase 5. Only Chapter 1's wiring and phase 8 wait | the order in "The card" |
| Step 868 fails between the card's landing and its patch | One expected line in the pipeline's output; the patch is applied in the same session | "The card", points 4 and 5 of "The order" |
| A later chapter needs a gate on an old map, or new words for an old thing | The compile stops with the reason and the workaround (RD7). OQ1 names the card for the second | `begins.gate`; `begins.cell` |
| The player reaches a later chapter's map before its flag is set | Not proven by the compiler. For Chapter 1 the only way in sets the flag first | the play-through, at wiring |
| A door added to an old map opens onto an empty room | Not checked. Claude writes the sheets and the map requests, and adds no door for a later chapter before that chapter is wired | review of the chapter's map change |
| Chapter 1's first compile changes `P.json` | Known now: the two east-road entries of OQ2. Not in Half 2 | the byte gate, at wiring |
| The shorter lists (five people, not 53) make a Prologue check fail | The name is added to the game's data. The pack cannot change | the byte gate, phase 2 |
| The one move of `STAGING` hides a slip | A test compares the JSON with the Python dict before the dict is deleted | the staging comparison; the byte gate |
| A draft edit (`- id:`, `- hero:`, `- attach:`) changes a player word | Each edit is a line the player never reads | the byte gate |
| The lost-id check stops a compile for an id that is meant to go | The message names the save. The author decides; the kept save is made again with `--save-at` | `ids.lost` |
| Old-box warnings pile up in Chapter 1's report and hide real ones | They carry the words "by the old game's box" and sit in their own part of the report. The stretch removes them | the report |
| Half 1's files change under this design | The table "What each phase needs from Half 1" names every such file, phase by phase. Each plan row that touches one says whether it adds lines or changes what is there | that table |
| A Half 1 card lands while Half 2's branch is checked out, or the card of phase 4b lands on Half 1's branch | The main checkout stays on `engine-rework` while a Half 1 card is queued or running, and Half 2 is built in a second worktree. Row 4b.2 writes the marker only after it has shown that the main checkout is on `compiler-any-game`. See "The branches" | `git branch --show-current`, in row 4b.2 |
| The suite does not run from a second worktree | Not tried. If it does not, Half 2 is built in the main checkout, on `compiler-any-game`, only while no Half 1 marker is in `sprints/ready/`, and the checkout goes back to `engine-rework` before one is written | the first run of the suite in the worktree, in phase 0 |
| The compiled sample pack plays differently from the hand-written one | D5: the author sees the diff; the four differences are known; two steps of the play-through change | `lift.sample.play` |
| The engine and the schema file drift apart | Not guarded in Half 2, and said so. A card that adds a verb edits both by hand. The second refactor ends it | — |
| The old emitter is needed again | It is on `prologue-frozen`, with its tests | — |
| The Prologue's sheet grows (`STAGING` is about 190 lines of Python) | It is one file already read by one tool. No mitigation | — |

**The time box, in sentences.** With 7 sessions the margin is 0.75. With 6 the plan is 0.25 over, and phase 7 (0.5
sessions) is what gives. Chapter 1's needs are the first 3.75 sessions, and every phase ends at a commit that can be
merged. What the loss of phase 7 means for the goals is in "The time box, said once": G8 fails whole, the third
clause of G6 fails, and the design record names both as not met.

## Alternatives Considered

The letters are local to this document.

### Alternative A: in place, key by key (Pieces 2 and 3 as approved)

Each `STAGING` key moves in a commit of its own, and each reader moves onto one shared reader. Lowest risk for each
commit. Rejected (Q3): 11 to 13 sessions (guess), and "any chapter" comes last, so Chapter 1 waits longest.

### Alternative B: a new emitter beside the old one

A clean emitter from a new schema, with the Prologue's pack as its golden test. Rejected: 10 to 14 sessions (guess);
nothing can be merged until it matches 136,721 bytes; the old emitter holds the author's dated decisions as code.

### Alternative C: the narrow cut

Stop after phase 4b. About 3.75 sessions. Not rejected: it is what is left if the kill point is reached before phase
5 is done and the author stops there. The fall-off order alone never leads to it: that order drops only the stretch,
phase 7 and phase 6, and phase 5 is not on it. Not the plan, because the compiler would still name the hero, and G7,
G8 and G12 would fail.

### Alternative D: copy the old build into the repository

Put the old build's `world.json` and `journal.json` under `tools/story/` and keep reading them. Rejected: 25 quests and
53 people of the old game would sit in the repository as a hidden second source, a new quest would still be refused,
and the sample game would need a fake old build.

### Alternative E: a second page fitter, in Python

`fit.py` mirrors `game-v2/core/textfit.js` and is held to it by golden pages. Decided on 30 Nov (Q5). Rejected on
1 Dec (5a): two models of one talk box to keep alike, and neither North Star does it.

### Alternative F: one story number, "at least chapter N"

The save holds a chapter number, and each entry of a later pack carries the condition "chapter at least N". It is
what both studies ask for (a declared progress value), and it is RPG Maker's page condition on a variable (from
memory). The save knows its chapter.
Rejected (1a, kept by RD5): three engine cards, one landed step test rewritten
(`sprints/cards/v2-chapter/tests/step-869.mjs`), and something must set the number, where the flag is already set by
the Prologue.

### Alternative G: Draft 2's condition, "exactly this chapter"

`chapter:<id>` on entries without a condition, with the cover setting the save's chapter. Rejected (1a): two cards; a
guess rule for which entries get it; a side quest still open in the next chapter loses its talks; and showing the
cover would set the save's chapter.

### Alternative H: switch the earlier chapter's entries off

Give the Prologue's entries the condition "not after Chapter 1 begins". It is what Tuxemon's two signs do. Rejected
(2a): `P.json` would change.

### Alternative I: a word list with drift tests

`vocab.json` as bare words, with the verbs' fields kept in Python and two tests to hold three copies together
(Draft 2, Q8). Rejected (3a): the copies remain.

### Alternative J: the engine reads `begins` and adds the flag at load

Rejected: the engine gains a rule the content can already say, and the pack on disk would no longer be what the engine
runs.

### Alternative K: Draft 3 as written

All of it: 9.0 sessions and about a session of design work to close the review's findings. Rejected (RD1): it does not
fit the time box, and about 27 of the review's 76 Blockers and Majors were against features off Chapter 1's path.

### Alternative L: quests declared in the sheets (Q9)

Each quest in the sheet of the chapter where it starts; every compile reads all sheets. Rejected (RD6): it has no
precedent, it needs a stop for a quest declared twice, and it leaves open which pack writes a quest that spans two
chapters.

### Alternative M: the engine joins `from` with "the first pack wins"

One condition in `_mergePacks` (`content.js:134`), added to the card of phase 4b. Rejected (D21): it is engine code
where none is needed, and the compiled stub could not load beside `P.json` until the card has landed, which is after
the phases that must load it.

### Alternative N: a later pack has no `from`

It loads (run). Rejected (D21): `validate` and Half 1's data checker each ask for the key in every pack and would
need an exception, and a later pack would no longer say which sheet and script it came from.

## Non-Functional Requirements

*   **Speed.** A Prologue compile takes 0.5 seconds today (run). The lost-id check reads eight small files more.
*   **Reach.** The compile opens files under `--root`, `--content`, `--maps`, `--saves` and the tools' own folder only.
*   **No new dependency.** Python's standard library, as today. Node only in tests.
*   **Security.** The compiler reads local files and writes into `--out`. It runs no content.

## After merge 2: the second refactor

The author, 1 Dec: "We can make the smaller scope first - test and then do another refactor. So we don't change all at
once." So a second refactor is planned. It gets its own design, its own branch, its own handheld test and its own
merge. It holds the pieces this design puts off that bring the project closer to Solarus and Tuxemon. None of them
needs Half 2's shape undone: each adds to it. Draft 4 called this "the next step"; this draft does not use those
words.

| # | What | Pattern | Sessions (guess) | Why Half 2 does not have to be undone |
|---|---|---|---|---|
| 1 | The engine reads the schema file itself: the loader's, the map loader's and the runner's lists come from `schema.json`, and the schema gains the pack's keys, an entry's fields and the data files | Solarus `EntityData.cpp`, read by the loader too | 1 to 1.5; one or two cards | The file and its five parts stay. Parts are added, and the engine's own lists are replaced by a lookup |
| 2 | Reusable behaviours, expanded at build time, for searches and item spots; with them the event types, the `drafts` list, the thing kind `sign` in place of `SIGN_WORDS`, and the setup keys `long_ok` (in place of `LONG_OK`) and `hero_voice` (the new name of `thoughts`) | Tuxemon's behaviours (`expand_behavior`), expanded in the compiler as the study advises | 1 | The cellar and candle readers become the first two behaviours. Their place names are already in the setup (phase 5), so only the readers change, under the byte gate |
| 3 | The sample game's second chapter, compiled and played: the hand-over proven on a second game, in the browser | Solarus's testing quest keeps its test maps | 0.5 to 0.75 | The sample's sources and `lift.sample.compile` exist (phase 7). A sheet, a draft and one `packs` line are added |
| 4 | A condition on exits, in place of the interim blocking thing | Tuxemon's teleport condition; Solarus's door `opening_condition` | 0.5; one card | Gates gain one optional field. The blocking things already written keep working. The compile no longer has to stop on a later pack's gate on an old map: such a gate carries the condition |
| 5 | CinderKing's data in its own folder, apart from the engine (answer 7a) | Both North Stars keep engine and game in separate folders | 0.5 to 1 | `--content` and `tools/build.mjs --content` already take any folder. It is renames and paths |

About 3.5 to 4.75 sessions in all (guess). The order and the cut are for that design. If phase 7 or phase 6 of this
design fell off at the kill point, it comes first there, before item 1, and its sessions are added.

## Future Improvements

Each with what brings it back. The five items of the second refactor are not repeated.

*   **A save upgrader for renamed ids**, in `store.js`, on a card, as Tuxemon's `save_upgrader.py`. Back when the
    author wants to rename an id that a kept save holds, and not lose it.
*   **A manifest of every id**, to catch a lost id that no kept save holds. Back when a chapter is in players' hands
    and its kept saves no longer cover it.
*   **`emptied:` on a container, and `takes` on a quest step.** Back when a chapter needs a container that moves a
    quest, or a person who takes a quest item at a quest step.
*   **The quest step type `free`.** Back when a quest has a step that only another entry moves on.
*   **The page fit by the engine's fitter**, if the stretch is not reached. Back before Chapter 1's words are frozen.
*   **The browser takeover checks** (the hint arrow, the light, the journal page). Back when the hook shows them; the
    hook additions are engine cards.
*   **New words for an old thing** (OQ1, option b). Back when a chapter must change what an old sign says.
*   **The chapter on the save screen**, worked out from the flags: the last pack of `game.json` whose `begins` flag
    the save holds; with none, the first pack. Back when a save screen shows the chapter (answer 1a).
*   **The same "read and never set" check for every flag**, not only `begins`. Back the first time a flag that
    nothing sets reaches a play-through, or when Chapter 1's sheet is checked before its wiring.
*   **"No two packs name the same `begins` flag"**, in the data checker. Back with the third pack.
*   **Removing the unused condition form `chapter:<id>`** (`game-v2/core/cond.js:115-117`), with step 869. Back with
    the next card that changes `core/cond.js`, so that the file is opened once.
*   **A text-by-id file**, as a new pack version with its own design, if a second language is wanted (answer 6a).
*   **The shared drafts reader**, one reader at a time, when a chapter touches one.
*   **Ids for scenes and events**, so that a `ref` goes by id (D3). Back when a scene is put in between two others
    of a sheet and its scene numbers would have to move.
*   **Piece 5**, the play report. Back when the author asks for it; it is its own piece of the approved
    systems-before-ch1 design and needs save version 3.

### Where each cut item went

One row for each thing the smaller scope cut (RD1), so that none is without a home.

| Cut item | Where it is now | What brings it back, or what replaced it |
|---|---|---|
| The manifest of every id | Future Improvements | A chapter in players' hands that the kept saves no longer cover |
| `ids.py` and its `mint` command | **Dropped** | Replaced: the id checks are in the emitter (row 1.4) and the lost-id check in `compile.py` (row 1.5). `mint` printed the `- id:` lines once; rows 1.1 and 1.2 write them by hand, eight and four lines |
| `- was:` | **Dropped** (RD3) | Replaced by the lost-id check. Carrying a renamed id into old saves is the save upgrader, in Future Improvements |
| General readers for searches and item spots | The second refactor, item 2 | That design |
| The event-type table | The second refactor, item 2 | That design |
| The `drafts` list | The second refactor, item 2 | That design |
| `hero_voice`: Draft 3's new name for the setup key `thoughts`, with `who` taken from the game folder | Half done here: phase 5 takes `thoughts.who` from `Sources.hero`. The rename is the second refactor, item 2 | That design |
| `long_ok`: Draft 3's setup key for the first words that excuse a talk from the page limit, today the Python tuple `LONG_OK` | The second refactor, item 2. `LONG_OK` stays in Python until then | That design; or sooner, the first time Chapter 1 needs a second long tale |
| The thing kind `sign`, in place of `SIGN_WORDS` | The second refactor, item 2 | That design |
| `emptied:` on a container; `takes` on a quest step | Future Improvements | A chapter that needs either |
| The quest step type `free` | Future Improvements | A quest with a step that only another entry moves on |
| The schema's `entries`, `pack` and `files` parts | The second refactor, item 1 | That design |
| The engine half of `lift.schema` | The second refactor, item 1 | That design |
| The fixture game | **Dropped** | Replaced by the sample game's sources and `game-v2/data` (review D6) |
| The sample game's second chapter | The second refactor, item 3 | That design |
| The browser takeover checks | Future Improvements | The hook shows the hint arrow, the light and the journal page |
| The `pages.<chapter>.json` side file | **Dropped** | Replaced: the stretch's `lift.fit` walks the compiled pack itself (5a) |

--------------------------------------------------------------------------------

## Detailed Implementation Plan

A row marked (Claude) is the compiler, a test, data or a document. A row marked (card) is engine code, written by
Qwen. There is one card, in phase 4b.

The "Why" column names a Problem (P1 to P9), a Goal (G5 to G12), a decision (Q, 1a to 7a, RD or D, as in
"Decisions"), or an earlier review item: RR1 to RR8 are the eight Half 2 items of Half 1's readiness re-review,
glossed in "Where the earlier review items are answered".

**The byte gate holds at every commit, and so do the compiler's unit tests.** Rows that cannot pass both alone are one
commit; each phase says which. Each phase names its pattern; the evidence is in the Technical Plan.

### The branches

**One branch for each rewrite** (the author, 1 Dec: "all rewrites go into a different branch"; the reviews call this
rule "one branch per step"). Half 1 is on `engine-rework`. Half 2 is built on its own branch, `compiler-any-game`,
made from `engine-rework`. It merges into `main` only after its own handheld test and the author's go; if it fails,
the branch is dropped and `main` is untouched. The second refactor gets its own branch from `main` the same way.
Nothing is pushed without the author's go.

**The fact the plan must fit** (run: read). The card pipeline does not know about branches. When a card lands it
copies the card's files into the main checkout, `~/Work/CinderKing/game-v2/`, and commits there, on whatever branch
is checked out (`sprints/v2pipe.sh:4`, `:9`, `:16`; the word "engine-v2" in its first comment is out of date). A
card's work copy is made from the main checkout too (`start_dir` in `sprints/queue.json`). So:

**The rule: when a card lands, the main checkout is on the branch that card belongs to.** V2NR and V2NS are Half 1's
and land on `engine-rework`. V2LP is Half 2's and lands on `compiler-any-game`.

| When | The main checkout is on | Half 2's work is done |
|---|---|---|
| While a card of Half 1's is queued, running or landed and not yet committed. On 1 Dec that is V2NS alone, and it has landed, so this row may be over before phase 0 starts | `engine-rework`. Its commit and its `after-landing.patch` land there | in a second worktree, `~/Work/CinderKing-half2`, on `compiler-any-game` (`git worktree add ../CinderKing-half2 -b compiler-any-game engine-rework`) |
| V2NS has landed and its `after-landing.patch` is committed on `engine-rework` | `engine-rework` | in the worktree: `git merge engine-rework`. This is how V2NS's `core/content.js` reaches `compiler-any-game`. Then the byte gate, the unit tests and `node tests/run.mjs --v2 --game game-v2 --only story,lift` |
| Before row 4b.2 writes the marker of V2LP | **`compiler-any-game`.** The worktree is removed first, because a branch can be checked out in one place only; then `git switch compiler-any-game` in the main checkout. `git branch --show-current` must print `compiler-any-game` before the marker is written. Half 1 has no card left by then (V2NS is its fourth and last) | in the main checkout |
| V2LP lands (row 4b.3) | `compiler-any-game`. The pipeline's commit lands there | — |
| After merge 1 | `compiler-any-game` | `git merge main`. It already holds `engine-rework` up to V2NS, so this brings what Half 1 did after that |
| Merge 2 | `main` | `compiler-any-game` merges into `main`, after the handheld test and the author's go |

*   **Phase 4b does not wait for merge 1.** It waits for V2NS, and for the merge of `engine-rework` into
    `compiler-any-game` that follows it.
*   **Half 1's own work after V2NS** (its Phase 1.2, `tools/build.mjs`, and Phase 1.3, the handheld) is Claude's, not
    a card. Once the main checkout is on `compiler-any-game`, it is done in a worktree of `engine-rework`, or after
    V2LP has landed.
*   **If Half 1 has no card open when phase 0 starts,** the first row does not apply and no worktree is needed:
    `compiler-any-game` is made from `engine-rework` in the main checkout, with V2NS already in it, and the merge of
    the second row is nothing. That is likely now. The check is the same one line: `sprints/queue.json` and
    `sprints/ready/` show no Half 1 card that has not landed and been committed. The worktree stays the plan for the
    case that a Half 1 card, or a repair card, is still open.
*   **The worktree is a guess that needs one check.** The suite needs `game-v2/node_modules`, which is not in the
    repository; the worktree gets a link to it. Whether the whole suite then runs there was not tried. The first run
    of the suite in phase 0 shows it. If it does not run, the fallback is the row of "Risks and Mitigations": Half 2
    is built in the main checkout only while `sprints/ready/` holds no marker of a Half 1 card.

### What each phase needs from Half 1

Where a row edits a file Half 1 made, the row says so, and says whether it **adds** lines or **changes** what is
there. Draft 4 said every such edit adds lines; that was not true of six rows. The third column below names every
such file and says which it is.

| Phase | Reads from Half 1 | Edits of Half 1's files | Waits for |
|---|---|---|---|
| 0 | how `tests/lift.mjs` registers a test | adds: `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` | nothing: Phase 1.0 is committed |
| 1 | `tests/saves/`; `packs` in `game-v2/data/game.json` | none | nothing |
| 2 | the sample game folder | changes: `tests/lift.mjs` (row 2.9 takes out the wait that row 0.2 added; the line is this design's own) | nothing |
| 3 | the sample game folder; `tests/saves/`, which the stub's tree copies; `loadContent` of `game-v2/core/content.js`, for `chapter.loads` | none | nothing |
| 4a | `game-v2/test/data-check.mjs`; `tests/saves/`; `tests/play.mjs`; `tests/lib/harness.mjs` (the `overlay` of `serve`); `tests/lib/v2data.mjs` (`loadV2`); `engineOf`, `storeWith` and `withoutStamp` in `tests/lift.mjs` | adds: `data-check.mjs`, `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md`. changes: `tests/play.mjs` (the body of `story.play.P` becomes an exported function), `engineOf` in `tests/lift.mjs` (it takes two folders), one row of `docs/designs/engine-rework/mechanics.md` | nothing |
| 4b | `game-v2/core/content.js` as V2NS leaves it | changes: `content.js` (the card), one line of `sprints/cards/v2-packs/tests/step-868.mjs`. adds: an entry of `sprints/queue.json` | V2NS landed, its `after-landing.patch` committed, and `engine-rework` merged into `compiler-any-game`; the main checkout on `compiler-any-game` |
| 5 | the boundary functions in `tests/lift.mjs`; `hero.id` in `cast.json` | changes: `blankComments` in `tests/lift.mjs` (a second argument, for Python). adds: `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` | nothing |
| 6 | `data-check.mjs`; the file list of `lift.boundary.compiler` | changes: `data-check.mjs` (its list `MAP_OBJECTS` goes; it reads the schema file). adds: one line of `tests/lift.mjs` (row 6.5) | nothing |
| 7 | the sample game folder; `lift.sample.play` | changes: the sample's `S.json` (replaced), two play-through steps of `lift.sample.play` in `tests/lift.mjs`. adds: one spot in `sample-yard.tmj`; `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` | `lift.sample.play` itself says WAIT until `tools/build.mjs` exists (`tests/lift.mjs:205`), so D5's judge runs only after Half 1's Phase 1.2 |
| 8 | Half 1's handheld steps, `tools/build.mjs`; `docs/design-records/engine-rework.md` | adds: one amendment line in `docs/design-records/engine-rework.md` | merge 1; phase 4b landed |
| Stretch | `fitPage` in `game-v2/core/textfit.js`; `talk.measure` in each game's `layouts.json` | adds: `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` | time left before phase 8 |

### The suite ids this design adds

Each is added to `tests/v2-status.json` with status `new`, and described in `tests/README.md`, by the row that adds
the test. No id is added without its line there. The same row raises `counts.new` in `tests/v2-status.json` and adds
the id to the list in the head comment of `tests/lift.mjs`.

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

**How they are wired**, with the precedent in the suite for each:

*   Every one but `lift.chapters.play` runs without a browser and may run long: it is registered with
    `{ browser: false, timeout: 300000 }`, as `lift.sample.data` is (`tests/lift.mjs:202`). The default is 120
    seconds (`tests/run.mjs:137`, `:142`).
*   `lift.chapters.play` starts a session of its own, `Session.start(<game-v2>, { v2: true, overlay, data:
    loadV2(<tree>) })`, with `timeout: 900000`, as `lift.sample.play` does (`tests/lift.mjs:212`, `:260`). The
    `overlay` serves the tree's `data/game.json` and `data/story/C1.json` over the folder's own.
*   `engineOf(dir)` loads the engine's code and the content from one folder (`tests/lift.mjs:115-118`). For the
    stub's tree it must take two: the engine from `game-v2`, the content from the tree. Row 4a.8 changes it to
    `engineOf(engineDir, contentDir = engineDir)`.
*   The function that row 4a.7 exports from `tests/play.mjs` takes what the body uses today: the session, the data,
    and `suite.wait`, `ctx.shared` and `ctx.args`.
*   `lift.chapters.saves` uses `engineOf`, `storeWith` and `withoutStamp` (`tests/lift.mjs:113-122`).
    `lift.chapters.data` uses the broken-row loop of `lift.sample.data` (`:178-202`). The stub tree's data is read
    with `loadV2` (`tests/lib/v2data.mjs`).

### Phase 0. The byte gate

*Pattern:* none. The byte gate is the author's rule.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 0.1 | `tools/story/tests/test_gate.py` | (Claude) | Create the byte gate as a unit test. It runs `python3 tools/story/compile.py P --emit engine --out <tmp>` as a subprocess and compares `<tmp>/P.json` and `<tmp>/items.P.json` with the two committed files. It is skipped while the old build is missing (`helpers.have_build`) | G5 |
| 0.2 | `tests/lift.mjs` (Half 1's; adds lines) | (Claude) | Add `lift.compiler.gate`, which runs `python3 -m unittest test_gate` in `tools/story/tests/` and calls `suite.wait` when the run's last line is `OK (skipped=1)`, which is how `unittest` reports the skip; and `lift.compiler.unit`, which runs `python3 -m unittest` there | G5 |
| 0.3 | `tests/v2-status.json`, `tests/README.md` (Half 1's; add lines) | (Claude) | Add the two test ids of row 0.2 | G5 |

### Phase 1. Fixed ids

*Pattern:* Tuxemon's written `slug`; Solarus's written names. The lost-id check has no pattern.

Rows 1.1 to 1.4 are one commit.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 1.1 | `story/drafts/FOLLOW-UPS.md` | (Claude) | Add exactly one `- id:` line with today's whole id to each of the eight sections; say so in the file's head. That writes the 8 reply ids that are made from words today. The other 17 are already written in `TALKS.md` and are not touched | P4, G10 |
| 1.2 | `story/drafts/KEEPSAKES.md` | (Claude) | Add `id` as the 11th column of the table, with today's four slugs | P4, G10 |
| 1.3 | `story/drafts/TALKS.md` | (Claude) | In the one `## mark` section (`:27-30`), replace `- ask:` with `- attach:` and the two reply ids; describe `- attach:` in the file's head | P4, D19 |
| 1.4 | `tools/story/emit_engine.py` | (Claude) | Read the `- id:` line in `follow_ups` (`:926`) and take it in `follow_up` (`:958`); take the 11th column in `keepsake_rows` (`:1396`); add `attach` to the field pattern (`:1050`) and find its replies by id in `deeper` (`:1086-1090`); remove the two slug lines (`:980-981`, `:1417`); add the missing-id and repeated-id stops | P4, G10 |
| 1.5 | `tools/story/compile.py` | (Claude) | Add `--content` (default `<repository>/game-v2`, D2) and `--saves`. Add one function that reads `packs` from `<content>/data/game.json` and loads the other listed packs' committed files; a later one that is not there yet is left out and reported. Add the lost-id check over the pack being written and those packs | G10, RD3, D15, D22 |
| 1.6 | `tools/story/conds.py` | (Claude) | Accept `.` in an id | G10 |
| 1.7 | `tools/story/tests/test_ids.py` | (Claude) | Create the id tests | G10 |
| 1.8 | `PROVENANCE.md` | (Claude) | Add a row for the three draft edits | Q6 |

### Phase 2. No old build

*Pattern:* Solarus "the folder is the game"; Tuxemon's cross-reference checks; Tuxemon's mission table.

Rows 2.1 to 2.13 are one commit. The compile cannot pass the byte gate with half of rows 2.1 to 2.9; rows 2.10 and
2.11 remove the tests that import what rows 2.8 and 2.9 delete; and row 2.13's tests need row 2.12's files. A
smaller commit would leave the unit tests failing.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 2.1 | `story/drafts/FROM-THE-OLD-GAME.md` | (Claude) | Create it with the fourteen strings, marked approved 30 Nov, each under a heading that says where it came from | P1, RR2 |
| 2.2 | `story/quests.json` | (Claude) | Create it with the four declarations: what the old build gave, and `kind`, `chapter`, `pack`. `pellas-knight` has `from` and neither `name` nor `giver` (D24) | P1, P2, RR3, RD6 |
| 2.3 | `story/sheets/P.json` | (Claude) | Set `"sheet": 3`. Replace the five `{"kept": true}` with the plain strings, which are quotes of the new draft. In `quotable`, replace the two outside paths with `story/drafts/FROM-THE-OLD-GAME.md` | P1, RR2 |
| 2.4 | `tools/story/sources.py` | (Claude) | Create the `Sources` class, with `.packs`, `.earlier` and `.others`: the pack-list function of row 1.5 moves here | P1, RR2, D22 |
| 2.5 | `tools/story/sheet.py` | (Claude) | Accept versions 2 and 3. Make `{"kept": true}` (`:66-68`) and the scene quest key `new` (`:35`) errors that say what to write instead. Add the check of `story/quests.json` against the two tables of "The quest declarations", with the `from` rule (D24) and "`pack` is listed" (from `Sources.packs`). Define `DELETE = object()` here | RR3, D22, D24 |
| 2.6 | `tools/story/compile.py` | (Claude) | Build `Sources` in place of `Build`; `--content`, there since row 1.5, now feeds it. Make `engine` the default of `--emit`; stop on `--emit phaser` and `--build`; remove `--books` and `--owned`. Stop on a `quotable` path outside `--root`. Remove the two imports of the old emitter (`:31-32`) and take `DELETE` from `sheet.py` (it is used at `:384` and `:477`). Remove `write_outputs` (`:586`) and with it `shadowed` (`:502-514`), `plays` (`:517-542`) and `render_play` (`:545`), which only it calls and which call the old emitter's `cond_of` (run: a search). Remove `needs_code` (`:491`), `use()` (defined at `:80`) and its 13 calls (`:154` to `:487`), the old emitter's `long-page` test (`:438`, `:449`), the "kept" branch of `text` (`:101-106`) and the refusal of new quests (`:189`). Read the six numbers from `fit.DEFAULTS`. Turn the fit failures (`:445-447`, `:368-374`) into warnings | P1, P2, P7, RR2, RR7, RD4 |
| 2.7 | `tools/story/emit_engine.py` | (Claude) | Change `emit`, `fit_check`, `context_for` and `report` to `Sources`. Read `kind` and `chapter` from the declaration; delete `STAGING`'s key `quests`. Write a quest's record only into its own pack. Take `DELETE` from `sheet.py` in place of the old emitter (`:27`; it is tested by identity at `:1933`, so both files must import the one object). Remove the "kept" lists and the report's "Old build" line. Turn the fit failures (`:988-990`, `:2501-2545`) into warnings | P1, RR2, D16, RD4 |
| 2.8 | `tools/story/emit_phaser.py`, `tools/story/capabilities.json`; `tools/story/conds.py` | (Claude) | Delete the two files. In `conds.py`, remove `feature` (`:62`) and the sentence of the docstring about it (`:5`), which nothing calls any more | Q2, RR7 |
| 2.9 | `tools/story/tests/helpers.py`, `tools/story/tests/test_gate.py`, `tests/lift.mjs` (Half 1's; changes one line of this design's) | (Claude) | In `helpers.py`, remove the old-build paths and `have_build` (`:14-24`, but for `SCRIPT`), the constant `SHEET` (`:20`), and the harness that runs the old build's `js/talkbox.js` with `golden_cases` and `make_golden` (`:26` to the end). Keep `SCRIPT` (`:19`). Add the paths of `game-v2` and of the sample game. Remove the skip of row 0.1 and the wait of row 0.2. The byte gate's subprocess now runs with `HOME` set to an empty folder | RR2 |
| 2.10 | `tools/story/tests/test_compile.py`, `tools/story/tests/test_emit_engine.py`, `tools/story/tests/test_quote.py`, `tools/story/tests/test_fit.py` | (Claude) | Re-base on `Sources` over `game-v2/data` and over the sample game. `test_compile.py`: remove the `skipUnless` (`:21`) and the old emitter's cases (`:166-168` and the like); the cases that open `helpers.SHEET` (`:26-27`, `:243`) open `story/sheets/P.json`. `test_emit_engine.py`: remove the `skipUnless` (`:36`). `test_quote.py`: `RealScript` (`:110-121`) stays as it is, on `helpers.SCRIPT`; it has no skip. `test_fit.py`: remove the live case that runs `js/talkbox.js` (`:102-107`, which calls `golden_cases`) and the one at `:69-71`; the cases on `golden_pages.json` stay | RR2 |
| 2.11 | `tools/story/tests/test_proof.py`, `tools/story/tests/data/P-proof.json` | (Claude) | Delete both: `test_proof.py` tests the old emitter's output, and after rows 2.9 and 2.10 nothing reads `P-proof.json`. **`tools/story/tests/data/PROLOGUE-SCRIPT-proof.md` is kept:** `test_quote.RealScript` reads it through `helpers.SCRIPT` | Q2 |
| 2.12 | `tools/story/tests/sample-game/story/quests.json`, `titles.json`, `flags.json` | (Claude) | Create the sample's first three source files | Q7 |
| 2.13 | `tools/story/tests/test_sources.py` | (Claude) | Create the tests of `Sources` and of the quest declarations | RR2, RR3 |
| 2.14 | `PROVENANCE.md` | (Claude) | Add a row for the new draft | Q6 |
| 2.15 | `docs/designs/script-compiler/DESIGN.md` | (Claude) | Add one line at the top: the old emitter was retired, and where it lives | Q2 |

### Phase 3. Any chapter

*Pattern:* the Tuxemon study, logic in the story source; Solarus, placed things as data.

Rows 3.1 to 3.4 are one commit. Rows 3.11 and 3.12 are built before row 3.7, which needs them; they have the last
numbers only so that the row numbers the re-review cites do not move.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 3.1 | `story/sheets/P.json`, `story/quests.json` | (Claude) | Add `staging` and `notes` to the sheet. Fold `pays_gold`, `finds` and `defeats` into the declarations as `pays_gold`, `find` and `fight` | P3, RR3 |
| 3.2 | `tools/story/tests/test_staging_move.py` | (Claude) | Create the comparison of the new `staging` with the Python dict. Run it | G5 |
| 3.3 | `tools/story/sheet.py` | (Claude) | Check `staging` against the key table: an unknown key is an error; a `ref` and a `quest-of` have the fields given there. Check that `notes` is a list of strings | RR3 |
| 3.4 | `tools/story/emit_engine.py`, `tools/story/tests/test_staging_move.py` | (Claude) | Read the setup from the sheet through `setup_of(sheet)`, which fills the default of every missing key as the table in "The setup" lists them; a sheet with no `staging` gets all the defaults. Read `find`, `fight` and `pays_gold` from the declared quest steps. Delete the dicts `STAGING` and `ASSUMED`. **Keep the two classes `Ref` and `QuestOn`:** the sheet's `ref` and `quest-of` are read into them. What goes is only the `Ref(...)` and `QuestOn(...)` values written in Python, and they go with `STAGING`. Delete the test of row 3.2 | P3, RR1 |
| 3.5 | `tools/story/emit_engine.py`, `tools/story/compile.py`, `tools/story/storytree.py` | (Claude) | Read sounds, loops, overlays and moods from `Sources`; delete `AUDIO`, `OVERLAYS` (`:46-47`) and the moods at `compile.py:61`. Pass `--root` and `--content` to the emitter and to the story tree; `storytree.py` gains its `--content` here, once | P6, RR8 |
| 3.6 | `tools/story/emit_engine.py` | (Claude) | `load_maps` (`:321-352`): read `.tmj` files from the `--maps` folders and then from `<content>/data/maps/`; the installed one wins, as today. Remove the read of `<root>/tools/maps/places/` (D18): all eight of its maps have an installed `.tmj`, which already replaces them (run). Replace every other written `game-v2` path with `--content`; `dev/book-pics/` (`:1874`) is looked for under `<content>` and may be absent | RR8, D18 |
| 3.7 | `tools/story/tests/data/stub-c1/`, `tools/story/tests/stub.py` | (Claude) | Create the stub's kept files and the helper, as "How the stub Chapter 1 is compiled" says | G6, P2 |
| 3.8 | `tools/story/tests/sample-game/story/sheets/S.json`, `SAMPLE-SCRIPT.md` | (Claude) | Create the sample's sheet, with no `staging`, and its script | G6, Q7 |
| 3.9 | `tools/story/tests/test_any_chapter.py` | (Claude) | Create the tests of the stub Chapter 1 and of the sample's sheet, `chapter.loads` among them | G6 |
| 3.10 | `tools/story/README.md` | (Claude) | Create it: the options, the sheet's two new parts, the quest declarations, how to add a chapter, how to install a pack | G6 |
| 3.11 | `tools/story/emit_engine.py`, `tools/story/compile.py` | (Claude) | The chapter's place in `packs` (`Sources.packs`). A chapter that is not listed stops the compile and prints the line to add (D12). A chapter id listed twice, or one of `sheet`, `script`, `vocab`, stops it. For a chapter that is not the first listed: write `from` under the chapter id (D21), and write `"start": []`, stopping when the setup's `start` or the `voice` draft's `intro` or `tutorial` would fill it (D23). `validate` (`:2167`) accepts the three keys for the first pack and the one chapter key for a later pack. The first pack takes today's path | G6, D12, D21, D23 |
| 3.12 | `tools/story/tests/load_packs.mjs`, `tools/story/tests/test_any_chapter.py` | (Claude) | Create a small Node script, `node load_packs.mjs <engine folder> <content folder>`: it imports `core/content.js` from the engine folder, runs `loadContent` over the content folder, and exits with the error's text if it throws. `chapter.loads` runs it on the stub's tree | G6, D21 |

### Phase 4a. Chapters hand over: the compiler

*Pattern:* Solarus `b905`, listed (a departure, RD5); a build-time macro after Tuxemon's `expand_behavior`.

Rows 4a.2 and 4a.3 are one commit.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 4a.1 | `tools/story/sources.py` | (Claude) | Nothing to build: `.packs`, `.earlier` and `.others` are there since row 2.4 (D22). The row is kept so that the row numbers the re-review cites do not move | D22 |
| 4a.2 | `tools/story/emit_engine.py` | (Claude) | For a later pack: stop when it has no `begins`, or the flag is not in `story/flags.json`. Add the mark function and call it as "The mark" says; add the flag to the pack's `flags`. (The listing stop is row 3.11) | P9, G11, D7, D9 |
| 4a.3 | `tools/story/emit_engine.py` | (Claude) | The stops for a later pack: a gate on a map an earlier pack uses, with the workaround in the message; a thing on a cell an earlier pack's thing is on; a key of `scenes`, `quests`, `texts` or `doors`, or the `id` of any list entry, that an earlier pack has. For the cell stop, `load_maps` (`:321-352`) keeps each spot's cell beside its name: the object's `x` and `y` divided by the map's tile size, rounded down. (The `start` stop is row 3.11) | P9, G11, D10, D11 |
| 4a.4 | `tools/story/tests/data/stub-c1/`, `tools/story/tests/stub.py` | (Claude) | Add to the stub: a talk with no condition and a place for Pella, the notice draft and its thing on a free cell of `brindlemere`, a light, a journal line. Add `own_map=True` to `stub_tree` | G11 |
| 4a.5 | `tools/story/tests/test_begins.py` | (Claude) | Create the tests of the mark and the stops. The mark function is also tested on a hand-made pack with one entry of every list, a lock, an encounter and a patch among them. Its walk of every condition can use `_all_conditions` and `_walk_commands` (`emit_engine.py:1961-2006`) | G11 |
| 4a.6 | `game-v2/test/data-check.mjs` (Half 1's; adds lines) | (Claude) | Add the two `begins` checks of "The data checker's part" | G11 |
| 4a.7 | `tests/play.mjs` (Half 1's; changes: the body moves into an exported function) | (Claude) | Export the body of `story.play.P` (`:39`) as a function that takes a session, its data, and `suite.wait`, `ctx.shared` and `ctx.args`, so that a second test can run it. `story.play.P` calls the same function | G11 |
| 4a.8 | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` (Half 1's; add lines, and change `engineOf`) | (Claude) | Add three tests and their ids, wired as "How they are wired" says. `lift.chapters.saves`: build the stub tree with `stub.py`; load the content from it with the engine's own loader; each kept save reads with nothing dropped. `lift.chapters.play`: start a session on `game-v2` with the tree's `data/game.json` and `data/story/C1.json` served over the folder's own (`tests/lib/harness.mjs:27-31`, `:227`, the `overlay`), and run the Prologue play-through. `lift.chapters.data`: the data checker passes on the tree's content, and fails naming the row with each of the four breaks `data.begins.first`, `data.begins.none`, `data.begins.undeclared` and `data.begins.unset` | G11 |
| 4a.9 | `docs/designs/engine-rework/mechanics.md` | (Claude) | Change the row "A chapter begins" (`:12`): a listed flag begins it | G11 |
| 4a.10 | `tools/story/README.md` | (Claude) | Add: how a chapter is listed, what `begins` does, the stops and what to do at each, the interim way to close a road, and the two shapes of `from` | G11, RD7 |

`game-v2/data/game.json` is not changed in Half 2. Chapter 1's pack is listed when Chapter 1 is wired.

### Phase 4b. Chapters hand over: the card

*Pattern:* RPG Maker: of the pages whose conditions hold, the highest-numbered is used.

**Rows 4b.1 to 4b.4 are points 2 to 5 of "The order" in "The card".** Point 1 is not a row. It is what must be true
before row 4b.1 starts: phase 4a done; V2NS landed and its `after-landing.patch` committed on `engine-rework`;
`engine-rework` merged into `compiler-any-game`; the main checkout on `compiler-any-game` ("The branches").

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 4b.1 | `sprints/cards/v2-later-first/` | (Claude) | Only once point 1 holds. Write the card folder, file by file as the table in "The card" lists. Run the reference against every landed step test and review test. **Commit the card folder**, on `compiler-any-game` | P9, G11 |
| 4b.2 | `sprints/queue.json`, `sprints/ready/V2LP` | (Claude) | Add the queue entry and **commit `sprints/queue.json`**. Run `git branch --show-current` in the main checkout: it must print `compiler-any-game`. Then write the marker. The marker is not committed | G11 |
| 4b.3 | `game-v2/core/content.js` | (card) | `_mergePacks`: later packs first in the six first-true lists (five by name, and `talks` in its branch). The pipeline commits it, on `compiler-any-game` | P9, G11, D8 |
| 4b.4 | `sprints/cards/v2-packs/tests/step-868.mjs` | (Claude) | Apply `after-landing.patch` in the session the card lands; run the checks of point 5 of "The order"; **commit the patched test**, the next commit after the pipeline's | G5 |

### Phase 5. Names out

*Pattern:* Tuxemon `mod.yaml` names the starting player.

Rows 5.1 to 5.3 are one commit.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 5.1 | `tools/story/emit_engine.py` | (Claude) | Replace the hero's id with `Sources.hero`. In the field pattern (`:1050`) put `hero` in place of `rowan`, and add the stop on a `- rowan:` line, which is new code. Read `cellar.id_prefix`. Read the setup key `shrine` in place of `chapel` (`:562`, `:1620`), rename `chapel_candles` to `shrine_candles`, and build the `chapel-candles…` headings, ids and messages from `shrine.candles.id` (`:1628-1655`, `:1699`). Build the handlers' report sentences from the entry's fields. Reword the Prologue's words in messages and docstrings | P5, G7, RR1, D25 |
| 5.2 | `story/sheets/P.json`, `tools/story/sheet.py` | (Claude) | In the sheet: add `id_prefix` to `cellar`; rename the key `chapel` to `shrine` and add `id` to its `candles`; remove `who` from `thoughts`. In `sheet.py`: the key table knows `shrine` and no longer `chapel` | P5, D25 |
| 5.3 | `story/drafts/TALKS.md` | (Claude) | Rename the seven `- rowan:` fields to `- hero:` | P5 |
| 5.4 | `tools/story/conds.py`, `tools/story/storytree.py`, `tools/story/compile.py` | (Claude) | Take the hero's id, name and portrait from the game folder (`storytree.py` has `--content` since row 3.5); reword the help text | P5, G7 |
| 5.5 | `tools/story/tests/sample-game/story/sheets/S.json` | (Claude) | Add a `staging` part that holds only `start`: one line said by the hero | G7 |
| 5.6 | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` (Half 1's; changes `blankComments`, adds the rest) | (Claude) | Give `blankComments` a second argument, the language, and the Python comment form; its JavaScript path stays as it is. Add the test `lift.boundary.compiler` with its id | G7 |
| 5.7 | `tools/story/tests/test_names.py` | (Claude) | Create the tests of the hero and of `- hero:` | G7 |
| 5.8 | `PROVENANCE.md` | (Claude) | Add a row for the seven draft edits | Q6 |

### Phase 6. The schema file

*Pattern:* Solarus `EntityData.cpp`, as a partial copy.

Rows 6.1 to 6.3 are one commit.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 6.1 | `game-v2/core/schema.json` | (Claude) | Create it with the five parts, from the code as it is. `objects` has `counter` | P6, G12, RR5 |
| 6.2 | `tools/story/emit_engine.py` | (Claude) | `load_schema` reads the one path and replaces `load_vocab`. Delete `VOCAB_DEFAULT` and `CMD_FIELDS` | P6, G12, RR5 |
| 6.3 | `game-v2/test/data-check.mjs` (Half 1's; changes: one list goes) | (Claude) | Read `objects` from the schema file; delete `MAP_OBJECTS` (`:42`) only. `ABILITIES`, `FACINGS` and the lists at `:33-39` stay | P6, G12 |
| 6.4 | `tools/story/tests/test_schema.py` | (Claude) | Create the Python tests | G12 |
| 6.5 | `tests/lift.mjs` (Half 1's; adds a line) | (Claude) | Add the schema file to the files `lift.boundary.compiler` reads | G7 |
| 6.6 | `tools/story/README.md` | (Claude) | Add: where a verb's fields are written, and what a new verb needs today (one card, and one line in the schema file, by hand) | G12 |

### Phase 7. Thing kinds, and the sample game

*Pattern:* Tuxemon's NPC `template`; Solarus's testing quest.

Rows 7.1 to 7.4 are one commit. Rows 7.5 to 7.7 are one commit: the `find` of row 7.5 names the spot
`sample-yard#parcel` that row 7.6 adds, and row 7.6's new `S.json` fails `lift.sample.play` until row 7.7 has changed
its two play-through steps.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| 7.1 | `story/kinds.json` | (Claude) | Create it with `empty` and `locked` | P8, G8 |
| 7.2 | `tools/story/kinds.py` | (Claude) | Create the loader, the "entry's own value wins" rule, and `$hero` | P8, G8 |
| 7.3 | `tools/story/emit_engine.py` | (Claude) | Read `kind:` in `containers` (`:1566`); write a loot entry | P8, G8 |
| 7.4 | `tools/story/tests/test_kinds.py`, `tools/story/tests/golden/containers/` | (Claude) | Create a draft, a `kinds.json`, the expected things, and the tests | P8 |
| 7.5 | `tools/story/tests/sample-game/story/` | (Claude) | Complete the sample's sources: the filled-out `staging`, `drafts/YARD.md`, `kinds.json`, `find` and `pays_gold` in `quests.json` | G6, G8 |
| 7.6 | `game-v2/test/sample-game/data/story/S.json`, `game-v2/test/sample-game/data/maps/sample-yard.tmj` (Half 1's; replaces the first, adds one object to the second) | (Claude) | Add the spot `parcel` to the map. Replace `S.json` with the compiled pack, after the author has seen the diff | G6, D5 |
| 7.7 | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` (Half 1's; adds a test, changes two play-through steps) | (Claude) | Add `lift.sample.compile` with its id: the sample compiles to the committed pack, byte for byte. Change steps 5 and 6 of `lift.sample.play` as "The sample game's sources" says | G6, D5 |

### Phase 8. The handheld, merge 2

*Pattern:* none. It is the rule of both halves: a test on the handheld (Anbernic RG40XXV), then the merge.

| # | Step | Who |
|---|---|---|
| 8.1 | Compile both games. Run the whole suite, every step test and every review test. Each goal's measure passes, for the phases that were built. A goal whose phase fell off is written down as not met: G8 and the third clause of G6 for phase 7, G12 for phase 6 | (Claude) |
| 8.2 | Build both games with `tools/build.mjs` and put them on the handheld, as Half 1's steps 1.3.2 to 1.3.5 | (Claude), the author |
| 8.3 | Say go. Merge into `main`. Update `docs/BACKLOG.md`. Write `docs/design-records/compiler-any-game.md`, with the goals met and not met. Add the amendment line to `docs/design-records/engine-rework.md` (Half 1's; adds one line under "Amendments after approval"): the measures of G6, G7, G10, G11 and G12 are this design's, and which goals, if any, are not met at merge 2 | the author, (Claude) |

### Stretch. The page fit

*Pattern:* Tuxemon: the engine alone paginates. Only if time is left before phase 8.

| # | File | Who | Change | Why |
|---|---|---|---|---|
| S.1 | `tests/lift.mjs`, `tests/v2-status.json`, `tests/README.md` (Half 1's; add lines) | (Claude) | Add `lift.fit` with its id, for CinderKing and for the sample game: it walks the compiled packs | P7, 5a |
| S.2 | `docs/designs/compiler-any-game/fit-verdicts.md` | (Claude) | Write the old model's warnings for the Prologue and the engine's verdicts, side by side. A new failure in the Prologue is shown to the author | P7 |
| S.3 | `tools/story/compile.py`, `tools/story/emit_engine.py`, `tools/story/fit.py`, `tools/story/tests/test_fit.py`, `tools/story/tests/golden_pages.json` | (Claude) | Remove the measuring and `fit_check` from `compile.py` and `emit_engine.py`; delete `fit.py`, `test_fit.py` and `golden_pages.json` | P7, 5a |
| S.4 | `tools/story/README.md` | (Claude) | Add: the compile does not say whether a line fits; `node tests/run.mjs --v2 --game game-v2 --only lift.fit` does | P7 |

### Named test cases

Each name is one check with a result that can be read off. The Python cases run inside `lift.compiler.unit`.

| Phase | Cases |
|---|---|
| 0 | `gate.bytes`: both files equal the committed ones. `gate.fails`: with one word changed in a scratch copy of a draft, the comparison fails and names the file |
| 1 | `ids.kept`: the 42 reply ids of the pack and the four `ks-` thing ids are those of the committed pack. Of the 42, 25 are different: 17 come from the `## reply` headings of `TALKS.md` and 8 from the eight `- id:` lines of `FOLLOW-UPS.md`, one for each section; the case counts both groups. `ids.reword`: a reply reworded in a scratch copy, heading and sheet together, keeps its id. `ids.missing`: a follow-up section with no `- id:` stops the compile and names the section. `ids.twice`: the same id in two sections stops it. `ids.attach`: an `- attach:` id that no reply has stops it. `ids.lost`: with one follow-up section taken out of a scratch copy, the compile stops and names a kept save, `asked` and the id. `ids.listed`: in a scratch game folder whose `game.json` lists a second pack file, an id that a save holds and only that file has is found; with the entry taken out of `packs` the compile stops on it. `ids.no-saves`: with `--saves` on an empty folder the compile passes and the report says no save was checked. `ids.dot`: `stage:a.b:1` parses |
| 2 | `sources.no-build`: the byte gate passes with `HOME` set to an empty folder and `CK96A_BUILD` to a folder that is not there. `sources.outside`: a `quotable` path of `~/x.json` stops the compile. `sources.calls`: on the sample game, each call of `Sources` returns the listed shape, `.packs` among them. `quest.schema`: one failing `quests.json` for each rule (a missing `name` on a quest with no `from`, a `name` on a quest with `from`, a `kind` of `"big"`, no `pack`, a `pack` that is not listed, a quest step with no `type`, a `defeat` with no `monster`); and CinderKing's own `story/quests.json` passes. `quest.from`: `pellas-knight`'s record in the pack has the draft's name and giver, as today. `quest.undeclared`: a quest named in a scene and not declared stops the compile. `quest.record`: the Prologue's pack holds the four records, as today. `sheet.gone`: `{"kept": true}` and a scene quest with `new` each stop the compile and say what to write. `options.old`: `--emit phaser` and `--build x` each stop with the branch's name; `--emit engine` is accepted. `fit.warns`: a page made too tall in a scratch copy of the script is a warning that says "by the old game's box", and the compile passes |
| 3 | `staging.same`: the sheet's `staging`, read back, equals the Python dict (run once, before the dict goes). `staging.key`: an unknown key in `staging` is an error that names it. `chapter.none`: the sample's sheet, which has no `staging`, compiles with no `KeyError` to a pack with empty lists, `"start": []` and its chapter id as the title, and the report warns that the setup has no title. `chapter.empty`: a sheet whose `staging` is `{}` compiles to the same pack. `chapter.stub`: the stub Chapter 1 compiles in its tree, lost-id check and all; its pack has the new quest's record, Pella's talk at `stage:<quest>:0` and the trigger. `chapter.from`: the stub's `from` has one key, `C1`, holding `sheet`, `script` and `vocab`; its `start` is `[]`; the Prologue, compiled in the same tree, has `from` as today. `chapter.loads`: the tree's `P.json` and the installed `C1.json` go through the engine's `loadContent` with no error; with the stub's `from` rewritten by hand to the first pack's form, the same run fails and names `from`. `chapter.cross`: the stub's journal line for `the-restless-crypt` is in `C1.json`; the quest's record is not; no key of `C1.json`'s `quests` is in `P.json`'s. `begins.unlisted`: a chapter not in `packs` stops the compile and prints the line to add. `begins.start`: a `start` in the stub's setup stops it and says to use a trigger instead; so does an `intro` in a stub `voice` draft. (These two keep their Draft 4 names, though they now run in phase 3.) `chapter.sound`: a sound added to a scratch `audio.json` is accepted; one not there is refused. `chapter.content`: the sample's sheet naming `pella-thrushcombe` is refused, though she is in `game-v2/data/cast.json`: the lists come from `--content`. `story.play.P`: the Prologue play-through passes |
| 4a | **The compile.** `begins.first`: compiled as the first pack, the Prologue has no mark and the byte gate passes. `begins.every`: on the hand-made pack, every talk, place, journal line, lock, light, encounter, trigger and patch has the flag in its `when`, whether it had a condition or not; none has it twice; a `not:<flag>` entry gets it and a warning. `begins.stub`: the same holds for every such entry the stub has. `begins.thing`: the stub's notice has the flag in `show` and in each `says` entry. `begins.flags`: the stub's `flags` hold the flag. `begins.missing`: a later pack with no `begins` stops it. `begins.gate`: a stub gate on `brindlemere` stops it and names the blocking thing; one on `stub-road`, the map that only `stub_tree(tmp, own_map=True)` has, compiles, unmarked. `begins.cell`: a stub thing on a Prologue thing's cell stops it and names both, also when the two spots have different names. `begins.key`: a stub setup with `doors: {"*": …}` stops it and names the key `*` and `data/story/P.json`. `begins.id`: a stub trigger with the id `p4-rats` stops it. `begins.earlier`: with `P.json` taken out of the tree the compile stops and names the file. **The data checker** (inside `lift.chapters.data`). `data.begins.first`: a `begins` on the first pack fails, row `data/game.json`. `data.begins.none`: a later pack with none fails, the same row. `data.begins.undeclared`: the flag taken out of the first pack's `flags` fails, row `Each pack`, and names the flag. `data.begins.unset`: the `set-flag` taken out of the first pack's gate fails, the same row, and names the flag. **The suite.** `lift.chapters.saves`: with the stub listed, the two packs load with no error and the eight kept saves read with nothing dropped. `lift.chapters.play`: with the stub listed, the Prologue play-through passes |
| 4b | The checks of step 927, by the names in Appendix B. Step 868 after its patch. Every landed step test and review test. `story.play.P` |
| 5 | `names.hero`: the sample's sheet compiles, and its `start` line is said by `tamsin`, the sample game's hero id. `names.field`: `- hero:` is read; `- rowan:` stops the compile and names the line. `names.setup`: with `id_prefix` `x-` in a scratch copy of the sheet, the cellar's thing ids and its trigger id start with `x-`, and its flags are `searched-x-…` and `beaten-x-…`. `names.shrine`: with the key `shrine` the byte gate passes; the old key `chapel` is an unknown key; a `shrine.candles.id` of `x-rack` gives the thing `x-rack`. `lift.boundary.compiler`: passes with both games' words, `chapel` among them, and with no allow-list line; a planted `"rowan"` string in a scratch copy of `emit_engine.py` is reported; `rowan` in a `#` comment or a docstring is not; `"# rowan"` inside a string is |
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
*   **The two packs together:** `node tools/story/tests/load_packs.mjs game-v2 <scratch>/content`.
*   **The sample:** `python3 tools/story/compile.py S --root tools/story/tests/sample-game --content
    game-v2/test/sample-game --out <scratch>`.
*   **The data checker:** `node game-v2/test/data-check.mjs --content <game folder>`, for each game.
*   **The suite:** `node tests/run.mjs --v2 --game game-v2 --only story,lift`; then the whole suite.
*   **The card:** `node sprints/cards/v2-later-first/tests/step-927.mjs` from the repository root (inside the card it
    is `node plans/v2-later-first/tests/step-927.mjs`); it fails on the code as it is and passes with the reference.
    Then every older step test and the review tests, as the card pipeline runs them.
*   **The branch, before the card's marker:** `git -C ~/Work/CinderKing branch --show-current` prints
    `compiler-any-game`.
*   **Done:** the handheld test passes and the author says go. Each goal's measure passes for the phases that were
    built; a goal whose phase fell off at the kill point is named in the design record as not met (G8 and the third
    clause of G6 with phase 7; G12 with phase 6).

--------------------------------------------------------------------------------

## Review findings

Every id of the [consolidated review](./review/consolidated_review_report.md), for the design record. "Review D1" to
"review D8" are its disagreements. The notes are Draft 4's. Where the re-review found a "fixed" to be only partly
true (B2, M1, M5, M8, M9, M12, N9, N12), the table "Re-review findings" below says what Draft 5 did about it.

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
| M18 | The doors are not explained | fixed | "Doors". `DOORS.md` is not created (D17), so no PROVENANCE row. `begins.key` names the key `*`. A row of "Risks and Mitigations" names Claude |
| M19 | `lift.schema` reads JavaScript as text | deferred | The engine half is the second refactor, item 1. A Python test meanwhile. The table "Risks and Mitigations" says the drift is not guarded in Half 2 |
| S1 | The manifest and `- was:` | fixed | Cut (RD1, RD3). The lost-id check reads the kept saves |
| S2 | The phase 5 generalisation | deferred | The second refactor, item 2. Phase 5 keeps the hero, `- hero:`, the prose and three literals |
| S3 | `emptied:`, `takes`, `free` | deferred | Future Improvements. The cost is in "The sample game's sources": four differences and two changed play-through steps |
| S4 | The fixture game, the sample game's second chapter (Draft 3's S2) and `sign` | fixed | The fixture game is replaced by the sample game and `game-v2/data` (review D6). The second chapter and `sign` are the second refactor, items 3 and 2 |
| S5 | The schema's `entries` part | deferred | The second refactor, item 1 |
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
| Review D1 | Ask the author again about 1a | fixed | Asked as decision 5 of the review; RD5 keeps it and records the departure |
| Review D2 | Is dropping the page fit harmless | fixed | No; RD4 |
| Review D3 | The first-true list as a schema attribute | rejected | As the review concludes. See M17 |
| Review D4 | `--emit engine` | fixed | Kept, with the reason |
| Review D5 | The engine imports `schema.json` | deferred | The second refactor, item 1 |
| Review D6 | What replaces the fixture game | fixed | The sample game and `game-v2/data` |
| Review D7 | A full setup schema | rejected | A table of the top-level keys, as the review concludes; the comparison test guards the move |
| Review D8 | Browser observations the hook lacks | fixed | Cut; a Future Improvement with what brings it back |
| — | "No two packs name the same `begins` flag" (part of M16) | deferred | Future Improvements: with two packs it cannot happen to matter |

Three things in this draft are not from the review. They were found in the code while fixing it: D17 (`DOORS.md`),
D18 (the map place files) and D19 (`- attach:` takes several ids).

## Re-review findings

Every finding of the two re-review reports on Draft 4. **C-** ids are the critic's
([critic_rereview_report.md](./review/critic_rereview_report.md), review stage 7): C-M1 to C-M10 are its Majors 1 to
10, C-N1 to C-N27 its Nits. **R-** ids are the readiness re-review's
([readiness_rereview_report.md](./review/readiness_rereview_report.md), review stage 9): R-X1 is its Blocker, R-M1 to
R-M13 its Majors 1 to 13, R-N1 to R-N21 its Nits. The line numbers the reports give are Draft 4's
([drafts/design-draft4.md](./drafts/design-draft4.md)). The line numbers in the last column are this file's, and each
is the line where the fix starts.

Counts: 72 findings (1 Blocker, 23 Majors, 48 Nits). 72 fixed, none rejected, none deferred. Three are fixed in a way
the report did not name; their notes say so (C-M5, C-M6, R-M7).

| # | Finding | Outcome | Note, and the line where it is fixed |
|---|---|---|---|
| R-X1 | A compiled later pack cannot load beside `P.json`: the `from` key collides | fixed | A later pack's `from` is under its own chapter id (D21, line 380). No engine code, no change to the data checker, `P.json` the same bytes. The section, with the trial on `_mergePacks` and the reasons: line 1026 (tried: line 1043). The mark table's row: line 1004. Plan rows 3.11 and 3.12: lines 1902 and 1903. The named test that loads the compiled stub with `P.json` through `loadContent`, `chapter.loads`: line 2021. Step 927's `from.joined`: line 2285 |
| C-M1 | The pack list is needed before phase 4a, which builds it | fixed | Read from phase 1 (D22). `Sources`: line 670. The lost-id check says which packs it searches: line 917. Plan row 1.5: line 1852; row 2.4 has `.packs`; row 4a.1 builds nothing: line 1913. Why the stub's phase 3 compile passes: line 1195 |
| R-M1 | The same, from the readiness side | fixed | As C-M1. `compile.py` reads `game.json` itself in phase 1 and `Sources` takes it over in phase 2 |
| C-M2 | Overrunning the time box makes two goals fail by plan, unsaid | fixed | "What is lost with each, said plainly": line 113. G8 and the third clause of G6 are named, and "engine done" is said not to be reached. The Goals' amendment sentence: line 251. The row of "Risks and Mitigations": line 1531. No measure was moved |
| C-M3 | The branch model does not say how V2NS reaches phase 4b | fixed | "The branches": line 1736. `compiler-any-game` merges `engine-rework` after V2NS lands; phase 4b does not wait for merge 1. Point 1 of "The order": line 1276. Row 4b.2 checks the branch before the marker: line 1937 |
| R-M5 | The branch plan conflicts with how the card pipeline commits | fixed | The rule, "when a card lands, the main checkout is on the branch that card belongs to": line 1749. Half 2 is built in a second worktree while a card of Half 1's is still open (on 1 Dec only V2NS, which has landed and is not yet committed); the main checkout is on `compiler-any-game` when V2LP lands. The worktree is not tried; the fallback is a row of "Risks and Mitigations" |
| C-M4 | "What each phase needs from Half 1" disagrees with the plan rows | fixed | The table: line 1776. Phase 2 and phase 6 name `tests/lift.mjs`; phase 4a names `harness.mjs` and `v2data.mjs`; there is a Stretch row; row 4a.7 is tagged (line 1919) |
| C-M5 | The follow-up id count does not add up | fixed | The count is written out: line 883. 25 different ids: 17 already written in `TALKS.md`, 8 made from words, one for each `FOLLOW-UPS.md` section. So one `- id:` line for each section is right, and `ids.kept`'s numbers are right; neither changed. (The report read `.done-…` and `.active-…` as one heading giving two ids. They are two headings, `FOLLOW-UPS.md:68` and `:82`.) Row 1.1: line 1848. `ids.kept`: line 2019 |
| C-M6 | Some cut items have no home | fixed | "Where each cut item went", one row for each: line 1698. `hero_voice` and `long_ok` are defined there and belong to the second refactor's item 2 (line 1661), with `SIGN_WORDS` and `LONG_OK`. Three items are marked dropped and replaced (`ids.py` with `mint`, the fixture game, the side file). The Non-Goals sentence is reworded: line 267. The note on RD1, for the author: line 339 |
| C-M7 | The "pick one override rule" warning is broken unrecorded; "the only precedent" is wrong | fixed | A departure row: line 571. "Departure 3", with the five rules and why not one: line 608. RPG Maker is "the only precedent for a conditional fallback": line 570; Tuxemon's two later-wins rules are named in "Departure 2": line 598 |
| C-M8 | Draft 3 is kept only in a scratch folder | fixed | Drafts 3 and 4 are copied to `drafts/` beside this file, and the head says so: line 24 |
| C-M9 | "Step" means four things | fixed | "The second refactor" replaces "the next step" everywhere; the glossary entry: line 169; the section: line 1650; the Overview: line 67. "Step" has its own entry and is said with its owner (quest step, card step, play-through step); the list in "The card" has points |
| C-M10 | "Reader" is defined two ways | fixed | The glossary keeps the one meaning: line 156. The setup table's column is "Used by (`emit_engine.py`)" and the sentence that redefined the word is gone: line 797. The engine's code is a "loader": line 231 |
| R-M2 | "Every reader already returns nothing when its key is missing" is false | fixed | The sentence is gone. `setup_of` fills a default for every key; the table of defaults, with `title`: line 836. Row 3.4: line 1895. `chapter.none` and `chapter.empty`: line 2021 |
| R-M3 | `pellas-knight` breaks the declaration's own `name` rule | fixed | With `from`, the name and giver come from the draft, as today, and may not be written (D24): line 753. `quest.schema` and `quest.from`: line 2020 |
| R-M4 | "A later pack has a `start`" has no precise meaning | fixed | "A later pack's `start`": line 1070. Written `"start": []` (D23); the stop fires on a setup `start` that is not empty, or a `voice` draft with an `intro` or `tutorial`; `thoughts` and the rest of `voice` are allowed. Row 3.11: line 1902 |
| R-M6 | The boundary check will report `chapel` | fixed | The setup key becomes `shrine` in phase 5 (D25), and the literals are built from the setup: line 1315; the setup: line 857; row 5.1: line 1949. A rough count of what else is left: line 1321. "No line is expected" is reworded: line 1502 |
| R-M7 | Row 2.11 deletes files other tests still read | fixed | `PROLOGUE-SCRIPT-proof.md` is kept, for `test_quote.RealScript`. `P-proof.json` is deleted only after rows 2.9 and 2.10 have removed its readers, which are named: line 1877. (The report offered "name the cases" or "keep the files"; this does one of each) |
| R-M8 | Phase 2 leftovers in `compile.py`; two `DELETE` markers | fixed | Row 2.6 names the imports, `shadowed`, `plays` and `render_play`: line 1872. `DELETE` has one home, `sheet.py`, and both files import it: line 1873; the glossary: line 175 |
| R-M9 | The commit groups break "unit tests at every commit" | fixed | Rows 2.1 to 2.13 are one commit: line 1861. Rows 7.1 to 7.4, and rows 7.5 to 7.7: line 1977. The rule now names the unit tests |
| R-M10 | "It adds lines" is false for several edits; the table leaves edits out | fixed | The rule is "adds or changes, and the row says which": line 1779. The table: line 1776. The rows: 2.9, 4a.7 (line 1919), 5.6 (line 1954), 6.3 (line 1968), 7.6, 7.7 (line 1989). The row of "Risks and Mitigations": line 1546 |
| R-M11 | Row 3.4 contradicts itself | fixed | "Keep the two classes `Ref` and `QuestOn`"; only the Python-written values go: line 1895 |
| R-M12 | Phase 4b's rows do not match "the five steps" | fixed | Rows 4b.1 to 4b.4 are points 2 to 5; point 1 is the precondition and is stated on row 4b.1; each row names its commit, `queue.json` among them: line 1930. "The order": line 1273 |
| R-M13 | D11 needs cells; `load_maps` keeps only names | fixed | `load_maps` keeps each spot's cell, by the engine's own rule: line 1100. In row 4a.3: line 1915 |
| C-N1 | "S2" is not defined | fixed | Written out, with "(Draft 3 called it S2)": line 322. In this table and the one above, S2 is only a review id |
| C-N2 | "Stage" against "stages 7 and 9" | fixed | "Review stage", with a glossary entry: line 173 |
| C-N3 | Review ids cited in four forms | fixed | One form, stated: line 294 |
| C-N4 | The `STAGING` entry uses "setup" | fixed | "The Prologue's staging data": line 144 |
| C-N5 | "Kind" drifts; "each today's data" does not parse | fixed | The glossary claim is softened and the sentence rewritten: line 162. P8 is left as it is: "a new kind of thing" is the everyday sense the entry now allows |
| C-N6 | "The six names in two places"; "every list with a `when`" | fixed | "Five names in the list `FIRST_TRUE`, and `talks` in a branch of its own"; "every list to which the table gives a place for the flag": line 1020 |
| C-N7 | "Mark" used outside its definition | fixed | Alternatives F, G, H and J are reworded: line 1600. The second refactor's item 4 no longer says "becomes a mark" |
| C-N8 | "Phases 1 to 4b" against 0 to 4b | fixed | Line 72 |
| C-N9 | The status line says V2NW is not committed | fixed | "Half 1 today" is redone and dated: line 42 |
| C-N10 | The stub has five names | fixed | "The stub Chapter 1", short form "the stub": line 195 |
| C-N11 | Table cells hold four to six sentences | fixed | The two long cells of "Patterns at a glance" hold the claim; the reasons are in prose: line 589. The time-box row of the risks table likewise: line 1531 |
| C-N12 | Citations point at bold lead-ins; "Risks" is not the heading | fixed | Three lead-ins are headings now: lines 101, 531 and 943. "Risks and Mitigations" is written in full: line 1135 |
| C-N13 | The card folder under two paths, unexplained | fixed | "A card folder's two paths": line 199 |
| C-N14 | Alternative C's "worst case"; phase 5's status | fixed | Phase 5 is not on the fall-off list, and why: line 109. Alternative C: line 1576 |
| C-N15 | The renumbering note is incomplete | fixed | Every Draft 3 phase is mapped: line 77 |
| C-N16 | The sample sheet has "no staging" yet gains a `start` | fixed | Phase 5 adds a `staging` part that holds only `start`: line 1468 |
| C-N17 | `begins.gate` needs a map the stub does not have | fixed | `stub_tree(tmp, own_map=True)` adds `stub-road`: line 1215. The case: line 2022 |
| C-N18 | Four mechanisms carry no pattern label | fixed | "No pattern" rows for the old games' strings and the sheet's version 3: line 565; for Doors and the fit downgrade, two rows further down the same table |
| C-N19 | Future Improvements without triggers; CUJ 4's title | fixed | Triggers added, from line 1686. CUJ 4 is "The sample game has a chest": line 482 |
| C-N20 | The "Why" legend leaves out 1a to 7a | fixed | Line 1729 |
| C-N21 | `DELETE` is not defined | fixed | A glossary entry: line 175 |
| C-N22 | The schema's partial copy leaves out the bigger gap | fixed | "A partial copy, twice over": the field table is for commands only. The table row: line 581; "The schema file": line 1365 |
| C-N23 | Tuxemon's `template` is looks, not behaviour | fixed | Line 582 |
| C-N24 | The `begins` departure is overstated for Solarus | fixed | "Departure 1": one key for the whole game against one flag for each chapter: line 591. The row: line 568 |
| C-N25 | "Tuxemon has no order" goes past the study | fixed | "Every matching event starts, so order picks no winner": line 603 |
| C-N26 | Tuxemon missions are graphs of steps | fixed | Only "one game-wide table keyed by id" is claimed: line 564 |
| C-N27 | Phase 4a's pattern cell has no departure note | fixed | "(a departure, RD5)": line 87 |
| R-N1 | Line citations drifted since V2NA and V2NW | fixed | Cited again from today's files: `actors.js:235-239`, `walk.js:351-354`, `:448-465`, `:459`, `:460-462`, the four branches of `content.js` as V2NS leaves it (`:148-155` to `:186-193`), `store.js:111-155`, `fit.py:17`, `conds.py:62` and `:5`, `use()` at `:80` with its calls `:154` to `:487`. The head says card pages cite again: line 31 |
| R-N2 | "Half 1 today" is stale | fixed | As C-N9: line 42 |
| R-N3 | Suite wiring is left out | fixed | "How they are wired": line 1813 |
| R-N4 | The lost-id check should name the lists it searches | fixed | Line 922 |
| R-N5 | The stub's `flags.json` is `{"flags": {…}}` | fixed | "Merged into the `flags` object": line 1190 |
| R-N6 | Name the stub's journal route | fixed | The scene event `{"event": "journal", …}`: line 1209 |
| R-N7 | `Sources.quest` should add `"id"` | fixed | Line 652 |
| R-N8 | Row 1.2: the table is read by position | fixed | "As its 11th column": line 897, and row 1.2 |
| R-N9 | The field pattern at `:1050`; `- rowan:` detection is new code | fixed | Line 1305; rows 1.4 and 5.1 name the pattern |
| R-N10 | Appendix A row 22: which tests skip how | fixed | Line 2262 |
| R-N11 | Does sheet version 3 still take `{"kept": true}` and `new` | fixed | Both are errors from phase 2, in both versions: line 698; row 2.5; the case `sheet.gone` |
| R-N12 | The "Why" legend leaves out 1a to 7a | fixed | As C-N20: line 1729 |
| R-N13 | `--content` for the story tree is added twice | fixed | Once, in row 3.5: line 1896. Row 5.4 points back to it |
| R-N14 | "Six first-true names" against five in `FIRST_TRUE` | fixed | As C-N6: line 1020 |
| R-N15 | Vague references in rows 4a.8, S.3 and 0.2 | fixed | Row 4a.8 names the four cases: line 1920. Row S.3 names the three files. Row 0.2 says how the skip is seen: line 1837 |
| R-N16 | The `begins.start` message | fixed | "Says to use a trigger instead": line 2021 |
| R-N17 | `tamsin` is undefined | fixed | Line 1460 |
| R-N18 | G12's measure is wider than `schema.none-left` | fixed | The named search is the measure: line 263 |
| R-N19 | The amendment line has no plan row | fixed | Row 8.3: line 1999 |
| R-N20 | The phase 3 dependency row omits `tests/saves/` | fixed | Line 1787 |
| R-N21 | The Draft 3 copy pointer is a scratch path | fixed | As C-M8: line 24 |

Four things in this draft are not from either report. They follow from the fixes: `Sources.others` (the lost-id
check needs the later packs too, not only the earlier ones); the two stops on a chapter id (listed twice; `sheet`,
`script` or `vocab`), which D21 needs; the test `ids.listed`; and Alternatives M and N, which record the two fixes
of R-X1 that were not chosen.

## Where the earlier review items are answered

RR1 to RR8 are the items of "Half 2: blockers and majors" in Half 1's
[readiness re-review](../engine-rework/review/readiness_rereview_report.md). CR1 to CR4 are design findings 1 to 4 of
its [critic re-review](../engine-rework/review/critic_rereview_report.md).

| Item | In short | Answered in |
|---|---|---|
| RR1 | Prologue code in the emitter outside `STAGING` | "The names seam", in part: the hero, the prose and the literals leave. The named event handlers stay: the second refactor, item 2 |
| RR2 | The table of every read is incomplete | Appendix A |
| RR3 | The quest schema | "The quest declarations" |
| RR4 | `fit.py` models the old talk box | "The talk-box check" |
| RR5 | `load_vocab`'s path; a drift test | "The schema file": one path from the tools' own folder. The drift test is the second refactor, item 1 |
| RR6 | Grammars for searches, item spots and the sign kind | Not in Half 2: the second refactor, item 2. `kind:` in a containers draft: "Kinds" |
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
| 1 | The talk box's six numbers | `compile.py:60` (`build.js`), used at `emit_engine.py:986` | `fit.DEFAULTS` (`fit.py:17`), the same six numbers; none after the stretch |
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
| 22 | The tests' builds | `tools/story/tests/helpers.py:14`, `:17`, `:26-27`; `skipUnless(have_build …)` on the classes of `test_compile` (`:21`) and `test_emit_engine` (`:36`); `skipTest` inside two cases of `test_fit` (`:69-70`, `:109`); `test_proof`. `test_quote` has no skip and reads no build | `game-v2/data` and the sample game |

Rows 8, 10, 12, 20 and 21 are removed. Rows 14 and 16 to 18 read `build.world[...]` or `build.folder` directly today;
those four lines change to the `Sources` calls named.

## Appendix B: the checks of step 927

For the card folder. The test runs in Node on the sample game's data, with a second and a third pack made in the test
(`sampleJson` of `sprints/cards/v2-save-key/tests/_sample.mjs` can make them), and on CinderKing's data with the
compiled stub pack from `assets/C1.json`.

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
| `from.joined` | CinderKing's data with `assets/C1.json` as the second pack loads with no error, and the joined `from` holds the Prologue's `sheet`, `script` and `vocab` and one more key, `C1`. A second pack whose `from` has the first pack's three keys still throws, as today: the card does not touch that branch |
| `untouched` | What `getJson` gave is not changed. A `packs` entry with `begins` loads the same as one without |
| `saves` | CinderKing's data with `assets/C1.json` as the second pack, and the copies of kept saves 7 and 8: both read with nothing dropped. On 7, Pella's talk, her place, the light and the journal line are the Prologue's, and the stub's notice has no picture, is not solid and has no entry. On 8 they are the stub's, and the notice is there |

It fails on the code as it is (`talks.later-first`, `lists.later-first`, `three-packs`, `pick.after`, `saves`) and
passes with the reference. `from.joined` passes before and after: it is there so that the card cannot break it.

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
*   **Whether the boundary check passes on the compiler with no allow-list line** after phase 5. The real check
    cannot read Python yet. A rough count was run instead (see "The names seam"): it drops `#` comments by a simple
    rule and does not drop docstrings, so it can only over-count, but it is not the check.
*   **The fix of re-review R-X1 on a pack the compiler wrote.** It was tried on `_mergePacks` with `P.json` and a
    second pack made by hand in the three forms (run). The compiler's change is not built, so no compiled later
    pack exists yet; `chapter.loads` is the first real proof.
*   **That nothing outside the engine reads a joined pack's `from`.** Searched in `game-v2/core/`, `systems/`,
    `pages/`, `main.js`, `tests/` and `tools/` for a read of the key (run); the card folders' step tests were
    searched for `pack.from` only.
*   **The second worktree.** Whether the whole suite runs from `~/Work/CinderKing-half2` with a link to
    `game-v2/node_modules` was not tried. `sprints/v2pipe.sh` is the one file found that names
    `~/Work/CinderKing` by its full path (run: a search of `tests/`, `tools/` and `sprints/*.sh`).
*   **The defaults of an empty setup.** The lines that index the setup directly are the re-review's list, checked
    against a search of `emit_engine.py` for `st[` (run). No sheet without `staging` was compiled, because the
    change is not built.
*   **Whether dropping the map place files changes the report.** It cannot change the maps the compile sees (a `.tmj`
    replaces a place file's entry whole, `emit_engine.py:337-351`); the report's "source" lines were not compared.
*   **`tools/story/storytree.html` and `tools/story/quote.py`:** one person's name each (run: a count); not opened at
    those lines.
*   **The study citations.** Those the review's critic confirmed, and the ones it gave, were spot-checked against
    `tuxemon.md`, `solarus.md` and `revisit.md` (run: 17 places). The clones `S/`, `Z/` and `T/` were not opened for
    this draft. RPG Maker's page rule is the review's own check of the official help; I did not open the page.
    Alternative F's "page condition on a variable" is from memory.
*   **The session counts.** All are guesses, and review stage 8 made most of them. Draft 5 moved work between
    phases 1 to 4a and added `chapter.loads`, the defaults and the `shrine` rename; that the total stays 6.25 is a
    guess too.
*   **This draft has had no review.** Drafts 3 and 4 were reviewed; the review cap is reached, so Draft 5 gets no
    further round. The main session checks its fixes against the two re-review reports, with the table "Re-review
    findings".

--------------------------------------------------------------------------------

*Drafted with EGM*
