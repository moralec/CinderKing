---
design: systems-before-ch1
status: approved
review: docs/designs/systems-before-ch1/consolidated_review_report.md
approved-by: operator
approved-on: 2026-11-29
approval-quote: approved
opened-on: 2026-11-28
needs-design-because: new modules (a play log and its server, new screen parts) and changed data shapes the compiler and the engine read (content formats, stable ids, chapter staging as data, save version 3)
---

# Systems before Chapter 1

The author, 28 Nov: the Prologue is nearly complete; before the next section, "make sure that everything is in a system format so the
focus for the next sections is only data", plus a play record so that after a test session Claude can say "you did not open this book
or have this conversation", to validate every interaction.

Settled in the brainstorm (docs/designs/systems-before-ch1/concepts_brief.md; the author: "Yes, write the design"):
- The author sets the vision and approves; Claude writes all data. Formats serve Claude and the compiler's checks; the author sees
  review pages and playthroughs.
- Testing: one device (a Mac mini with a controller), playing from the start.
- No ink, Yarn or articy: keep our compiler and its checks (quotes, speakers, box widths); borrow line ids and visit counts.
- Missing from the first plan and added: the chapter staging moves out of Python into data; an engine hand-over between chapter packs.
- Fixed ids written into the source come first; grow the existing parts.js into a screen kit instead of a screen interpreter; a first
  "not played" report from the save before the live log.

The full design: docs/designs/systems-before-ch1/design.md (revised 29 Nov after the five-stage review). Author 29 Nov on the review: "Yes, apply all" (D1 narrowed, D3 reversed, design cut to seven pieces).

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| C1 | Quests, people, items and covers come from the old build outside the repo | fixed | piece 3 moves them into sheet 3 |
| C2 | "Seen" undefined, contradictory, mostly unrecorded; the line counter is not a record | fixed | D1 narrowed: separate seen.ids read by no condition; seen.lines stays |
| C3 | Piece 2 too large; minting writes into approved drafts; keepsake ids are map spots | fixed | today's ids written as they are; check-only build; `ids.py mint` on purpose; save v3 deferred |
| C4 | Draft, setup and manifest formats never written down; setup file duplicates sheet 3 | fixed | appendix; the setup is sheet 3 |
| C5 | Chapter merge undefined; no current chapter; Crypt move breaks the Prologue | fixed | one merged content.pack, chapter conditions, current chapter, Crypt stays |
| C6 | No Risks section | fixed | risks table added |
| C7 | Piece 1 breaks unlisted tests, forgets Book 3; books.json costs a card | fixed | books 3-8 drafts; books.json deleted (D3 reversed) |
| J1 | Piece 6 (report) bundled six jobs and could not report books | fixed | split 5a/5b/5c; book: and fight: records |
| J2 | Screen parts mostly exist; item text and art are out of scope | fixed | two new parts; item card, chest, art on a side track |
| J3 | Four outcomes are the deferred path analysis; hook missed talks and books | fixed | live log conditional, seen/never seen only, own design |
| J4 | Pieces 3 and 4 ported each kind twice; re-filing approved drafts | fixed | merged into one piece; re-filing only on request |
| J5 | Hard-coded sounds/overlays/commands; no gate for the goal | fixed | vocab.json; final Chapter 1 gate |
| J6 | One source per text not reached (sheet, script) | fixed | goal reworded to drafts, sheet or script |
| J7 | Six kinds did not cover everything | fixed | full kind table |
| J8 | Terms unexplained; brief unlinked; machines unclear | fixed | "Words used here"; links |
| J9 | Text out of step with decisions | fixed | rewritten |
| J10 | Cards too big for the local model | fixed | each card one or two files |
| N1-N8 | Flag count, repeats, file names, conds.py, mockup path, old card tests, v2play step, wording | fixed | in the rewrite (flag counts no longer used) |
| S1-S4, S6, S7, S9-S14 | Stage 8 zoom-out | fixed | see consolidated_review_report.md, Stage 8 |
| S5 | Defer the whole format merge | rejected | each kind moves to the shared reader as its setup moves, because that removes the text matching; only re-filing is deferred |
| S8 | No manifest in the first report | rejected | the manifest is also the build's id record, so it costs nothing extra |
