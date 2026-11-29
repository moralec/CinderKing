# Intermediate Zoom-Out Report (Stage 8)

**Target:** `docs/designs/systems-before-ch1/design.md` (the whole file, lines 1-445)
**Lens:** zoom-out (simplicity, scope, reuse). Standard: `zoom-out-standard.md`.
**Reviewers:** two independent zoom-out passes (A and B). Both read the design and all four earlier reports (`zoom_out_report.md`, `comprehension_report.md`, `critic_report.md`, `implementation_readiness_report.md`), and both checked the main claims against the code. Their findings are merged below; where both raised the same point, it says so.
**Question asked:** what is the smallest version of this design that still meets the author's two goals? Goal 1: Chapter 1 is data only. Goal 2: after a test session, Claude can say what the author has not played.

**Tally:** 2 Blockers, 8 Majors, 4 Nits.

## Verdict

The aim is right, but the design is about twice the size the two goals need. Only six things are actually required:

- **For Goal 1:**
  - (a) the chapter setup, and everything the compiler still reads from the old game build, moves into data;
  - (b) the compiler accepts any chapter;
  - (c) one engine card loads more than one pack;
  - (d) a final gate proves it with a throwaway Chapter 1 scene.
- **For Goal 2:**
  - (e) one small list in the save of what was seen, at story level only, read by no condition;
  - (f) a report tool that compares a save with the compiled pack.

The rest should be cut, deferred, made optional or moved to its own track:

- save version 3 and the upgrade;
- ids written back into the drafts;
- occurrence ids;
- the compiler refactor and the merge into six kinds;
- re-filing the Prologue drafts;
- the manifest;
- the screen parts and new screens;
- the live play log.

This also makes most of the earlier reports' requests for formats and protocols unnecessary. They specify pieces that should not be built now (see "Earlier fixes that are no longer needed").

### What the save already holds (checked by B)

- **"You did not ask Orwyn about the Hills" needs no new game code.** The reply has a hand-written id: `orwyn.hills`, with `once: true`, at `P.json:1104-1112`. When it is chosen, `walk.js:269-270` adds it to `save.asked`. 23 replies already have ids. The one gap is that only replies with `once` or `then` are recorded.
- **"You did not open Book 6" needs one small record.** Books already have fixed ids (`book-night-watch`, at `P.json:1984`). Today the reader saves only `seen.covers` (`reader.js:438-439`).

---

## Blockers

### 1. The compiler still reads quests, people, quest items and covers from the old game build
- **Raised by:** A and B. This extends Blocker 1 of the zoom-out report.
- **Where:** Goals, "Chapter 1 is data only" (lines 51-52); The Problem, item 1 (lines 25-28); Piece 4 (lines 187-197, 371-386); Non-Goals, "The old game" (line 77).
- **What is wrong:** the compiler reads these from a game-v1 build outside the repository:
  - quest names and steps, through `b.quest_lengths()` and `b.quest()` (`emit_engine.py:422, 430, 445`);
  - the list of people, the quest items, the covers and the D&D item list, through `context_for` (`emit_engine.py:2122-2136`).

  A new Chapter 1 person, quest or cover fails these checks unless the code changes. The design never mentions this.
- **Proposed fix:** give piece 4 a named step that moves people, quests, quest items and covers into the chapter's data, gated on byte-identical Prologue output. After that step, the old build is only a source of text to quote. Name this dependency in The Problem.

### 2. No gate tests Goal 1's own measure
- **Raised by:** A and B. This agrees with Critic M7.
- **Where:** Goals (lines 51-52); every piece's gate.
- **What is wrong:**
  - The compiler also hard-codes the sounds (`AUDIO`), the overlays (`OVERLAYS`) and a default vocabulary of commands and conditions (`VOCAB_DEFAULT`, at `emit_engine.py:36-47`). A Chapter 1 that needs a new sound means a compiler change.
  - No gate ever shows that a chapter can be added without code.
- **Proposed fix:**
  - In piece 4, read `AUDIO`, `OVERLAYS` and `VOCAB_DEFAULT` from files in `game-v2/data`.
  - Make the design's last gate: "a throwaway Chapter 1 stub with a new place, person, talk, trigger, quest and sound compiles and plays with no code change."

  This gate is the only thing in the plan that proves Goal 1.

---

## Major

### 3. Show D1 to the author again, recommending option 2: one separate list of what was seen
- **Raised by:** A and B.
- **Where:** Record model, "Two meanings kept apart" and "What 'seen' means" (lines 134-149); D1 (lines 251-256); Piece 2 (lines 166-175, 345-351).
- **What is wrong:**
  - D1 option 1 merges "asked", "used" and "seen" into one record. That merge is what brings in save version 3, `ids-was.json`, the upgrade card, a new `seen:` condition and the `conds.py` changes.
  - It also breaks the line rotation. `seen.lines` is a pointer to each person's next line, not a record of what was seen (zoom-out report #2, Critic M1, Readiness #3).
  - Neither goal needs the merge.
- **Proposed fix:** recommend option 2.
  - **Save:** add one list, `seen.ids`, inside the existing `seen` object. On load, fill it with `[]` when it is missing, the same way `store.js:39` already does for `asked`. There is no version change and no upgrade.
  - **Recording:** one engine card that writes to `seen.ids` in four places that already exist:
    - a book opened (`reader.js:262, 295-299`);
    - any reply chosen (`walk.js:269`), with or without `once`;
    - a thing used (`walk.js:333`);
    - a trigger fired (`triggers.js:20`).
  - **Why it is safe:** no condition reads `seen.ids`, so it cannot change play. Do not reuse `markUsed`: `once` entries are skipped by id (`story.js:146`), so it would change play.
  - **What stays:** `used`, `asked`, `turn` and the 43 generated flags stay exactly as they are.
  - **Later:** lines and pages wait for a live log.

### 4. Shrink piece 2 to "write the existing ids into the drafts"
- **Raised by:** A and B. This agrees with zoom-out report #4 and Readiness #15.
- **Where:** Record model, "Fixed ids" and "Renaming" (lines 125-132); Piece 2 (lines 166-175, 333-358).
- **What is wrong:**
  - Ids made from words exist for only two kinds: follow-up replies and keepsakes. Every other kind already has a hand-written id.
  - Keepsake ids are also the names of their spots on the maps (Critic M9). Renaming them would mean editing the maps.
- **Proposed fix:**
  - Write today's ids, with their values unchanged, as `- id:` lines in FOLLOW-UPS.md and KEEPSAKES.md.
  - The compiler refuses an id that is missing or used twice. It never writes into the drafts.
  - Drop all of this:
    - minting in `ids.py`;
    - `ids.lock.json` and `ids-was.json`;
    - `was:`;
    - occurrence ids;
    - SAVE_VERSION 3;
    - the flag migration;
    - the `v2play.mjs` rewrite.
  - For a "no id lost" check, compare against the committed `P.json`, which already records the last build.
  - Add `was:` only on the day an id actually has to change.
  - Make turning the text-matching patches (`mark`, `reword`, `thoughts`) into `attach to <id>` its own small compiler step.
  - Drop "piece 2 depends on piece 1" (line 168).

### 5. Defer piece 3 and the format merge in piece 4; neither goal needs them
- **Raised by:** B, who would defer both, and A, who would merge them into one piece. The simpler position, B's, is recommended.
- **Where:** Piece 3 (lines 177-185, 360-369); Piece 4, the format merge and re-filing (lines 191-194, 375-379, 382-384).
- **What is wrong:**
  - Once the setup and the quests are data (Blocker 1), Chapter 1 drafts written in today's formats go through today's readers, and Goal 1 is met.
  - Merging ten formats into six kinds, adding a new reader stage, adding a per-entry `status:` and re-filing the approved Prologue drafts by place and person all carry real cost:
    - each kind is migrated twice;
    - the author gets a large diff to re-read;
    - several old tests have to be rewritten.
  - None of it is needed for either goal.
- **Proposed fix:**
  - Reduce piece 4 to four jobs:
    - move the setup into data;
    - move the old-build inputs into data (Blocker 1);
    - read the vocabulary lists from data (Blocker 2);
    - make the chapter a parameter.
  - Write golden tests (a small draft in, the exact data out) only for the parts that move.
  - Defer the refactor, the six-kind merge, `status:` and the re-filing until a later chapter's format truly needs them. Keep "merge only the look-at drafts" (lines 293-296) as the way to begin.
  - If the author still wants the merge now, follow A and do it as one piece: golden tests first, then one kind at a time on the shared reader, never twice.

### 6. Keep the setup in one home and keep its current structure
- **Raised by:** A and B, who disagree on the file. A agrees with zoom-out report #6.
- **Where:** the diagram (lines 92-93); Piece 4 (lines 190, 373-381).
- **What is wrong:**
  - A new `story/staging/<chapter>.json` beside the existing sheet gives each chapter four sources (zoom-out report #6).
  - Readiness B6 asks for a new schema written from scratch.
- **Proposed fix:**
  - Move `STAGING` with its current dictionary structure. That structure is the schema.
  - Give `Ref` and `QuestOn` a plain JSON form that points by id, not by scene number.
  - **Decision for the author:** where it goes.
    - **(a), recommended:** in the sheet, which already has a validator (`sheet.py`) and an approved plan to take over `STAGING` ("sheet 3"). This is A's choice, and it adds no new source.
    - **(b):** in a staging file of its own, as the design has it. This is B's choice. It is the simpler file move but adds a source, and the sheet's role then needs one sentence.

### 7. Piece 5 can be one card, run in parallel, and The Restless Crypt stays in the Prologue's pack
- **Raised by:** A and B. This agrees with zoom-out report #7.
- **Where:** Piece 5 (lines 199-208, 388-397); D2 (lines 258-262).
- **Proposed fix:**
  - Make it one `content.js` card that merges every listed pack into the single `content.pack` object it builds today, with these rules:
    - keep the `{chapter, file}` entry shape in `game.json`;
    - state one rule for talks and places found in more than one pack: the later chapter's come first.
  - Drop the separate `store.js` card and the runner card.
  - Do not move The Restless Crypt. P's night scene and lights refer to it.
  - Test against a hand-written `C1.json` stub, so the piece need not wait for piece 4. This answers Critic M5 and Readiness B9 without adding a dependency.
  - Add to the gate: no Chapter 1 trigger or talk fires during the Prologue.

### 8. Piece 6 starts as tools only, with no manifest
- **Raised by:** A and B (A makes the manifest optional; B defers it).
- **Where:** Record model, "The manifest" (lines 151-153); Piece 6 (lines 210-219, 399-409).
- **What is wrong:**
  - `report.py` can read the compiled `P.json` (and the book texts) directly. These already hold ids, conditions, places (`at`) and titles.
  - "How to reach it" can come from the existing `conds.words()` (`conds.py:156`).
  - A manifest adds a schema (Comprehension B5, Readiness #22) and a wait for piece 4 (Critic M6, Comprehension #10), for nothing either goal needs.
- **Proposed fix:** split the piece in two.
  - **6a:** `report.py` reads a save and the pack, and lists what was not seen, grouped by place and person, with conditions in words. Tools only, with a fixture save. Gate: it lists exactly the story-level ids in the fixture's `asked`, `used` and `seen.ids` that were not seen.
  - **6b:** `serve.py` accepts `POST /save-copy`, listening only on the private network with a byte limit, and one card makes Save also send a copy.
  - Add a manifest later, if the author wants links to the draft files.

### 9. Take pieces 7 and 8 out of this design
- **Raised by:** A and B. This agrees with zoom-out report #11 and #12, and Critic M13.
- **Where:** Piece 7 (lines 222-231, 411-424); Piece 8 (lines 233-245, 426-438).
- **What is wrong:**
  - The new screens serve neither goal. Many of the parts already exist: `panel` with a style, `icon` and `sprite`, `list`, `openPage`, `textfit`.
  - The item texts and painted icons are content and art, which line 75 leaves out.
  - Piece 8's four outcomes are the reachability analysis that lines 72-73 put off.
- **Proposed fix:**
  - Give the parts, item card v3, the chest and the art a card track of their own.
  - Give piece 8 its own short design, only if the author asks after seeing 6a, limited to "seen or never seen".

### 10. Piece 1 is optional, compiler-only, and should flip D3
- **Raised by:** A and B. This agrees with zoom-out report #8 and #9.
- **Where:** Piece 1 (lines 155-164, 317-331); D3 (lines 264-267).
- **What is wrong:**
  - Neither goal needs piece 1.
  - Keeping `books.json` while emptying the pack's `texts` breaks about 12 tests and two compiler checks (Readiness B1).
  - Once every pack is loaded (D2), a book in one pack's `texts` can be read in every chapter, which removes D3's reason for keeping `books.json`.
- **Proposed fix:**
  - Show D3 again, recommending option 2: delete `books.json`.
  - Make piece 1 compiler-only. It moves books 3 to 8 into drafts and can run at any time.

---

## Nit

### 11. The Overview and the diagram promise a log of everything
- **Where:** lines 15-16 and 98-105 (Critic M14).
- **Fix:** say the first report is built from the save, and mark the play log in the diagram as conditional.

### 12. The Open Questions are settled
- **Where:** lines 79-83.
- **Fix:** rename the section and point it to D1 and D3.

### 13. The plan is written out twice
- **Where:** the Technical Plan (lines 155-245) against the Detailed Implementation (lines 311-438).
- **Fix:** after the cuts, keep the short plan and the file lists, and drop the restatement and the repeated sentence at lines 240-241.

### 14. Risks section: keep it short
- **Where:** Critic B2. The section would go between lines 247 and 271.
- **Fix:** list four risks, not eight:
  - the server's network address;
  - the save copy going stale;
  - the dependency on the old build until Blocker 1 lands;
  - which pack's entry wins when packs overlap.

---

## Earlier fixes that are no longer needed

If findings 3 to 10 are taken, these requested fixes would add complexity for no benefit:

- **Save version 3 and the upgrade:**
  - Comprehension B1, B2;
  - Readiness B2, B3, B4, B5 (the "seen" record's shape, the save shape, the upgrade signature, `ids-was.json` in the game folder, a `seen:` condition with dotted ids);
  - Critic M8 (a backup save slot).

  No save version change remains.
- **Id machinery:**
  - Comprehension B3, #6, #7;
  - Readiness #14, #16, #17, #18 (the id grammar, minting, occurrence ids, the three id files, renaming keepsakes across the bag and the maps, the flag-mapping table, a hook action);
  - Critic M9 (a table from id to spot);
  - zoom-out report #13 (the manifest doubling as the id lock). The committed pack is the lock.
- **Format specs for deferred work:**
  - Comprehension B4, #8;
  - Readiness B6, B7 (a full draft grammar, a table mapping every old draft to its new entry, a new staging schema).

  The current `STAGING` structure and the golden tests are the spec.
- **The manifest:**
  - Comprehension B5, #10, #11;
  - Readiness #22;
  - Critic M6.
- **Recording more than the goals need:** Critic B1's fix, which adds recording cards for talks, battles and the item card. One `seen.ids` card (finding 3) covers both of the goal's examples.
- **Deferred pieces:**
  - Comprehension #13 and Readiness #25 (the play-log protocol);
  - Comprehension #15 and Readiness #24 (the interfaces of the screen parts);
  - Readiness #13 and Critic M4 (loading `books.json`), once D3 flips.
- **Text sources:** Critic M2 (moving scene lines into drafts and bringing the "kept" text into the repository). Narrow the goal "one source per text" instead; Chapter 1 has no kept text.
- **Glossaries:** Critic M16, Comprehension #16, and `story/GLOSSARY.md` (line 379). Define the few words still in use where they first appear.

**Still worth taking:**

- Critic M7 (Blocker 2 here).
- Zoom-out report #1 (Blocker 1 here).
- On keeping `seen.lines`: zoom-out report #2, Critic M1 and Readiness #3, all three of which agree.
- Readiness #23, a one-sentence `/save-copy` contract.

## Where the earlier reports disagree, and the simpler side

| Point | Positions | Simpler side |
|---|---|---|
| D1 | Critic B1 and Comprehension B1 want one shared record; zoom-out report #3 wants it narrowed | Option 2: a separate `seen.ids` list |
| D3 | Critic M4 and Readiness #13 keep `books.json`; zoom-out report #8 deletes it | Delete it |
| Piece 5 order | Critic M5 and Readiness B9 run it after piece 4 | Run it in parallel against a hand-written stub |
| The Crypt | D2 moves it to C1; zoom-out report #7 keeps it in P | Keep it in P |
| Piece 6 dependency | Critic M6 and Comprehension #10 wait for piece 4 | No wait: no manifest, place from the pack |
| Format merge | the design and A do it now; B defers it | Defer |
| Where the setup lives | Readiness B6 wants a new file; zoom-out report #6 wants the sheet | Author's choice (finding 6); the sheet is recommended |

## Recommended piece order

1. **Setup into data.** Move `STAGING` with its current structure, then move people, quests, quest items and covers off the old build, then read `AUDIO`, `OVERLAYS` and the vocabulary from data, then make the chapter a parameter. Each step is gated on byte-identical Prologue output and pinned by golden tests for the parts that move. (Blockers 1, 2; findings 5, 6)
2. **In parallel with step 1: multi-pack loading.** One `content.js` card, tested against a hand-written C1 stub; the Crypt stays in P. (Finding 7)
3. **The throwaway Chapter 1 scene gate.** Goal 1 is proven here. (Blocker 2)
4. **In parallel with steps 1 to 3:**
   - write the follow-up and keepsake ids as they are, and turn the text-matching patches into `attach to`, compiler only (finding 4);
   - the `seen.ids` card (finding 3).
5. **Report 6a**, from the pack and a save. **Then 6b:** `serve.py` with Save sending a copy. Goal 2 is proven here. (Finding 8)
6. **Optional, at any time:** books 3 to 8 into drafts, with `books.json` deleted. (Finding 10)
7. **Deferred unless the author asks:** the compiler refactor and the six-kind merge, re-filing the Prologue drafts, the manifest, and a design for the live play log, limited to "seen or never seen". (Findings 5, 8, 9)
8. **Separate track:** the screen parts, item card v3, the chest screen and the item art. (Finding 9)
