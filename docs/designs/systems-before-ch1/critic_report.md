# Goldfish Review Report

**Target:** `docs/designs/systems-before-ch1/design.md` (lines 1-305: Overview through Alternatives Considered)
**Reviewers:** egm-design and egm-structural (against `feature-spec-standard.md`), egm-style
**Date:** 2026-11-28

**Verdict:** not ready to approve. The overall plan holds up. The alternatives section fully meets the standard: eight options, each
rejected for a stated reason. Two gaps block approval: what "seen" means is not settled, and there is no Risks section. Most of the
Majors are about dependency order between the pieces, or places where the text no longer matches decisions D1-D3.

Counts after merging duplicates: **2 Blockers, 17 Majors, 18 Nits.** Where more than one reviewer raised a point, all of them are
listed.

---

## Blockers

### B1. "Seen" has no agreed home, and the game does not record most of it today
*   **Reviewers:** design, style
*   **Where:** lines 134-136 (two meanings), 138-149 (the "seen" table), 213-218 (piece 6), 251-254 (D1), 283-284 and 301-302
    (two rejected alternatives)
*   **What is wrong:**
    *   Line 138 says the "seen" rules "match what the game already does". They do not. Today the game records only three things:
        *   things and triggers marked `once` (`game-v2/systems/walk.js` line 333, `triggers.js` line 20);
        *   replies that are `once` or have a `then` (`walk.js` line 269);
        *   the chapter cover (`pages/reader.js` line 438).
    *   Nothing records a plain line, a greeting, a book chapter or page, the end of a fight, or an item card being opened. Piece 2's
        cards touch only `store.js` and `state.js`. No card adds recording to talk, reader, battle, item card or triggers.
    *   So the piece 6 gate ("lists exactly the entries the fixture has not seen", line 218) cannot be met for most kinds in the
        table.
    *   The text also contradicts itself:
        *   Lines 134-136 keep "asked once" and "seen" as separate meanings. D1 (lines 251-254) merges them into one "seen by id".
        *   D1 puts "seen" in the save. Lines 283-284 and 301-302 reject putting every line, page and reply in the save, because
            of its size limit.
*   **Fix:**
    *   Add a column to the "seen" table saying where each kind is recorded:
        *   in the save, for story-relevant things only (things, once-replies, triggers, finished book chapters, fights);
        *   in the piece 8 play log only, for every line and page.
    *   Rewrite lines 134-136 to match D1: one "seen" record by story id. The occurrence id only tells the report which copy was seen.
    *   Add the recording cards (talk, reader, battle, item card) to piece 2 or piece 6.
    *   Narrow piece 6's gate to the kinds the save actually holds.

### B2. The design has no Risks and Mitigations section
*   **Reviewers:** structural, design
*   **Where:** the whole range. It belongs between Decisions for the author (line 247) and Alternatives Considered (line 271).
*   **What is wrong:** The standard requires the design to name its failure modes, security issues and limits, and how each is
    handled. Here they appear only in passing: D1's "Fails if", the size figure in D2, and the piece 4 fallback hidden in an
    alternative (lines 293-296). These risks are never named with a way to handle them:
    *   **Security:** the server added in piece 6 and piece 8 accepts data sent over the network. Nothing says who may send to it,
        or that it only listens on the private network. Line 74 states this as a non-goal, not as a safeguard.
    *   **Approved text:** the compiler writes ids back into drafts the author has already approved. See M10.
    *   **Lost progress:** a bad save upgrade could lose progress, and there is no way back. See M8.
    *   **Load size:** loading every pack grows with each chapter. Line 260 gives only the Prologue's size.
    *   **All chapters at once:** every chapter's content is live together. See M5.
    *   **Card size:** the local model has to write cards that touch many files (pieces 2, 5 and 7). Line 290 says cards of that size
        needed retries before.
    *   **Outside files:** the build depends on files outside the repository. See M2.
    *   **Stale report:** the report goes out of date, because the copy is sent only when the player chooses Save. `menu.js` is the
        only caller of `writeSave`.
*   **Fix:** Add a "Risks and mitigations" table with four columns: Risk, Where, How it is handled, Which gate catches it. Point to
    the safeguards that already exist: the `was:` rule, the size limit on what the server accepts, the fixture-save gate, the
    byte-identical gates and the D2 size figure.

---

## Majors

### M1. Plain lines would lose their place in the rotation
*   **Reviewer:** design
*   **Where:** line 171 (piece 2), lines 251-254 (D1)
*   **What is wrong:** `seen.lines` is not a list of what was seen. It points to each person's next plain line: `turn` and `setTurn`
    in `core/state.js` (lines 128-136), and `lineFor` in `core/story.js`, which steps through the lines in turn. It is kept per
    person, not per talk. It cannot be turned into "seen" ids reliably, and removing it breaks or resets the rotation of lines.
*   **Fix:** Keep the per-person pointer beside the "seen" record and say so in D1. Make the upgrade carry the pointer across
    unchanged. Add "the next plain line is the same before and after" to the piece 2 gate (line 172).

### M2. The plan does not reach "one source per text"
*   **Reviewer:** design
*   **Where:** lines 52-54 (the goal), pieces 1 and 4
*   **What is wrong:** Text is still copied in several places after the plan:
    *   `story/sheets/P.json` holds copies of the scene and talk lines quoted from `story/PROLOGUE-SCRIPT.md`.
    *   Lines marked `"kept": true` come from an old build outside the repository. The sheet's `quotable` list points at
        `~/Work/localAI/bench/.../world.json` and `journal.json`.
    *   `TALES.md` and `PLAYTHROUGH-FIXES.md` are further sources.
    
    The plan removes only the books' copy (piece 1) and the `STAGING` block (piece 4).
*   **Fix:** Either add a piece that does both of these:
    *   moves the scene and talk lines into the drafts (or makes the script the one source);
    *   brings the "kept" text into the repository.
    
    Or narrow the goal to books and the draft-fed kinds, and list the script and sheet as a known exception.

### M3. Piece 1 removes the approval step for books, and Book 3 has no draft
*   **Reviewer:** design
*   **Where:** lines 157-162
*   **What is wrong:**
    *   Today the sheet's `books.list` is the step that picks which approved text goes into the game.
    *   The drafts carry more than book text. `BOOK-1` still says "DRAFT ... Not in game-v2/data". Each chapter has a note about where
        its lore comes from. There is a "New details for your approval" section. Books 4-8 are marked "to review".
    *   If the compiler reads the drafts directly, nothing stops unapproved text or notes from reaching the game. Per-entry `status:`
        only arrives in piece 4.
    *   Book 3 (The Hearth Book) exists only in `BOOKS.md`. Piece 1 moves only books 4-8.
    *   The design does not say where the shelf blurb (the sheet's `note`) goes.
*   **Fix:**
    *   Give Book 3 its own draft.
    *   Bring two things into piece 1: a minimal approval marker, and a rule for which parts of a book draft are game text and which
        are notes.
    *   Have the compiler refuse or mark unapproved chapters.
    *   Say where the blurb goes.

### M4. Piece 1's Cards line was written before D3 was decided
*   **Reviewers:** structural, style
*   **Where:** line 163, and line 160
*   **What is wrong:** Line 163 says "one small engine card if the reader moves to `books.json`; otherwise compiler only". D3 is
    already decided: keep `books.json`. Line 160 says "the reader loads it" in the present tense, but line 40 says it is never
    read today.
*   **Fix:** Change line 163 to "Cards: one small engine card (the reader loads `books.json`, decision D3)". In line 160, write
    "the reader will load it".

### M5. Piece 5 depends on piece 4, and loading every chapter together is not designed
*   **Reviewers:** design, structural, style (dependency); design (the rest)
*   **Where:** lines 199-208, 258-262 (D2)
*   **What is wrong:**
    *   **The dependency is wrong.** Line 201 says piece 5 "can run beside pieces 3 and 4". It needs a compiled Chapter 1 stub, but
        `emit_engine.py` refuses any chapter but P ("no staging for chapter"). Only piece 4 makes the compiler accept any chapter
        (line 194).
    *   **All chapters run at once.**
        *   About 15 places read the one loaded pack (`content.pack.*` in effects, store, menu, reader, hint, triggers and walk).
        *   With every pack loaded, every chapter's triggers, places and talks are live at the same time.
        *   `talkFor` takes a person's first talk whose condition is true, so the order of packs decides what Orwyn says.
        *   The `chapter-N` condition (`core/cond.js` lines 100-107) is a number and cannot name the Prologue (`P`).
        *   The design never defines "the current chapter".
    *   **Line 202 is inaccurate.** Items are not in packs; they come from `items.json` and the D&D data. Flags are not checked when a
        save loads (`store.js` lines 108-151).
*   **Fix:**
    *   Make piece 5 depend on piece 4, or say the stub is written by hand until piece 4 lands.
    *   Say that `content.js` keeps `content.pack` as one merged view.
    *   Define the current chapter.
    *   Give every entry a chapter condition, taken from its pack.
    *   Add a test that no Chapter 1 trigger or talk fires during the Prologue.
    *   Correct line 202.

### M6. Piece 6 also depends on piece 4
*   **Reviewers:** structural, design
*   **Where:** line 212, against lines 151-153 and 191-193
*   **What is wrong:** The report groups by place and person, and shows each entry's status. Both the per-entry `status:` and the
    spot written in each entry arrive in piece 4. Piece 6 lists only piece 2.
*   **Fix:** Add piece 4 as a dependency, or say how piece 6 works without it: place from the pack's `at`, status from each draft's
    header. Piece 4 can refine both later.

### M7. Chapter 1 would still need compiler changes, and no gate proves it would not
*   **Reviewer:** design
*   **Where:** lines 51-52 (the goal and its measure)
*   **What is wrong:** `emit_engine.py` hard-codes three lists: `AUDIO` (thunder, bell, door, rain, birdsong) and `OVERLAYS` (lines
    46-47), and a default list of commands and conditions (lines 36-43). A new sound or overlay in Chapter 1 means editing the
    compiler. No piece's gate tests the goal's measure, and Chapter 1 content is a non-goal (line 75).
*   **Fix:** In piece 4, read these lists from files in `game-v2/data`. Add a final gate: a throwaway Chapter 1 scene compiles and
    plays with no code change. It should contain a new spot, a talk, a trigger and a new sound.

### M8. The save upgrade has no way back, and piece 2 runs before the tests that would catch its mistakes
*   **Reviewer:** design
*   **Where:** lines 166-185, line 57
*   **What is wrong:**
    *   Once a v3 build has saved, an older build sees a version newer than its own. `store.js` `parse` returns nothing, and Continue
        disappears. Undoing a bad piece 2 card would lose progress.
    *   Piece 2 rewrites the compiler's ids in many places in `emit_engine.py`: replies at line 805, `ks-` at 1251, `asked-` at 921
        and 975. The golden tests that pin the compiler's output only arrive in piece 3.
*   **Fix:** On the first upgrade, keep a copy of the v2 save in a second browser slot (for example `cinderking.save.v2`). Move
    piece 3's golden tests ahead of piece 2.

### M9. Keepsake ids are also spot names on the hand-made maps
*   **Reviewer:** design
*   **Where:** line 170 (piece 2)
*   **What is wrong:** A keepsake's id is also the name of its spot on the map: `tid = spot = "ks-" + slug` (`emit_engine.py` line
    1251). The `.tmj` maps use those names, and conditions use `not:used:ks-<slug>`. Replacing `ks-` ids in piece 2 means editing
    the maps or breaking where keepsakes appear. Spots are only separated from ids in piece 4.
*   **Fix:** In piece 2, keep the spot names as they are and add a table from id to spot (or move "spot in the entry" forward). Say
    whether the maps change.

### M10. The compiler writes ids into approved drafts on every build
*   **Reviewers:** design, structural
*   **Where:** lines 125-127, 169
*   **What is wrong:** Writing ids "the first time it compiles" means any build can change the author's approved files. That
    includes the unit tests, which run the compiler many times. An `- id:` line could also be mistaken for game text by the quote
    and fit checks.
*   **Fix:** Make giving out ids a separate, explicit command whose result reaches the author as one diff. A normal build only checks
    the ids and refuses any that are missing. State that `- id:` and `- was:` lines are never shown to the player.

### M11. Piece 8's recording hook would miss talks and books
*   **Reviewer:** design
*   **Where:** lines 238-245
*   **What is wrong:**
    *   `walk.js` calls `engine.talk.say` and `engine.talk.choose` directly for greetings, replies and pages (lines 239-297). Only some
        paths go through the runner.
    *   Book page turns happen inside `reader.js`.
    *   While the game runs, lines are plain text with no id.
*   **Fix:** Record in three places: when a talk line is said or a reply chosen, when a book page is turned, and when a fight ends.
    Carry the ids into the pack so they exist while the game runs. Raise the card estimate to match.

### M12. The six kinds do not cover everything the rest of the document names
*   **Reviewers:** structural, style
*   **Where:** lines 110-121, 55, 138-149, 29
*   **What is wrong:**
    *   The goals (line 55) and the "seen" table give ids to a fight and a talk. Neither is one of the six kinds. Fights live in
        `game-v2/data/battle.json`, and no draft owns them.
    *   "Rowan's voice" (line 29) is not mapped to any kind.
    *   "A seventh thing is not a kind" (line 121) is confusing, because "thing" is also the name of a kind.
*   **Fix:**
    *   Add "fight" as a kind, or say where a fight's id is written.
    *   Say that talks, lines, greetings and replies are parts of a person.
    *   Add "Rowan's voice (as attach to)" to the table.
    *   Change line 121 to "One more element is not a kind but a link".

### M13. A Non-Goal contradicts piece 8
*   **Reviewer:** style
*   **Where:** lines 72-73, against lines 241-242
*   **What is wrong:** The Non-Goals leave the "can this still be reached" analysis for later. Piece 8 promises four outcomes, the last
    being "unreachable on any path", which is that same analysis.
*   **Fix:** Say in the Non-Goals that this analysis comes only with piece 8, which is conditional. Or remove the four outcomes from
    piece 8.

### M14. The Overview and the diagram promise the live play log, which is conditional
*   **Reviewer:** style
*   **Where:** lines 15-16, 63-64, 98-105
*   **What is wrong:** The Overview says the game "writes down everything the player sees and does", and that Claude can say
    "exactly" what was not played. The diagram shows a live play log. That log is piece 8, which is only built if the author asks
    for it (line 235). The first report works from the save.
*   **Fix:** In the Overview, say the first report is built from the save, and a full play log follows only if the author wants it.
    Mark the play-log path in the diagram "(piece 8, only if needed)". Drop "exactly".

### M15. The "Open Questions" are all settled, and they point to the wrong places
*   **Reviewers:** structural, style, design
*   **Where:** lines 79-83
*   **What is wrong:** Both questions are marked settled. The first is settled by D1, not by "the Record model section". The second is
    settled by D3, not by piece 1. Meanwhile, questions that really are open are not listed, such as what "the current chapter" is
    (M5).
*   **Fix:** Rename the section "Questions settled", pointing to D1 and D3, and list the questions still open in a section of their own.

### M16. Terms the author has to understand are never explained
*   **Reviewer:** style
*   **Where:** throughout. Examples: "runner" (69, 102, 238, 276), "pack" (32, 101, 202), "the sheet" (159, 170), "card" and "local
    model" (from 163; only defined at line 308), "fixture save" (172), "golden tests" (182), "byte-identical" (183), "occurrence id"
    (136)
*   **What is wrong:** The author approves in plain English, and these words are not defined in the part he is asked to approve.
*   **Fix:** Add a short "Words used here" list after the Overview, one plain line per term. For example, "golden test: a saved
    example draft and the exact output it must give".

### M17. "The Mac mini" and "the serving machine" are not clearly the same or different
*   **Reviewer:** style
*   **Where:** line 216
*   **What is wrong:** This is the only place the Mac mini is named. Elsewhere the document says "the serving machine". A reader
    cannot tell whether these are one computer or two.
*   **Fix:** Name each machine once ("the Mac mini, where the game is played"; "the serving machine, where it is served") and use
    those names throughout.

---

## Nits

1.  **The flag count is wrong (lines 253, 256).** `game-v2/data/story/P.json` (lines 15-49) and `story/flags.json` hold 35 flags
    starting `looked-`, `got-` or `asked-`. Counting the 8 `tip-*` flags makes 43. Line 253 says "most" go; line 347 says all.
    *Fix:* correct the number, say what it includes and whether the `tip-*` flags go too, and pick "all" or "most". (structural,
    style, design)
2.  **Four goals have no measure (lines 58-64).** "No lost progress", "Chapters hand over", "New screens from parts" and "A play
    report" lack the "Measure:" the first three goals have. *Fix:* point each to its piece's gate. (structural, style)
3.  **Piece 8 repeats itself and has over-long lines (lines 240-241, also 260).** It says twice that the server arrives in piece 6.
    *Fix:* drop the second mention and rewrap. (structural, style)
4.  **The number of book copies is wrong (lines 40-41).** "Five copies" names only one, and `game-v2/dev/book-mock.js` makes at least
    six. "Today" will date badly. *Fix:* list the copies, say whether the mock is allowed to drift, and write "On 28 Nov".
    (style, design)
5.  **The occurrence id is not defined (lines 134-136).** The text does not say how it is made. If it comes from a reply's position,
    reordering talks changes it. *Fix:* say it is the story id plus the talk's written id. (design, style)
6.  **The record of the last build is not named (lines 130-132).** "Compares each build with the last one" does not say where the
    last build's ids are kept. *Fix:* name `story/ids.lock.json` here. (design)
7.  **The decisions might be read as approving the pieces (line 249 against "Approval: pending").** *Fix:* add one line saying D1-D3
    do not approve any piece. (structural)
8.  **Numbered lists are spaced two ways (lines 25-42 against 252-267).** *Fix:* use one style. (structural)
9.  **The diagram's code block has no label (lines 91-106).** *Fix:* mark it as `text`. (structural)
10. **Judgements instead of facts (lines 22, 68, 70, 260, 273, 275, 280).** Examples: "in good shape", "a runner that works", "too
    big and too risky", "Simple", "mature", "fights the rules". *Fix:* give the fact instead, for instance reuse "passes 55 game
    tests" from line 276. (style)
11. **Vague words (lines 11, 13).** "Nearly finished", "genuinely". *Fix:* say what is left in the Prologue, and delete
    "genuinely". (style)
12. **Line 31 is unclear.** "Hand-made readers" and "Rowan's face drops off a line" are hard to follow. *Fix:* "seven separate
    pieces of compiler code, one per draft format (for example, a line lost Rowan's portrait after an unrelated line was reworded)".
    (style)
13. **"Only those may shift" (line 127) is unclear.** *Fix:* "Page numbers may change when an entry is re-paged; the entry's id never
    does." (style)
14. **Awkward wording.** "Its card opened is recorded too" (line 149): use "opening its card is also recorded". "(the author, 28
    Nov)" (lines 235-236): use "the author decided this on 28 Nov". "Therefore arrives here, not in piece 8" (line 217): use "the
    small server is added in this piece". (style)
15. **The decisions are cited before they are defined (lines 160, 204).** "D3" and "(D2)" appear before line 247. *Fix:* on first
    use, write "(decision D3, below)". (style)
16. **The mockup for item card v3 sits in a v2 folder (line 227).** It is in `board/designs/item-card-v2/`. *Fix:* name the folder at
    line 227 and say why. (style)
17. **"Every carried item" (line 262).** Here it means anything carried over, not the item kind. *Fix:* "every carried quest and
    flag". (style)
18. **Figures with no source.** "About 14 times" (227), "105 KB / 40 KB" (260), "55 game tests" (276), "thousands of entries" (283),
    "several retries" (290), "about 5 MB, a failed save is silent" (301). *Fix:* say where each figure comes from, or call it an
    estimate. (style)

---

## Checked and correct

*   `game-v2/core/store.js` has `SAVE_VERSION = 2`, so "goes to version 3" (line 171) is right.
*   The headings are in order and never skip a level. The tables are well formed. There are no links in the range.
*   Alternatives Considered meets the standard's Alternatives Rule.
