# Systems before Chapter 1: consolidated review

*   **Target:** `docs/designs/systems-before-ch1/design.md` (444 lines)
*   **Date:** 2026-11-29
*   **Stage reports:** `zoom_out_report.md` (1 Blocker, 11 Major, 5 Nit), `comprehension_report.md` (5, 13, 10), `critic_report.md`
    (2, 17, 18), `implementation_readiness_report.md` (9, 17, 14). The second zoom-out pass (`intermediate_zoom_out_report.md`, 2, 8, 4)
    landed after the author's decision; its findings are in the last section.
*   **Totals:** 17 Blockers, 58 Majors and 47 Nits across the four reports. They come down to **7 Blockers, 10 Majors and 8 Nits** once
    duplicates are merged (the matrix at the end maps each raw finding to one of these).

## The verdict in plain words

The reviewers agree with the goal and with most of the pieces. Three things are wrong:

1.  **The design is bigger than it needs to be.** Most ids are already written by hand, the setup file it invents was already planned
    as the "sheet 3", the screen parts mostly exist, and the play report's "four outcomes" are the full path analysis the design itself
    puts off. Cut down, it is about half the work and half the engine cards.
2.  **It misses one real obstacle.** The Prologue's quests (their names, steps, who gives them, rewards) are still read from an old
    game build that lives outside the repository. Chapter 1 has no such build, so "Chapter 1 is data only" fails until the quests move
    into the chapter's data.
3.  **It leaves the shapes for the builder to invent.** The draft format, the setup file, the manifest, the save and the way chapters
    merge are named but never written down. The local model would have to guess them, and two builds would come out different.

Two of your decisions (D1 and D3) need a second look, because the reviews showed they cost more than the design said. They are at the
end with my recommendation.

---

## Blockers

### C1. The quests still come from the old game build
*   **From:** zoom-out 1 (checked against the code: `compile.py:706` defaults to the CK96A build; `emit_engine.py:422-445`).
*   **What:** the compiler reads each Prologue quest's name, step kinds, givers, rewards and quest items from a game-v1 build in
    `~/Work/localAI/...`. Chapter 1 has none.
*   **Proposed fix:** a step in piece 4 moves the quest definitions into the chapter's data, gated on byte-identical output. The old
    build stays only as a source the Prologue's text may quote. Name it in The Problem.
*   **Recommended outcome:** fix.

### C2. "Seen" is undefined, contradicts itself, and most of it is never recorded
*   **From:** zoom-out 2, 3; comprehension 1, 2; critic B1, M1; readiness 2, 3.
*   **What:**
    *   The "seen" table says it matches what the game does. Today the game records only things and triggers marked once, some replies
        and the chapter cover. Nothing records a plain line, a book page, a fight's end or an item card.
    *   D1 puts every "seen" into the save, which the Alternatives reject because of the save's size limit.
    *   The per-person line counter (`seen.lines`) is not a record of what was seen. It decides which line a person says next, so
        replacing it would change play.
    *   The engine already has a record by id: `used` (things, triggers), `asked` (replies), and a `used:` condition.
*   **Proposed fix:** D1 narrowed (see decisions). The save holds only what the story's conditions read, in the existing `used` and
    `asked` lists, plus two new uses of `used`: a book chapter finished (`book:<id>`) and a fight ended (`fight:<id>`). The line
    counter stays as it is. Everything else (every line, page, card opened) goes only into the live log (piece 8). Add a column to the
    "seen" table saying where each kind is recorded.
*   **Recommended outcome:** fix.

### C3. Piece 2 (ids) is far larger than the problem, and writes into approved drafts
*   **From:** zoom-out 4, 13; comprehension 3, 6, 7; critic M8, M9, M10; readiness 4, 5, 14, 15, 16, 17.
*   **What:**
    *   Only two kinds of id are made from words: follow-up replies (8 sections) and keepsakes (8 rows). Everything else already has a
        hand-written id.
    *   Writing ids into drafts "on first compile" means any build, including the unit tests, can change the author's approved files.
    *   Keepsake ids are also spot names on the hand-made maps, so renaming them breaks where keepsakes appear.
    *   The compiler's condition reader refuses ids with dots and has no `seen:` form.
    *   Three files would list the ids (`ids.lock.json`, `ids-was.json`, the manifest).
    *   A save upgrade with no way back, landed before any golden tests exist.
*   **Proposed fix:** a much smaller piece 2.
    1.  Write today's ids, exactly as they are, as `- id:` lines in FOLLOW-UPS.md and KEEPSAKES.md. Old saves stay valid with no
        upgrade, so **save version 3 is deferred** until an id actually has to change (and then keeps a backup copy of the old save).
    2.  The three text-matching patches (`mark`, `reword`, `thoughts`) become "attach to `<id>`".
    3.  A normal build only checks: no missing id, no repeated id, no id lost since the committed manifest unless a `- was:` line
        names it. Giving out new ids is a separate command whose result reaches the author as one diff.
    4.  Write the id rules down: lower-case letters, digits, `-` and `.`; pages are `<id>#p<n>`.
    5.  The manifest (committed) is the one record of the last build; no lock file.
*   **Recommended outcome:** fix.

### C4. The formats are never written down
*   **From:** comprehension 4, 5, 8; readiness 6, 7, 22; zoom-out 6.
*   **What:** no grammar or example for the draft entries, no schema for the setup file, no fields for the manifest. The setup file is
    also a second home beside the "sheet 3" the engine design already chose, and it keeps links to scenes by position (`Ref(5,...)`).
*   **Proposed fix:** an appendix with:
    *   the draft grammar, one full example entry per kind, and a table of every existing draft section → its new file and id;
    *   the setup data as the sheet's third part ("sheet 3", as `docs/designs/engine-v2/DESIGN.md` planned), with a JSON form for every
        `STAGING` key (including `Ref`, `QuestOn`, `ASSUMED`, `not_data`), scenes linked by id; the two player lines hiding in it
        ("Nobody home.", the thoughts) move into a draft;
    *   the manifest's fields (id, kind, label, file, section, status, condition in words, chapter).
*   **Recommended outcome:** fix.

### C5. Merging the chapters is undefined
*   **From:** zoom-out 7; critic M5; comprehension 14; readiness 8, 9.
*   **What:**
    *   About 20 places read `content.pack` as one object.
    *   No rule says what happens when Orwyn has talks in two chapters: "first talk whose condition holds" means pack order decides.
    *   There is no "current chapter", so Chapter 1's triggers would be live during the Prologue.
    *   Moving The Restless Crypt to Chapter 1 breaks the Prologue's own references to it and two compiler checks.
    *   Piece 5 cannot compile a Chapter 1 stub before piece 4.
*   **Proposed fix:** one `content.js` card merges every pack into the one `content.pack` (lists joined, maps by id). Every entry the
    compiler emits carries its chapter's condition, so a chapter's content is live only in that chapter. The current chapter is a
    state value set by the chapter cover. The Crypt stays in the Prologue's pack. Piece 5 follows piece 4 (or uses a hand-written stub
    until then). A test: no Chapter 1 trigger or talk fires during the Prologue.
*   **Recommended outcome:** fix.

### C6. No Risks section
*   **From:** critic B2.
*   **What:** the risks are never named with a way to handle them: who may send to the new server; ids written into approved text; a
    save upgrade with no way back; load size as chapters grow; all chapters live at once; cards too big for the local model; files
    outside the repository; a report that goes stale because the copy is sent only on Save.
*   **Proposed fix:** a "Risks and mitigations" table (risk, where, how handled, which gate catches it). The server listens only on the
    private network address the game is served on, and refuses large bodies.
*   **Recommended outcome:** fix.

### C7. Piece 1 breaks tests it does not list, and forgets Book 3
*   **From:** readiness 1, 10, 11, 12, 13; zoom-out 8, 9; critic M3, M4.
*   **What:**
    *   Removing books from the pack breaks about 12 tests and two compiler functions that read them there.
    *   Book 3 (The Hearth Book) has no draft, so its text would stay only in BOOKS.md.
    *   The drafts carry notes and approval stamps that must not reach the game.
    *   Once every pack loads (D2), keeping `books.json` saves nothing and costs an engine card.
*   **Proposed fix:** books 3 to 8 each get a draft, with a written book grammar (chapter headings, paragraphs, pictures; notes and the
    header are never game text). Books stay in the pack's `texts` and `books.json` is deleted (D3 revisited), so piece 1 needs no
    engine card and the reading tests stay valid. Each draft's header carries its approval; an unapproved book does not build.
*   **Recommended outcome:** fix.

---

## Major

| # | Finding (merged) | From | Proposed fix | Outcome |
|---|---|---|---|---|
| J1 | Piece 6 bundles six jobs, depends on piece 4, and cannot say "you did not open Book 6" | ZO 10; critic M6; comp 10, 11; IR 21, 23 | Split: **6a** the manifest and the report from a save (tools only); **6b** the small server and "Save also sends a copy" (one card). C2's `book:`/`fight:` records give book coverage. Place comes from the map spot, status from the draft header, until piece 4 refines them. | fix |
| J2 | Piece 7 builds parts that already exist; item texts and painted icons are content and art | ZO 11; IR 24; comp 15 | Reuse `panel` styles, `icon`/`sprite` and `list`. New: one text-block part and open/close helpers (from `openPage`). Item card v3, the chest screen, item stories and icons become their own track, beside this design. About 4 cards, not 7. | fix |
| J3 | Piece 8's four outcomes are the path analysis the Non-Goals put off; its hook misses talks and books | ZO 12; critic M11, M13; comp 12, 13; IR 25 | Piece 8 = the live log only, recorded where it happens (talk line, reply chosen, page turned, fight end); report "seen / never seen, with conditions in words". The four outcomes become a later design. Write the log and server contracts (fields, limits, replies). | fix |
| J4 | Pieces 3 and 4 port each draft kind twice and re-file approved Prologue drafts | ZO 5; IR 20 | Golden tests first; then one kind at a time: its setup part and its reader move together onto the shared reader, byte-identical each time. Re-filing the Prologue drafts by place and person is optional, only if you ask for it. | fix |
| J5 | Chapter 1 would still need compiler changes (sounds, overlays, commands are hard-coded), and no gate tests the goal | critic M7 | Piece 4 reads these lists from `game-v2/data`. A final gate: a throwaway Chapter 1 scene with a new spot, talk, trigger and sound compiles and plays with no code change. | fix |
| J6 | "One source per text" is not reached: the sheet and script hold text too | critic M2; ZO 6 | Say which files a chapter has after piece 4 (drafts, sheet, script) and which text lives where; reword the goal to cover sheet and script text. | fix |
| J7 | The six kinds do not cover everything the document names (quests, talks, places, fights, journal) | critic M12 | List the full set of kinds in the record model, with the engine key each becomes. | fix |
| J8 | Terms never explained (runner, pack, card, golden test, spot…); the brief cited without links; "Mac mini" vs "serving machine" | comp 16, 17; critic M16, M17; IR 26 | A short glossary; link the brief; say the game is served from this machine and played on the Mac mini. | fix |
| J9 | Text no longer matches the decisions: Open Questions settled, Overview promises the conditional log, a Non-Goal contradicts piece 8, plan written twice | critic M14, M15; comp 18, 19; ZO 14 | Rewrite after the decisions; the Technical Plan stays the short summary and points to the Detailed Implementation for files. | fix |
| J10 | Cards touch too many files for the local model | critic B2 (part); IR 8 | Every card names one or two files and a step test; split any that do not. | fix |

## Nits

| # | Finding | Proposed fix | Outcome |
|---|---|---|---|
| N1 | Flag count: the design says 48; `flags.json` has 43 matching (35 without tips) | Correct the number | fix |
| N2 | A repeated sentence in piece 8; line numbers that will go stale | Remove; cite by function name | fix |
| N3 | Book draft file names cut short | Full names | fix |
| N4 | `conds.py` reads as a new file; it exists | Mark as Modify | fix |
| N5 | Item card v3 points to the v2 mockup folder | Say the approved mockup is in `item-card-v2/` | fix |
| N6 | "No old card changes" is not true | List the old card tests each piece changes, each as its own reviewed diff | fix |
| N7 | The v2play.mjs clean-up rides inside piece 2 | Its own small step, when a shape changes | fix |
| N8 | Minor wording, uneven goal measures, figures without a source | Clean up in the rewrite | fix |

---

## The pieces after these fixes

| # | Piece | Engine cards | Was |
|---|---|---|---|
| 1 | Books 3 to 8 from their drafts; `books.json` deleted | 0 | 1 card |
| 2 | Today's ids written into FOLLOW-UPS and KEEPSAKES; text patches become "attach to"; the build checks ids against the committed manifest | 0 | 2 cards + save v3 |
| 3 | Golden tests; then each draft kind and its setup part move onto the shared reader, one at a time (into sheet 3); quests out of the old build; sounds and overlays from data | 0 | pieces 3 + 4 |
| 4 | Chapters merge: one `content.js` card, chapter conditions, current chapter | 1-2 | 2-3 cards |
| 5 | 6a the manifest report from a save; 6b the small server and Save sends a copy; `book:`/`fight:` records | 2 | 1 card |
| 6 | Screen parts: text block, open/close helpers | 2 | 7 cards |
| 7 | Live log (only if the first report leaves gaps you care about) | 2-3 | 2-3 cards |
| — | Final gate: a throwaway Chapter 1 scene plays with no code change | — | new |
| side track | Item card v3, chest loot, item stories and icons | ~4 | inside piece 7 |

Engine cards for the systems: about 7 to 9, down from about 14.

## Decisions to revisit

**D1 (again). Where "used / asked / seen" live.**
1.  **Narrow (recommended):** the save keeps only what story conditions read, in the existing `used` and `asked` lists, plus
    `book:<id>` and `fight:<id>`. No new record, no save version 3, small `state.js` change. Lines and pages go only to the live log.
2.  As decided before: one "seen" record by id for everything. Costs: the save grows with every line and page (the size limit the
    design rejects elsewhere), save version 3, the line counter must be rebuilt.

**D3 (again). `books.json`.**
1.  **Delete it (recommended):** with every chapter loaded (D2), a book in one pack's `texts` is readable in every chapter. No engine
    card; the reading tests stay valid.
2.  Keep it as the store of all books: one engine card, about 12 tests to change.

---

## Traceability

| Raw finding | → |
|---|---|
| zoom-out 1 | C1 |
| zoom-out 2, 3; comp 1, 2; critic B1, M1; IR 2, 3 | C2 |
| zoom-out 4, 13; comp 3, 6, 7, 25; critic M8, M9, M10; IR 4, 5, 14, 15, 16, 17, 18, 19 | C3 |
| zoom-out 6; comp 4, 5, 8, 9; IR 6, 7, 22 | C4 |
| zoom-out 7; comp 14; critic M5; IR 8, 9 | C5 |
| critic B2 | C6, J10 |
| zoom-out 8, 9; critic M3, M4; comp 19, 20; IR 1, 10, 11, 12, 13 | C7 |
| zoom-out 10; comp 10, 11; critic M6; IR 21, 23 | J1 |
| zoom-out 11; comp 15, 27; IR 24 | J2, N5 |
| zoom-out 12; comp 12, 13; critic M11, M13; IR 25 | J3 |
| zoom-out 5; IR 20 | J4 |
| critic M7 | J5 |
| critic M2 | J6 |
| critic M12 | J7 |
| comp 16, 17; critic M16, M17; IR 26 | J8 |
| zoom-out 14; comp 18, 24; critic M14, M15 | J9, N2 |
| zoom-out 15, 16, 17; comp 21, 22, 23, 26; critic nits; IR nits | N1-N8 |

---

## Stage 8: the second zoom-out pass (landed after the author's decision)

It read the design and all four reports, and asked for the smallest design that meets the two goals.

| # | Finding | How it was taken |
|---|---|---|
| S1 | The old build also supplies people, quest items and covers (`context_for`, `emit_engine.py:2122-2136`), not only quests | fixed: added to C1 and piece 3 (checked in the code) |
| S2 | No gate tests "Chapter 1 is data only"; sound, overlay and command lists are hard-coded | fixed: same as J5 (final gate, `vocab.json`) |
| S3 | D1: record what the report needs in a separate `seen.ids` list read by no condition, at the existing record sites | fixed: refines the author's narrowed D1; the book and fight records go in `seen.ids` instead of `used`, so every reply is also recorded and no story condition changes; `seen` is already a save key, so no save version 3 |
| S4 | Piece 2 only writes today's ids; the compiler never writes into drafts | fixed: same as C3 |
| S5 | Defer the format merge; today's readers can read Chapter 1 drafts once the setup is data | partly: re-filing by place and person is deferred; each kind still moves onto the shared reader as its setup moves (piece 3), because that is where the text matching is removed |
| S6 | Keep the setup in one place, preferably the sheet | fixed: sheet 3 |
| S7 | Piece 4 (merge) one card against a hand-written stub, in parallel; the Crypt stays | fixed: two small cards (merge; current chapter), stub, Crypt stays |
| S8 | Piece 6 (report) tools only at first, no manifest | rejected: the manifest is also the record of ids that the build checks (C3), so it costs nothing extra; the report reads it |
| S9 | Move screens and the live log out of this design | fixed: the item card and chest are a side track; the live log stays as a conditional piece with its own design |
| S10 | Piece 1 optional; delete `books.json` | fixed: D3 reversed; piece 1 kept because it removes a real double edit |
| S11 | About 25 fixes from the earlier reports would add complexity (full save v3 shape, occurrence ids, play-log protocol, glossary…) | taken: save v3, occurrence ids and the play-log protocol are out; the formats are given briefly in an appendix, because the cards need them |
| S12-S14 | Nits: wording, repeats, counts | fixed in the rewrite |
