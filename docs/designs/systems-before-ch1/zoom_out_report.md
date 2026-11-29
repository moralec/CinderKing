# Zoom-Out Review Report

**Target:** `docs/designs/systems-before-ch1/design.md` (full file, lines 1-445)
**Lens:** zoom-out (scope, simplicity, solving the right problem, reuse). Standard: `zoom-out-standard.md`.
**Reviewers:** two independent zoom-out passes (A and B). Both opened the engine, compiler, data and draft files named here. Their findings are merged below. Where both raised the same point, it says so.

**Tally:** 1 Blocker, 11 Major, 5 Nit.

**Verdict in one paragraph.** The goal is right, and so are several choices: ids are written in the drafts and never made from words, every refactor is gated on byte-identical output, there is no ink, Yarn or screen interpreter, the play log is kept out of the save, and piece 8 is built only if the author asks for it. But the plan misses one thing that stops Chapter 1 being data only. It is also much bigger than the problem in several places, because the code already does a lot of what the design proposes to build. Most content already has hand-written ids. The save already records "used" and "asked" by id. The drawing parts already include a styled panel, an image and a list. Cutting these back would make pieces 1, 2, 5 and 7 roughly half their size.

---

## Blocker

### 1. The quests still come from the old game build, so Chapter 1 cannot be data only
*   **Raised by:** B. I checked it against the code.
*   **Where:** Goals, "Chapter 1 is data only" (lines 51-52); Problem item 1 (lines 25-28); Non-Goals, "The old game (game-v1)" (line 77); Piece 4 (lines 187-197).
*   **What is wrong.** For each Prologue quest, the compiler reads these from a game-v1 build folder outside the repo: the quest's name, each step's kind (talk, fetch or defeat), who you talk to at each step, the rewards and the quest items.
    *   `tools/story/emit_engine.py:422, 430, 445` call `b.quest_lengths()` and `b.quest(qid)`.
    *   `tools/story/emit_phaser.py:74-82` reads them from that build's `data/world.json`.
    *   `tools/story/compile.py:706, 726` points to the folder `~/Work/localAI/bench/coding-semi/runs/CK96A/...` whenever no `--build` is given. The note at `compile.py:15` says so too: "quest names and step kinds".

    Chapter 1 has no old build to read from. Even after piece 4 moves the setup into data, Chapter 1 could not declare a quest without new code or tooling. The design never mentions this, and its Non-Goal "the old game" hides it.
*   **Proposed fix.** Add a step, in piece 4 or as a piece of its own, that moves quest definitions (name, steps, who gives each step, rewards, quest items) into the chapter's data file. Gate it on byte-identical output for the Prologue. After that, use the old build only as a source the Prologue's text can be quoted from. Name the dependency in the Problem section.

---

## Major

### 2. The per-person line counter decides which line comes next; it is not a record of what was seen
*   **Raised by:** A and B.
*   **Where:** Piece 2 (line 171, "replaces the per-person line counters with 'seen' by id"); Detailed Implementation for piece 2 (line 346).
*   **What is wrong.** `seen.lines[who]` holds the position of the next plain line in a rotation. `lineFor` returns `greet[n % greet.length]` and moves on to `(n + 1) % greet.length` (`game-v2/core/story.js:26-33`), through `turn` and `setTurn` (`core/state.js:127-136`, `systems/walk.js:239-240`). Replacing it with "seen by id" would change which line a person says next. The save upgrade would then fail its own gate ("hides the same things as before").
*   **Proposed fix.** Leave `seen.lines` as it is, and take it out of the save-upgrade card. If the play record needs plain lines, log them in piece 8.

### 3. D1 ("one record by id") either bloats the save or does not cover what the design says it does, and the save already has a record by id
*   **Raised by:** A and B.
*   **Where:** Record model, "What 'seen' means" (lines 138-149); D1 (lines 251-256); Piece 2 (lines 347-350); Alternatives, "Track seen with flags only" and "Keep the play log inside the save" (lines 283-284, 301-302).
*   **What is wrong.**
    *   The "seen" table lists every line, greeting, thought, book page and item card opened. If all of that goes into the save's one record (D1), the save gets the "thousands of entries" that the Alternatives section rejects.
    *   If it does not all go in, the save-based report in piece 6 cannot cover lines or pages, and its gate ("lists exactly the entries the fixture has not seen", line 218) is unclear.
    *   The engine already keeps a record by id. `state.used` holds thing and trigger ids (`walk.js:334`, `triggers.js:21`, `markUsed` at `state.js:91`), `state.asked` holds reply ids, and `used:<id>` is already a condition (`core/cond.js:40-41, 122-123`). A new `seen:<id>` form and a new list would duplicate them.
    *   The generated `looked-*` flags exist only because things that can be looked at again are not marked used (for example `looked-apples`, `story/flags.json:28-33`).
*   **Proposed fix.** Show the author D1 again with a narrower option 1. The save holds only what the story's conditions read: things used, replies asked and triggers fired, kept in the existing `used` and `asked` lists and the existing `used:` condition. Everything else goes in the piece 8 log. If the author prefers, option 2 is also fine: keep today's records and report straight from them. Either way, `state.js` and `cond.js` need only a small change, and the save upgrade at most renames ids. Change piece 6's gate to "lists exactly the saved-state entries not yet seen".

### 4. Piece 2 is far larger than the save problem needs, because most ids are already written by hand
*   **Raised by:** B, with A on the order of the pieces.
*   **Where:** Problem item 4 (lines 38-39); Record model, "Fixed ids" (lines 125-128); Piece 2 (lines 166-175, 335-358).
*   **What is wrong.**
    *   Problem item 4 ("ids are made from words") is true for only two kinds of content. These ids are already written by hand:
        *   signs, scenery, looks and the library use `## <id>` headings (`emit_engine.py:1292`);
        *   TALKS replies are `## reply orwyn hills`, giving the id `pid.sec-id` (`:960`);
        *   TIPS become `tip-<heading>` (`:1205`);
        *   OBSERVATIONS use `## apples` and the like.
    *   These two are made from words:
        *   follow-up replies, `pid.slug(say).slug(cond)` (`:804-805`, 8 sections);
        *   keepsakes, `ks-<slug of name>` (`:1251`, 8 rows).
    *   Some patches find their target by matching text: TALKS `mark` (`:911`), voice `reword` (`:609-611`) and `thoughts`. These are links, not ids a save holds.
    *   On top of that, piece 2 teaches all seven old readers to read and write `- id:` lines, but piece 4 deletes those readers and moves every draft into new files. The id code is written twice, and the drafts are rewritten twice.
    *   A build step that writes into approved drafts also mixes generated text into the author's files, and running the build twice need not give the same result.
*   **Proposed fix.** Make piece 2 much smaller:
    1.  Write today's ids, exactly as they are now, as `- id:` lines in FOLLOW-UPS.md and KEEPSAKES.md. Saves stay valid with no upgrade, so SAVE_VERSION 3, `ids-was.json` and the upgrade card can wait until an id actually has to change.
    2.  Turn `mark`, `reword` and `thoughts` into `attach to <id>`.
    3.  Have the compiler check only for missing and repeated ids. If minting is still wanted, make it a separate one-off command (for example `ids.py --mint`), never part of the normal build.
    4.  Leave ids for every line, greeting and page, and the separate occurrence ids, until piece 8 is approved. Only the live log needs them.

### 5. Pieces 3 and 4 do the compiler work twice and re-file approved drafts for no Chapter 1 benefit
*   **Raised by:** B, with A.
*   **Where:** Piece 3 (lines 177-185, 360-369); Piece 4 (lines 187-197, 371-386).
*   **What is wrong.**
    *   Piece 3 builds a new reader for all drafts, six builders and a link step, while "the seven old readers stay until piece 4 replaces them" (line 367). It is not clear what the new reader reads while the old ones are still in use.
    *   Piece 4 then changes the draft format and ports each kind again. Each kind goes through two byte-identical migrations.
    *   Piece 4 also re-files every approved Prologue draft by place and person, with the approval notes moving along. Chapter 1 needs only the new format for its own files. Re-filing the Prologue gives the author a large diff to re-read and gains nothing.
*   **Proposed fix.** Write piece 3's golden tests first. Then, one kind at a time, move that kind's setup part out of the Python and onto the shared reader and builder in the same step, checking byte-identical output each time. Make re-filing the Prologue drafts by place and person a separate, optional step that the author asks for.

### 6. The new staging file is a second home for the chapter's setup, beside the sheet the engine design already chose
*   **Raised by:** A.
*   **Where:** Piece 4 (lines 187-197, 373-381); the diagram (lines 92-93); Goal "One source per text" (lines 53-54); Record model, kind "scene" (line 119).
*   **What is wrong.**
    *   The compiler's own note (`emit_engine.py:10-14`) and the approved engine design (`docs/designs/engine-v2/DESIGN.md:125, :527`, Appendix C2) already plan for "sheet 3" to take over what `STAGING` holds. This design adds a new file type, `story/staging/<chapter>.json`, and never says what happens to the sheet.
    *   After all eight pieces, a chapter would have four sources: the script, the sheet (which holds hand-edited greetings and replies, `story/sheets/P.json:46-72`), the staging file and the drafts.
    *   `STAGING` also points into the sheet by position: `Ref(5, "scene")`, `Ref(6, "night", lo=1, hi=4)` and `QuestOn(7)` (`emit_engine.py:50-63, 110-123`). Moved to JSON as they are, these links still go by scene number and range, which breaks the design's own "never by position" rule.
    *   Scene lines come from the sheet, not from a draft, so the goal "every line in exactly one approved draft" is not met as written.
*   **Proposed fix.** Say plainly that piece 4 is "sheet 3". Either fold the staging data into the sheet, or replace the sheet with the staging file plus the drafts. List the sources each chapter has after piece 4. Give scene lines fixed ids and link to them by id. Reword Goal 2 so it also covers sheet and script text.

### 7. Piece 5 can be one card: merge the packs inside content.js, write down the merge rule, and leave The Restless Crypt where it is
*   **Raised by:** A and B.
*   **Where:** Piece 5 (lines 199-208, 388-397); D2 (lines 258-262).
*   **What is wrong.**
    *   About 20 places across the engine read `engine.content.pack` as one object: `effects.js:33-47`, `walk.js`, `hint.js`, `triggers.js`, `menu.js`, `main.js` and `story.js`. If `content.js` merges every listed pack into that one object, the save checks in `store.js:128-143` and every other reader keep working unchanged, so the separate `store.js` card is not needed.
    *   The merge rule is missing, and "an id in two packs is an error" (line 391) does not work for people:
        *   Talks are keyed by person id, and talks and places use "the first entry whose condition holds" (`story.js:10-17, 110-133`). The rule would forbid Orwyn or Maren from having talks in both P and C1.
        *   Simply joining the lists would let P's entries that have no condition hide every C1 entry.
    *   `pack.start` runs once, from one pack (`main.js:286`).
    *   Moving The Restless Crypt to C1 is not needed once all packs load. The move would also break the compiler, which piece 5 does not mention:
        *   P's night scene turns the Crypt on, and P's lights test its stage (`emit_engine.py:119, 127-128`).
        *   `validate()` refuses a quest command whose quest is not in the same pack (`:1839-1843`).
*   **Proposed fix.** Make piece 5 one `content.js` card that merges the packs into `content.pack`, using a written rule for ids that appear in more than one pack. One option: a later chapter's talks and places come first. Another: each pack's entries with no condition are limited to that chapter. Name the "chapter change in the runner" card exactly, or drop it. Keep the Crypt in P. If it must move, list the compiler change that checks quests across all packs.

### 8. Once D2 is decided, D3's reason for keeping books.json no longer holds, so piece 1 can be compiler-only
*   **Raised by:** B (Major), A (Nit). Ranked Major here because it removes an engine card and an old-test change.
*   **Where:** D3 (lines 264-267); Piece 1 (lines 160-163, 326-330).
*   **What is wrong.**
    *   D3 keeps `books.json` so that a book shelved in two chapters is not copied into both. Under D2 option 1 every pack is loaded and merged, so a book stored in one pack's `texts` can already be read in every chapter.
    *   `books.json` is not in `game-v2/data/game.json`'s `files` list (`:24-42`), so the reader does not load it today.
    *   Keeping it costs a card for `content.js` and `reader.js`.
    *   It also breaks an old card's test that piece 1 does not list: `sprints/cards/v2-book-reader/tests/step-790.mjs:48, 64` asserts that the pack's `texts` match `books.json`.
*   **Proposed fix.** Show the author D3 again, recommending option 2: delete `books.json` and keep each book in one pack's `texts`, merged across packs. Piece 1 then needs no engine card. Whichever way D3 goes, add step-790 to piece 1's file list.

### 9. Piece 1 leaves Book 3 behind
*   **Raised by:** B. I checked it against the files.
*   **Where:** Piece 1 (lines 158-159, 319-320).
*   **What is wrong.** `story/BOOKS.md:47` holds "## 3. The Hearth Book", and the only book drafts are `BOOK-1-childs-history.md` and `BOOK-2-wardens-book.md`. Moving only books 4 to 8 leaves Book 3's text in BOOKS.md alone, so "one source per text" fails for it.
*   **Proposed fix.** Move books 3 to 8 into drafts of their own.

### 10. Piece 6 bundles several separate jobs, and it cannot give the Overview's own example
*   **Raised by:** B, with A on the gate.
*   **Where:** Overview (line 16, "you did not open Book 6"); Piece 6 (lines 210-219, 399-409).
*   **What is wrong.**
    *   Piece 6 holds six things: the manifest, conditions written in plain words, the report tool, an HTML page, a new server, and an engine card.
    *   The report reads only what the save holds, and the book reader does not record which books were opened. Its only state write is `seen.covers` (`game-v2/pages/reader.js:438-439`). So "you did not open Book 6" cannot be produced.
*   **Proposed fix.** Split piece 6 in two:
    *   **6a:** the manifest plus the report, run on a fixture or exported save. Tools only, no card.
    *   **6b:** `serve.py` plus "Save also sends a copy". One card.

    If the author wants book coverage before piece 8, add one small record of a book being opened (for example `markUsed('book:<id>')`).

### 11. Piece 7 builds parts that already exist, and it brings in content and art the Non-Goals leave out
*   **Raised by:** A (Major), B (Nit). Ranked Major because of the scope creep.
*   **Where:** Piece 7 (lines 222-231, 411-424); Non-Goals (line 75).
*   **What is wrong.**
    *   These parts already exist:
        *   `panel()` already takes a style (`game-v2/pages/parts.js:22-43`), and the item card already uses one (`itemcard.js:35`). A parchment panel is a style entry in `layouts.json`, not a card.
        *   `icon()` and `sprite()` already draw an image into a slot, with scaling (`parts.js:131-179`).
        *   `list()` already has a cursor and rows, and `setRows` covers removing a row that has been taken (`parts.js:188, 271-279`). "Take all" is one key handled by the loot screen.
        *   An `openPage` helper already exists (`pages/items.js:35`).
    *   So "about seven cards" is about four: the text block, the open and close helpers (built from `openPage`), and the two screens.
    *   Lines 420-422 also write every item's story and special features and paint an icon per item. That is content and art, which line 75 puts out of scope. Neither screen is needed for "Chapter 1 is data only".
*   **Proposed fix.** Reuse the panel styles, `icon`/`sprite` and `list`. Add only the text block and the open and close helpers; the helpers remove the closing step that is copied about 14 times. Move item card v3, the chest screen, the item texts and the icons to their own card set, run in parallel, so the systems approval does not wait on art.

### 12. Piece 8's four outcomes are the reachability analysis the Non-Goals put off
*   **Raised by:** A.
*   **Where:** Piece 8 (lines 241-242, 435-436); Non-Goals (lines 72-73).
*   **What is wrong.** Two of the outcomes, "unreachable on any path" and "shut out by a choice you made", need the full "can this still be reached" analysis, which line 72 says comes later. Nothing in the design records which entries rule each other out.
*   **Proposed fix.** Limit piece 8 to the live log plus "seen or never seen, with the conditions in plain words": the same report as piece 6, with lines and pages added. Make the four-outcome report a later piece with its own design.

---

## Nit

### 13. Three files list the ids, where one would do
*   **Raised by:** A and B.
*   **Where:** Piece 2 (`story/ids.lock.json`, `story/ids-was.json`, lines 335-344); Piece 6 (`manifest.json`, lines 151-153, 401-402).
*   **Proposed fix.** Commit the manifest and use it as the record of the last build, with the `was:` renames inside it. This is what the concept brief proposed. Write a first, minimal manifest (id and kind) in piece 2, and drop the lock file.

### 14. The plan is written out twice, and piece 8 repeats a sentence
*   **Raised by:** A.
*   **Where:** Technical Plan pieces 1-8 against Detailed Implementation pieces 1-8. Lines 240-241 say twice that the server arrives in piece 6.
*   **Proposed fix.** Keep the Technical Plan as the short summary the author approves, have it point to the Detailed Implementation for file lists, and remove the repeated clause.

### 15. "No old card changes" does not match the plan
*   **Raised by:** B.
*   **Where:** "Shared, before piece 1" (lines 314-315), against piece 4 (lines 382-384) and piece 1 (step-790, see finding 8).
*   **Proposed fix.** List which old card tests each piece changes, each as its own reviewed diff.

### 16. The v2play.mjs clean-up rides inside piece 2
*   **Raised by:** B.
*   **Where:** Piece 2 (lines 354-355).
*   **What is wrong.** The test library re-implements the game's conditions (`tests/lib/v2play.mjs:121, 156`). That is a real problem, but it has nothing to do with ids. If finding 4 is taken, piece 2 no longer changes data shapes, so this is no longer urgent.
*   **Proposed fix.** Make it a small step of its own, done when a shape actually changes.

### 17. The flag count is off
*   **Raised by:** B.
*   **Where:** D1 (line 253) and piece 2 (line 347), "the 48 generated flags".
*   **What is wrong.** `story/flags.json` has 43 entries matching `looked-`, `got-`, `asked-` or `tip-`.
*   **Proposed fix.** Correct the number, or say how 48 was counted.

---

## Suggested order after these changes

1.  Books 3 to 8 into drafts, with no engine card (findings 8 and 9).
2.  Write the existing ids into FOLLOW-UPS and KEEPSAKES, and turn the text-matching patches into `attach to` (finding 4).
3.  Golden tests, then, one kind at a time, the setup and the readers together, ending with the quest definitions moved out of the old build (findings 1, 5 and 6).
4.  The multi-pack merge in one card (finding 7).
5.  Report 6a, then 6b (finding 10).
6.  The text block and the open and close helpers. The item card, chest screen and art go to a separate track (finding 11).
7.  Piece 8 only if the author asks for it, without the four outcomes (finding 12).
