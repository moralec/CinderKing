---
design: compiler-any-game
status: approved
review: docs/designs/compiler-any-game/review/consolidated_review_report.md
approved-by: operator
approved-on: 2026-12-01
approval-quote: "Yes"
opened-on: 2026-11-30
needs-design-because: 1. new modules (Sources, story/quests.json, schema.json, the chapter checks, card V2LP), 2. data shapes others read change (game.json packs and begins, a later pack's from, quest declarations), 3. crosses the engine/game boundary for every later game, 5. hard to undo (the compiler's inputs and the pack join order change for every game)
---

# The compiler for any game (the engine rework, Half 2)

Design: docs/designs/compiler-any-game/design.md, Draft 5 (written by Fable), brainstorm.md beside it, earlier drafts in
drafts/. North Star studies: docs/designs/engine-rework/north-star/ (solarus.md, tuxemon.md, revisit.md).

The author, 1 Dec 2026: "I don't like the idea that we are reinventing the wheel instead of copying a proven pattern";
"Solaris and Tuxemon should be our North Star"; "Can we do this in steps. We can make the smaller scope first - test and
then do another refactor"; "all rewrites go into a different branch". Approval of Draft 5: "Yes".

Approved scope: the smaller scope, 6.25 sessions plus a 0.5 stretch (page fit by the engine's fitter), inside the
7-session box (kill point end of session 10 of the rework): byte gate as a test; fixed ids with the lost-id check
against kept saves; no old build (Sources, story/quests.json); STAGING into the sheet and a stub Chapter 1; chapters by
one listed `begins` flag per pack, a later pack's `from` under its chapter id, and one engine card (V2LP, later packs
first, step 927); names out of the compiler; schema.json read by the compiler and the data checker; thing kinds and the
sample game compiled; handheld (RG40XXV) test and merge 2. Built on its own branch `compiler-any-game`. The second
refactor (engine reads schema, behaviours, sample second chapter, exit conditions, CinderKing's data folder) is a
separate later design.

Decisions by the author: 30 Nov Q1-Q9 (all recommended); 1 Dec revisit 1a-7a (all recommended: begins flag, later
chapter wins, schema file, box 7, engine fitter, no text-by-id now, data folder after merge 2); 1 Dec review RD1-RD7
(all recommended: smaller scope, plan to ~6 sessions with narrowed G6/G7/G10/G11/G12, no `- was:`, old fit warns and
phase 7 a stretch, begins flag kept with the departure from both studies recorded, one quests.json, interim blocking
thing for old exits); one branch per rewrite. Design's own decisions D21-D25 shown to the author before approval.

## Review findings

Full per-id tables with lines: design.md "Review findings" (consolidated review) and "Re-review findings".

| # | Finding | Outcome | Note |
|---|---|---|---|
| B1-B4, E1-E2 | Time box; stub Chapter 1 compile; suite ids unregistered; V2LF taken; full-scope blockers | fixed | smaller scope; stub path; v2-status.json ids; round V2LP |
| M1-M18 | Data shapes, contradictions, terms, Half 1 dependencies, card format | fixed | design.md "Review findings" |
| M19, S2, S3, S5, D5 | Engine half of schema check, general readers, emptied:/takes/free, schema entries part | deferred | the second refactor ("Where each cut item went") |
| S1, S4, S6 | Scope items kept | fixed | |
| N1-N13 | Nits | fixed | |
| N14, D3, D7 | --emit engine kept; no first-true schema attribute; key table not full setup schema | rejected | as the review concluded |
| D1, D2, D4, D6, D8 | Reviewer disagreements | fixed | resolved as the review suggested |
| R-X1 | Later pack's `from` collides in _mergePacks | fixed | D21, `from` under the chapter id; trial verified by the main session 1 Dec |
| C-M1-C-M10, R-M1-R-M13 | Re-review Majors (pack list order, branches, ids count, patterns honesty, wording, phase 7 loss, ...) | fixed | design.md "Re-review findings" with lines; spot-checked by the main session |
| C-N1-C-N27, R-N1-R-N21 | Re-review Nits | fixed | |
