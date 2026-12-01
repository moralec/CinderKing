# The compiler for any game: concept brief (brainstorm)

*   **Author:** Claude, for the author (Carlos)
*   **Date:** 2026-11-30
*   **Status:** Brainstorm, step 1 of the Elephant & Goldfish flow. The nine questions were answered by the author on 30 Nov
    ("all recommended"); see "Decisions" below. No code or data was changed.
*   **The ask:** Half 2 of the engine rework, as set out in
    [engine-rework/design.md, "Half 2: the compiler for any game"](../engine-rework/design.md).
*   **Builds on:** [systems-before-ch1/design.md](../systems-before-ch1/design.md) (approved 29 Nov; Pieces 2 and 3),
    [readiness_rereview_report.md](../engine-rework/review/readiness_rereview_report.md) (Half 2, items 1 to 8),
    [critic_rereview_report.md](../engine-rework/review/critic_rereview_report.md) (design findings 1 to 7).

**How this brief was made.** The brainstorm skill is a conversation: it asks the author open questions, then sends the idea to
six reviewers. The author was not in this session. So each question is written down in section 4 with options and a
recommended answer, and **the six-reviewer pass has not run**: the skill forbids it before the author confirms the working
idea. What I say against my own recommendation (section 3, "What is weak") is my own reading, not a review.

All paths are from the repository root. Line numbers are those of commit 9135a4e (branch `engine-rework`). Every file cited was
opened. Guesses are marked "(guess)". Things I ran are marked "(run)": they wrote only to the session's scratch folder.

--------------------------------------------------------------------------------

## Decisions (author, 30 Nov and 1 Dec; the review's seven on 1 Dec)

### 30 Nov

The author answered the nine questions of section 4 with: "all recommended". So:

| # | Question | Decided |
|---|---|---|
| Q1 | The time | a. The box stays 7 sessions, in the fixed order of section 5. At the kill point the fit model falls off first, then kinds beyond the containers. *The fall-off order was changed on 1 Dec (4a). After the review (RD2) the plan is about 6 sessions* |
| Q2 | The old game's emitter | a. `--emit phaser` is retired in Half 2. The branch `prologue-frozen` keeps it |
| Q3 | How the setup moves | b. One checked move of the whole `STAGING` block into the sheet. No shared drafts reader in Half 2 |
| Q4 | The shape of a quest | b. The shape the code reads today, with `STAGING`'s fields folded in |
| Q5 | The fit check | a. The engine's box is modelled in Half 2, after phase 3. ***Reversed on 1 Dec (5a)*** |
| Q6 | The strings from the old games | a. A new draft, `story/drafts/FROM-THE-OLD-GAME.md`, with a `PROVENANCE.md` row |
| Q7 | The sample game's sources | a. `tools/story/tests/sample-game/`. The compiled pack goes to `game-v2/test/sample-game/data/story/` |
| Q8 | The word list | a. `game-v2/core/vocab.json`. ***Replaced on 1 Dec (3a)*** |
| Q9 | A quest across chapters | a. Declared once, in the sheet of the chapter where it starts. Every compile reads all sheets. ***Replaced on 1 Dec after the review (RD6):*** *one `story/quests.json` per game* |

The author's answers to the design draft's two questions, 30 Nov: "I trust your recommendation. Although I would suggest
for obvious reasons that some kind of chapter marking is necessary."

| # | Question | Decided |
|---|---|---|
| N1 | Piece 4's chapter condition | In, option c. Every pack after the Prologue's gets the chapter mark on entries the compiler writes; `P.json` stays byte-identical; the engine sets the save's chapter at a chapter's cover. This adds a phase and two engine cards, and brings the count to 9.5 sessions. ***Replaced on 1 Dec (1a):*** *chapter marking stays in; its form changed, and one card is left* |
| N2 | Where a reply's id is written | Option a: an `- id:` line in each reply's section of `story/drafts/FOLLOW-UPS.md` |

Also 30 Nov: the author loosened N8. Chapter 1's story, maps and art may go ahead now; only its wiring waits, for the
design's phases 1 to 4.

### 1 Dec

The author, 1 Dec: "I don't like the idea that we are reinventing the wheel instead of copying a proven pattern" and
"Solarus and Tuxemon should be our North Star." That is now a standing rule: every phase and mechanism of the design
names the pattern it copies (Solarus, Tuxemon, RPG Maker, the Pokemon decomp), or says that there is none.

The plan was set beside the two projects in [revisit.md](../engine-rework/north-star/revisit.md), with the studies
[solarus.md](../engine-rework/north-star/solarus.md) and [tuxemon.md](../engine-rework/north-star/tuxemon.md). The
author answered its seven questions with: "1a. 2a. 3a. 4a. 5a. 6a. 7A." All are the recommended answers. So:

| # | Question | Decided | Changes |
|---|---|---|---|
| 1a | How the game knows a new chapter has begun | One `begins` flag per chapter pack, listed in `game.json`. The compiler adds it to every entry of that pack. Later packs are tried first: one engine card. The save screen works the chapter out from the flags | Replaces N1's "exactly this chapter" mark. Card A (the cover sets the chapter) and the design's open question N3 go |
| 2a | Two chapters give the same person something to say | The later chapter's entry wins when its condition holds; else the earlier one's. Each chapter writes new words for the people it meets again | `P.json` is not marked |
| 3a | One schema file in place of the word list | Yes: `game-v2/core/schema.json`, read by the compiler and the data checker (Solarus's `EntityData` pattern) | Replaces Q8, the word list and its two drift tests |
| 4a | The time box | 7 sessions stays the kill point. What falls off: part of phase 8 (the sample game's second chapter, the kind `sign`), then phase 7 | Changes Q1's fall-off order. *Changed again after the review (RD1, RD2): S2 and `sign` are out of Half 2, and the page fit is a stretch* |
| 5a | The page-fit check | One fitter: the engine's own, run by a test. A line that does not fit is reported by the test run, not by the compile | **Reverses Q5, and the design's D6, of 30 Nov.** No fit model in Python, no golden pages. *After the review (RD4) this is the stretch; until it is built the old model stays and only warns* |
| 6a | Story lines by id, in a text file apart from the pack | No, not now | none |
| 7a | CinderKing's data in its own folder | Later: after merge 2, as its own small design | Listed under the design's "Future Improvements" |

Also dropped on 1 Dec, as the brief proposed: the throwaway gate scene of "Decisions I would make without asking"
below. Its parts live in the sample game's second chapter, which is kept. The stub Chapter 1 for CinderKing is kept
too, as a test fixture.

Draft 3 of the design (1 Dec) takes these answers. It also settles what the brief left open, and puts three new
questions to the author (N4 to N6 there):

*   a later chapter's thing carries the `begins` flag in its `show` and in each of its `says` entries;
*   a gate cannot carry it, so a later chapter's gate on an earlier chapter's map stops the compile;
*   the one card leaves gates in their order;
*   two entries of the Prologue's east road must change when Chapter 1 is wired, which is outside Half 2.

Draft 3 counts 9.0 sessions (Draft 2: 9.5; the brief: 8.5).

### 1 Dec, after the review

Draft 3 had the full five-stage review on 1 Dec ([consolidated_review_report.md](./review/consolidated_review_report.md)):
6 Blockers, 25 Majors and 14 Nits after deduplication. Its main finding: 9.0 sessions against a time box of 7, and about
27 of the 76 raw Blockers and Majors were against features that are not on Chapter 1's path. It put seven decisions
to the author. He answered on 1 Dec: "All recommended". So:

| # | Question | Decided | Changes |
|---|---|---|---|
| RD1 | How big Half 2 should be | a. Cut to the smaller scope of the review's stage 8: about 6.25 sessions and a 0.5 stretch. Out of Half 2: the manifest, `ids.py`, `mint` and `- was:`; the general readers for searches and item spots, the event types, the `drafts` list; `emptied:`, `takes` and `free`; the schema's `entries`, `pack` and `files` parts and the engine half of `lift.schema`; the fixture game; the sample game's second chapter and `sign`; the browser takeover checks. Each goes to the design's "Future Improvements" or "After merge 2: the next step", with what brings it back | Changes 4a's fall-off order. Chapter 1's needs end at 3.75 sessions, not 4.75 |
| RD2 | Plan to 6 or 7 sessions | a. About 6. The narrowed measures of G6, G7, G10, G11 and G12 are accepted and stated in the design; one amendment line goes into `docs/design-records/engine-rework.md` when the design is approved | Changes Q1 |
| RD3 | A renamed id in an old save | a. Drop `- was:`. The compile stops when an id a kept save holds disappears. A real save upgrader is a Future Improvement | The design reads the kept saves in the compile (`--saves`) |
| RD4 | The talk-box check without the engine's fitter | a. The old fit model's failures become warnings. The engine's fitter in a test is a stretch | Amends 5a: the aim stands, the build may wait |
| RD5 | Answer 1a departs from both studies | a. Keep 1a. Record the departure (the studies ask for a declared progress value, not a flag name) and why: the Prologue already sets `left-for-thornwood`, so `P.json` stays byte-identical, and one engine card is enough | none to the plan |
| RD6 | Where quest declarations live | b. One `story/quests.json` per game, as Tuxemon's mission table. Each declaration names the pack that writes its record, which also ends the double write of a quest that spans two chapters (`game-v2/core/content.js:185-190`) | **Replaces Q9.** No compile reads every sheet |
| RD7 | Closing an exit on an old map | a. A blocking thing with `show`, labelled interim. A condition on exits is for later | The design's open question N4 is closed |

Also the author, 1 Dec: "Can we do this in steps. We can make the smaller scope first - test and then do another
refactor. So we don't change all at once." So the design has a section "After merge 2: the next step": a second
refactor with its own design, handheld test and merge. It holds five pieces: the engine reads the schema file itself;
reusable behaviours for searches and item spots; the sample game's second chapter; a condition on exits; CinderKing's
data in its own folder (7a).

Draft 4 of the design (1 Dec) takes these answers and fixes the review's Blockers and Majors. It counts 6.25 sessions
and a 0.5 stretch. Three things in it come from the code, not from the review: `story/drafts/DOORS.md` is not created
(the pack holds the door line as new text, and the byte gate keeps it so); the map place files are no longer read;
and `- attach:` takes several reply ids, because the one `## mark` section matches two replies. Its table "Review
findings" says what became of each finding.

Shape C is the plan. The design is [design.md](./design.md). Sections 1 to 5 below are kept as written, as the record;
their phase numbers, their count of 8.5 sessions, the word list, the Python fit model, the gate scene and quests
declared in the sheets are from before these decisions.

Two counts in this brief were short, found while drafting the design. The old games supply fourteen strings, not ten: the
ten lines, three quest names and "the Ham Thief". And the sheet's replies carry no ids of their own, so Piece 2's premise
("sheet replies already have them") does not hold; the design says what is done instead.

--------------------------------------------------------------------------------

## Overview

Half 2 must make the story compiler (`tools/story/`) take any game and any chapter, read nothing outside the repository, and
leave the Prologue's pack the same bytes. Chapter 1 waits for it. The box is seven sessions.

The working idea, in three sentences. Keep the one emitter and change it in place, but cut it along three seams instead of
moving 27 setup keys one by one: (1) put a repo-fed object behind the same calls the old build answers today, (2) move the
whole Prologue setup out of Python into the sheet in one checked move, (3) take the hero and the one-place handlers out.
Do fixed ids, new quests and any-chapter first, so that what Chapter 1 needs is done after about four sessions.
My estimate for all of Half 2 is 8.5 sessions (guess), which is over the box; question 1 asks what to do about that.

## Analysis

### 1. Today's compiler in a page

**The starting point holds.** Compiling the Prologue today gives `game-v2/data/story/P.json` byte for byte (run:
`python3 tools/story/compile.py P --emit engine --out <scratch>`, then `cmp`; 136,721 bytes). The compiler's 115 unit tests
pass, 3 skipped (run: `python3 -m unittest` in `tools/story/tests/`). They are not part of `tests/run.mjs`.

**What is built and what is not.** Piece 1 (books from drafts) is built (`tools/story/bookdraft.py`). Piece 2 (fixed ids) and
Piece 3 (setup into the sheet) are not: there is no `ids.py`, no `drafts.py`, no `manifest.json`, no `- id:` line in
`story/drafts/FOLLOW-UPS.md`, and `STAGING` is whole. The engine already loads every pack `game.json` lists
(`game-v2/core/content.js:64-72`); I did not check the merge rule or the chapter condition of Piece 4. Half 1's sample game
and `tools/build.mjs` do not exist yet at this commit.

**Size, and what each part is tied to.**

| File | Lines | General | Tied to CinderKing or the Prologue |
|---|---|---|---|
| `emit_engine.py` | 2648 | `validate` and the pack checks (`:2128-2499`, about 370 lines); the quote, fit and page checks; `dumps` | see the next table |
| `compile.py` | 805 | the sheet model, the string classes, ordering (D4), coverage | 13 reads of the old build; the default path to it (`:715`, `:734`); the refusal of new quests (`:189`); moods fixed (`:61`) |
| `storytree.py` | 517 | the page it draws | the id `rowan`, his name and portraits (`:50`, `:66`, `:100-151`, `:212-228`, `:419-425`, `:497`) |
| `emit_phaser.py` | 339 | - | the old game's emitter; its `Build` class is the door to the old build (`:29-93`) |
| `sheet.py` | 241 | the sheet's schema (version 2) | the four "code only" sections (`:41`) are an old-game idea |
| `conds.py` | 235 | conditions | "Rowan" in the plain-words text (`:169-177`) |
| `quote.py` 229, `fit.py` 122, `bookdraft.py` 92, `item_stories.py` 98 | 541 | all of it | `fit.py` models the old game's box (`fit.py:1-25`) |
| `tests/` | 1672 | `test_conds`, `test_quote` | `helpers.py:14` and five test files lean on the old build |

**Inside `emit_engine.py`.**

| Part | Where | Size | What it is |
|---|---|---|---|
| `STAGING["P"]` | `:68-259` | 192 lines, 33 keys (run) | the Prologue's setup: places, gates, lights, two scenes, the files of 13 drafts, spots, two player lines |
| `ASSUMED` | `:261-303` | 43 lines | report prose about the Prologue |
| `Emitter.emit` | `:461-742` | 282 lines | the main walk. It calls the build for each quest (`:463`, `:473`, `:492`), names the Prologue's events one by one (`:575-603`), and fixes the order of the drafts in one line (`:562`) |
| The draft readers | `:782-1705` | about 900 lines | about ten readers, each with its own small parser: cellar, follow-ups, talks, voice, observations, thoughts, keepsakes, tips, containers, chapel candles, signs. None share code |
| Sound and overlay ids | `:46-47` | 2 lines | the same ids `game-v2/data/audio.json` and `overlays.json` already hold (run: I compared them) |
| The hero's id as a string | about 17 code lines (run) | - | `"who": "rowan"` and the draft key `rowan` (`:1050`, `:1101`, `:1155`) |

**The old build is read less than it looks.** I ran the Prologue compile and listed what it takes from the two old builds:

*   three quests' shape (`lost-things`, `cellar-rats`, `the-restless-crypt`): name, giver, each step's type and person, the
    reward, the defeat step's monster and "the Ham Thief";
*   five "kept" strings (two of Mabel's lines, three journal pages of `cellar-rats`);
*   five of Pella's lines quoted from the second old build, CK148C (run: with those two files taken off the sheet's
    `quotable` list the compile fails on exactly these five);
*   lists used only to check: 53 people, 23 quest items, 25 quest lengths, covers, rule items, monsters, 5 portraits;
*   six numbers of the talk box, which are also written in `fit.py:21` as defaults.

That is a page of facts. It is the reason shape C below is cheap.

**Two things the reviews did not list.**

*   The keepsakes reader is a one-game emitter too. It makes an id from a name (`emit_engine.py:1417`), a loot title from
    the words of a table cell (`:1536`, with "THE BARREL" as the fallback), and declares a quest inside a draft
    (`## quest`, about `:1426-1446`). `pellas-knight` comes from there.
*   The page limit decides "this is a sign" by looking for the words sign, notice or post in a thing's id (`:2548`), and
    excuses one tale by its first words (`:2549`). Both are kinds in disguise.

### 2. Three shapes

**Shape A. In place, key by key (Pieces 2 and 3 as approved, plus the review's items).** Golden tests for each draft kind.
Each `STAGING` key moves into the sheet on its own step, and each draft reader moves onto one shared reader (`drafts.py`).
Then quests, people and covers move out of the old build. Then the hero, the one-place emitters, kinds, the word list, the fit
check.

*   Cost: 11 to 13 sessions (guess). 33 keys and ten readers, each a step with its own gate.
*   Risk to the Prologue: low. Every step is small and byte-checked.
*   What is weak: Chapter 1 waits for the end, because "any chapter" is the last step of Piece 3. It does not fit the box
    by a wide margin.

**Shape B. A new general emitter beside the old one.** Write `emit_pack.py` from a clean sheet-3 schema. The Prologue's pack
is its first golden test. Delete the old emitter when the new one matches.

*   Cost: 10 to 14 sessions (guess).
*   Risk to the Prologue: low while both exist, since the old one keeps writing the pack. High at the switch.
*   What is weak: nothing can be merged until the new emitter matches 136,721 bytes. The old one holds about forty (guess) dated
    decisions of the author as code (the order of a person's entries, the fade before an entering line, which gate speaks
    first). Each must be found again by diffing. At the kill point there would be two emitters and no gain for Chapter 1.

**Shape C. In place, by seams, in the order Chapter 1 needs.** One emitter, changed where it stands. Three cuts:

1.  **The sources seam.** A `Sources` object answers the same calls `Build` answers today (`npc`, `quest`, `item`,
    `journal`, `quest_lengths`, `speakers`, `portraits`, the closed gates). It is filled from the repository: the sheet's
    quest declarations, `<content>/data/cast.json`, `items.json`, `covers.json`, `srd/`. The call sites (about 30) do not change, so
    the pack cannot change. Both old builds go.
2.  **The staging seam.** `STAGING["P"]` moves into `story/sheets/P.json` as its `staging` part in one move. A test loads
    the new part and compares it with the Python dict before the dict is deleted. The chapter check (`:363`) goes. Any
    chapter that brings a `staging` part compiles.
3.  **The names seam.** The hero's id and name come from the game folder. The handlers that name the Prologue's events
    dispatch on what the setup entry is (a trigger, a scene, encounters, a cover), not on its name. The cellar and chapel
    readers become two general draft kinds.

*   Cost: 8.5 sessions (guess; range 7.5 to 10). Section 5 has the count.
*   Risk to the Prologue: low to medium. The steps are bigger than A's. Each still ends at the byte gate.
*   What is weak: the ten draft readers stay ten readers. A new draft kind for a new game is still Python. The sheet's
    `staging` part keeps the shape of today's Python dict, which nobody designed as a file format.

**The narrow cut** is not a fourth shape. It is shape C stopped after phase 3: fixed ids, no old build, new quests, any
chapter. About four sessions (guess). The compiler would still say "rowan". It is what the kill point leaves if the rest
does not pass.

**How each shape answers the eight items.**

| Item | A, key by key | B, new emitter | C, seams |
|---|---|---|---|
| 1. Prologue code outside `STAGING` | handler by handler, late | designed away | the names seam, phase 4 |
| 2. Every read of the old build | each read rewritten at its call site | not read at all | one object behind the same calls; two tables of reads become one class |
| 3. The quest schema | Piece 3's sketch, which cannot hold the fields | new, free | the shape the code reads today, trimmed (question 4) |
| 4. The fit check | either | new model | new model, after what Chapter 1 needs (question 5) |
| 5. The word list | as Draft 3 | same | one file in the engine; sounds and overlays from the game's data (question 8) |
| 6. Grammar of each draft kind | all ten, on a shared reader | all, new | only the two that change (searches, item spots) and the kinds line; the other readers keep their grammar |
| 7. "Needs code" features | must be listed | gone | gone with the old emitter (question 2); else kept for it only |
| 8. Smaller points | same answers in all three | | see "Key decisions" |

### 3. Recommendation: shape C

**What is weak in it, first.**

*   **It is over the box.** 8.5 sessions against 7, and my guesses on this project have run short before. Honest reading:
    Half 2 as its goals are written does not fit seven sessions in any shape.
*   **It overrides an approved design in three places** (questions 3, 4 and 8). Piece 3 was reviewed in five stages; this
    brief was not.
*   **"Any game" stays partly a claim.** With ten hand-made readers, the second game's first new kind of draft needs
    compiler code. Kinds (G8) cover a new kind of *thing*, not a new kind of *draft*.
*   **The strongest case against doing it at all:** no second game exists. The narrow cut starts Chapter 1 four sessions
    sooner. Everything after phase 3 serves a game nobody has begun. Against that: the author's stated aim ("lift and shift
    this engine to another place"), his decision N8 (no game work until the engine is done), and that a compiler which
    still says "rowan" in about 17 places will be harder to clean once Chapter 1's own setup is written against it.

**Why C over A and B.**

*   The old build's part in the Prologue is one page of facts. Putting an object behind the same calls removes both old
    builds without touching one line of the emitter's logic. A rewrites those call sites one by one; B rewrites the logic.
*   Chapter 1 needs three things. In C they are phases 1 to 3. In A they come last. In B they come at the switch.
*   Every phase of C can be merged, as the kill point demands. B has no such property.
*   C does not close the door on A's shared reader. It can come later, reader by reader, when a new chapter touches one.

**How C answers each item, in short.**

1.  **Prologue code.** The event handlers (`emit_engine.py:575-603`) read the setup entry's own shape. The report's words
    are built from the entry's fields; the report is not the pack and its text may change. The fixed order at `:562`
    becomes an ordered list in the setup, with the Prologue's list in today's order. `ASSUMED` becomes the sheet's notes.
    `LONG_OK` and the sign words become fields of a kind. The cellar reader becomes `searches`, the chapel candles
    `item-spots`; each takes an `id_prefix` from the setup, so `cellar-crates` and `chapel-candles` keep their ids and
    flags. The keepsakes reader gets its ids from Piece 2.
2.  **Reads.** One `Sources` class. The old lines (ten strings) move into the repository (question 6). `--build` is
    refused with `--emit engine`. The tests are re-based on a small fixture game.
3.  **Quests.** Question 4. The sheet becomes version 3 when it has `staging` or `quests`; `sheet.validate` takes 2 and 3.
    `pellas-knight` is declared in the sheet like the others; its words stay in `KEEPSAKES.md`. The refusal at
    `compile.py:189` goes.
4.  **Fit.** Question 5.
5.  **Words.** One path, found from the tools' own folder. Sound and overlay ids are read from
    `<content>/data/audio.json` and `overlays.json`, which hold them today. The drift test runs on the JavaScript side, so
    Python never reads JavaScript: a test reads `vocab.json` and the engine's handler table (guess: I did not check how a
    test reaches the table in `game-v2/main.js:60-209`).
6.  **Grammar.** Written in the draft step for `searches`, `item-spots` and the `kind:` line only. Drafts use two field
    forms today (`at:` bare in `CONTAINERS.md`, `- key:` in the cellar file); the readers keep both. No approved draft is
    re-filed, except the seven `- rowan:` lines, which become `- hero:`.
7.  **Needs code.** The `use()` features (23 in the Prologue, run) are compared with regular expressions over the old
    game's JavaScript (`emit_phaser.detect`, `compile.py:492`). The engine path already throws the result away
    (`compile.py:776`). With the old emitter retired they go. The rule for the engine: a command or condition that is not
    in the word list fails `validate`. When the compiled sample pack and the hand-written one differ, the compiled one
    wins after one reviewed diff, and the hand-written file is replaced by it.
8.  **Smaller points.** Under "Key decisions".

## Goals vs. Non-Goals

*   **In-Scope Goals:** G5 to G9 of the engine-rework design. Fixed ids (Piece 2). The Prologue's setup and quests in the
    sheet. No read outside the repository. A chapter with a quest declared only in its sheet. The hero's id and name from
    the game folder. A boundary check on `tools/story/`. One kind the Prologue lacks, used by the sample game. A scene of a
    new chapter compiled and played by a test. The handheld test and merge 2.
*   **Out-of-Scope Non-Goals:**
    *   One shared drafts reader (`drafts.py`) and re-filing the approved drafts. Later, reader by reader.
    *   Any change to the pack's shape or version, or to engine code. If the drift test needs engine code, that is a card.
    *   The play report (Piece 5), the manifest's label and plain-words fields, save version 3.
    *   Chapter 1's content.
    *   An editor, live preview, a content browser.
    *   Fixes to the old game's emitter.

## Key Decisions & Staging for Next Steps

### 4. Questions for the author

Only decisions that change the design. Each has options and my answer.

**Q1. The time.** My count is 8.5 sessions (guess) against the box of 7. What gives?

*   a. Keep 7 and the fixed order of section 5. At the kill point you decide, as the design already says. What falls off
    first is named now: the new fit model, then kinds beyond the containers.
*   b. Make the box 9.
*   c. Take the fit model and kinds out of Half 2 now and plan for 7.
*   **My answer: a.** The order already puts Chapter 1's three needs in the first four sessions. A larger box changes
    nothing about what is built first, and cutting G8 now gives up a goal before trying.

**Q2. The old game's emitter (`--emit phaser`).** It is the only reason the `Build` class, the old build's path and the
"needs code" list stay in `tools/story/`.

*   a. Retire it in Half 2. The branch `prologue-frozen` keeps the old tool as it was.
*   b. Keep it, untouched. Its tests are skipped when the old build is absent.
*   **My answer: a.** With b, a path outside the repository stays in the compiler and the boundary check needs an
    allow-list line from day one. I found no use of it since the engine emitter took over (guess: I did not search
    `sprints/`).

**Q3. Piece 3's way of moving the setup.** Approved: one `STAGING` key per step, each reader moved onto a shared reader.

*   a. As approved.
*   b. One move of the whole block into the sheet, checked by a test that compares the two; no shared reader in Half 2.
*   **My answer: b.** It is data moved to data. The key-by-key route is about three sessions more (guess) and gives
    Chapter 1 nothing. This overrides Piece 3 in method, not in result: the setup still ends in the sheet's third part.

**Q4. The shape of a quest in the sheet.** Approved Piece 3: `{id, name, steps: [{kind, who, item, count}], rewards,
items}`. The emitter reads more: a step's `type` and `npc`, `monster` and `as`, the reward's XP and gold, who pays gold,
the finds and defeats.

*   a. Piece 3's shape, grown until it holds those.
*   b. The shape the code reads today (the old build's quest, cut down to the fields read), with `kind`, `chapter`,
    `pays_gold`, `finds` and `defeats` from `STAGING` folded into it.
*   **My answer: b.** No call site changes, so the pack cannot change. Renaming `type` to `kind` and `npc` to `who` can be
    done later as one checked step if you want the nicer words.

**Q5. The fit check.** It models the old game's box: 22 letters beside the face, 29 below. The engine's box is 28 and 37
(`game-v2/data/layouts.json`, `talk.measure`). The check is stricter than the game. It never changes the pack.

*   a. Model the engine's box in Half 2, with golden pages made by running `game-v2/core/textfit.js`. Some warnings of
    today ("fits only without the face") will go. I have not opened `textfit.js`.
*   b. Keep the old model and its numbers, which `fit.py:21` already holds. No verdict changes. Model the new box later.
*   **My answer: a, placed after phase 3.** With b, Chapter 1's lines are written to a box narrower than the one the
    player sees. It is the first thing cut at the kill point.

**Q6. The ten strings that come from the old games.** Five "kept" (two of Mabel's lines, three journal pages) and five of
Pella's lines quoted from the second old build. All are in the game today.

*   a. A new draft, `story/drafts/FROM-THE-OLD-GAME.md`, holding the ten, marked approved with today's date, and listed in
    the sheet's `quotable`. The sheet's `{"kept": true}` entries become plain quotes of it.
*   b. Declare each as `{"new": ...}` in the sheet.
*   **My answer: a.** They are not new text. A draft keeps the rule "every line the player reads lives in one file you
    approve". It needs a `PROVENANCE.md` row.

**Q7. Where the sample game's sources live** (its sheet, script, drafts, `titles.json`, `flags.json`, kinds).
`docs/WHERE.md` says `game-v2/` never holds sources.

*   a. `tools/story/tests/sample-game/`. The compiled pack goes to `game-v2/test/sample-game/data/story/`.
*   b. `game-v2/test/sample-game/story/`, with a line added to `docs/WHERE.md`.
*   **My answer: a.** It keeps your rule as written. The compiler is called with two folders: `--root` for the sources and
    `--content` for the game folder.

**Q8. Where the word list lives.** Three paths are written down: `game-v2/data/vocab.json` (approved Piece 3),
`game-v2/core/vocab.json` (Draft 3), `game-v2/src/core/vocab.json` (the code, `emit_engine.py:317`).

*   a. `game-v2/core/vocab.json`. The command words are the engine's handlers, so the list is the engine's.
*   b. `game-v2/data/vocab.json`, as approved. Then every game folder carries a copy.
*   **My answer: a.** It overrides Piece 3, because Half 1 has since drawn the line: `data/` is the game.

**Q9. A quest that runs across chapters.** The Restless Crypt is declared in the Prologue's pack with `chapter: 1`. Chapter
1's sheet will give words to its later steps.

*   a. A quest is declared once, in the sheet of the chapter where it starts. Compiling any chapter reads the quest
    declarations of every sheet in `story/sheets/`.
*   b. One game-wide file, `story/quests.json`.
*   **My answer: a.** It follows Piece 3 ("quests in sheet 3") and Piece 4 ("The Restless Crypt stays in the Prologue's
    pack").

### Decisions I would make without asking

*   **The byte gate** covers `P.json` and `items.P.json`. The report (`emit-engine-report.md`) and the story tree page are
    not gated; their words change when names leave.
*   **Flags.** `--root` is where `story/` is; default, the repository. `--content` is the game folder; default,
    `<repository>/game-v2`. Every `game-v2` path written in the compiler (`emit_engine.py:317`, `:336`, `:2587-2598`)
    becomes `--content`. Maps are read from `<content>/data/maps/`, and from `<root>/tools/maps/places/` when it exists.
*   **`ids.py` and `manifest.json`** are created, as Piece 2 says. **`drafts.py`** is not.
*   **`DOORS`:** the line "Nobody home." (`STAGING`, `doors`) moves into a draft as Piece 3 says, in phase 3.
*   **Golden files** for kinds: `tools/story/tests/golden/<kind>/`.
*   **The gate scene.** Two proofs, not one. The sample game's chapter is compiled from its sources and stays as a test.
    A throwaway Chapter 1 for CinderKing (one person, one talk, one new quest, one trigger, one sound) is compiled into a
    scratch folder, played by a test, and deleted, as the approved design says.
*   **Who writes it.** The compiler is a tool, so it is Claude's work under the hybrid rule: no cards.

### 5. Phase outline

**The gate, at the end of every step:** compile the Prologue into a scratch folder; `P.json` and `items.P.json` must be the
same bytes as the committed ones. From phase 2 on, the gate also runs with `CK96A_BUILD` set to a folder that does not
exist. A step that must change the pack says so and comes with the diff for the author. I expect none.

| Phase | What | Sessions (guess) | Needs Half 1? | Gate, and what else proves it |
|---|---|---|---|---|
| 0 | The gate as a test in the suite; the compiler's unit tests added to the suite | 0.25 | no | the gate passes on the code as it is |
| 1 | **Fixed ids** (Piece 2): `- id:` lines with today's ids; `attach` by id; `ids.py`; the first `manifest.json` | 1 | no | gate; rewording a follow-up in a scratch copy keeps its id |
| 2 | **No old build:** the sources seam; quest declarations in the sheet; the ten old strings in the repository; tests re-based; the old emitter retired (Q2) | 1.25 | no | gate, with no old build present |
| 3 | **New quests and any chapter:** the setup into the sheet in one move; the chapter check and the refusal of new quests go; `--content`; sound and overlay ids from data; a stub Chapter 1 with a new quest compiles | 1.5 | no | gate; the stub compiles and the engine loads it |
| | **Chapter 1's needs end here: 4 sessions (guess)** | | | |
| 4 | **Names out:** the hero from the game folder; `- hero:`; the event handlers; `searches` and `item-spots`; `conds.py` and `storytree.py`; the boundary check on `tools/story/` (G7) | 1.25 | the boundary rule | gate; the boundary check with both games' words |
| 5 | **The word list:** one file, one path, the drift test | 0.5 | no | gate; the drift test fails when a word is removed |
| 6 | **The fit model** of the engine's box (Q5) | 0.75 | no | gate; golden pages; the list of verdicts that changed |
| 7 | **Kinds and the sample game** (G6, G8): `story/kinds.json`; the sample compiled from its own sources, with a kind the Prologue lacks | 1 | the sample game | gate; the compiled sample pack against the hand-written one |
| 8 | **The gate scene, the handheld, merge 2** (G9) | 1 | `tools/build.mjs`, the kept saves | gate; the scene played by a test; the handheld test of Phase 1.3 |
| | **Total** | **8.5** | | |

*   Phases 0 to 3 need nothing from Half 1. They can be built while Half 1's cards run, once this design is approved.
*   Phases 4 to 7 can be taken in any order. The order above puts G7 before G8 because a compiler that names the hero
    cannot compile the sample game at all.
*   If the kill point arrives after phase 3, 4 or 5, what is done can be merged as it stands.

### What I did not check

*   Whether `cast.json` holds each person's short name ("Pella"), which the script's speaker lines and the fit check use.
*   Whether every quest item the Prologue names is in `game-v2/data/items.json`.
*   Piece 4's merge rule and chapter condition in the engine.
*   `game-v2/core/textfit.js`, the mechanics list, `story/CHAPTERS.md` beyond its title.
*   Whether anything in `sprints/` or `tests/` still calls `--emit phaser`.

### Next step

The author answers Q1 to Q9. Then the skill's review pass (six reviewers) can run on this brief, or the brief goes straight
to `/egm-draft`.
