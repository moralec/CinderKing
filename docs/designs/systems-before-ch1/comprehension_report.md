# Comprehension Review Report

**Target:** `docs/designs/systems-before-ch1/design.md`. The Feature part is lines 1-305 and the Detailed part is lines 306-end.
**Lens:** comprehension. The standard is `resources/document_standards/re-implementation-standard.md`. Two separate reviewers (A and B) read the document, and their findings are merged below.
**Readers considered:** the author, who approves in plain English, and the local model, which builds the engine from cards.

## Summary

The Feature part (1-305) reads clearly, and the author can follow it. Problem, goals, the six kinds, the "seen" table and decisions D1-D3 are plain and self-contained.

The Detailed part (306-end) mostly says *which files change*, not *how they behave*. Several of the formats the builder needs are never written down:
- the save after the upgrade;
- the id format;
- the draft format;
- the manifest;
- the server messages;
- the size limits.

A local model building from that part would have to guess, and two builds would come out different.

**Count after merging:** 5 Blockers, 13 Majors, 10 Nits.

---

## Blockers

### 1. "Asked once" and "seen" are described both as one record and as two
- **Found by:** A and B.
- **Where:** lines 134-136, 251-254 (D1), 345-348.
- **Problem:** The three passages disagree.
  - Lines 134-136 say "asked once" uses the story id and "seen" uses a per-place occurrence id.
  - D1 says asked, used and seen all become one record, "seen by id".
  - Lines 347-348 then keep two separate conditions, `seen:<id>` and `asked:<id>`, both reading "it".
- **Questions a reader cannot answer:**
  - Which id goes into the save?
  - What does `asked:` mean once everything is "seen"?
  - Can either condition be negated?
- **Fix:** State the record in one sentence, then make lines 134-136, D1 and 347-348 match it. For example:

  > The save holds a list of occurrence ids. `seen:<id>` takes an occurrence id. `asked:<story id>` is true when any occurrence of that story id has been seen. The old `asked` and `used` lists are removed by the upgrade.

  Also say whether `!seen:` is allowed.

### 2. The save after the upgrade (version 3) and the upgrade steps are undefined
- **Found by:** A and B.
- **Where:** lines 170-171, 345-348.
- **Problem:**
  - "Seen by id" has no shape. Is it a list, or a count per id? Line 69 mentions visit counts.
  - Today's version 2 save (in `game-v2/core/store.js`) also has `seen.covers`, `used` and `asked`. Nothing says what becomes of `covers` or `used`.
  - "Folds the `asked` default into the upgrades" is unclear.
  - A per-person line counter is just a number. Nothing says how it turns back into specific line ids.
  - Nothing says what happens to an old id that has no `was:` entry: drop it, keep it, or refuse the save.
- **Fix:** Add a short "Save version 3" block with three things:
  - every key and its type;
  - an upgrade table, one row per key, from version 1 to 2 to 3;
  - the rule for counters. For example: "a count of N means the first N greeting lines for that person, in draft order."

  Include the rule for unmapped ids.

### 3. The id format has no written rules
- **Found by:** A and B.
- **Where:** lines 121-131, 125-126, 135-136, 335-342.
- **Problem:** The design shows `- id: hollis.tale`, `- was: <old id>`, the page suffix `#p3`, and a per-place "occurrence id". It never says:
  - which characters an id may contain;
  - how the tool makes up a new id. "Short and readable" is not a rule;
  - whether ids are grouped under a person or place. `hollis.tale` suggests they are; `well` suggests not;
  - how a clash is resolved;
  - where `was:` goes for a sheet entry;
  - what an occurrence id looks like, who makes it, and whether it is written in the draft or worked out by the tool.
- **Fix:** Add an "Id rules" block that covers each of these. For example:
  - the pattern `<owner>.<word>`, using lowercase letters, digits and hyphens;
  - on a clash, add `-2`;
  - an occurrence id is `<story id>@<talk id>`, worked out by the tool and never written in the draft;
  - a page is `<id>#p<n>`.

  Give one worked example for a draft entry and one for a sheet entry.

### 4. The draft format the compiler reads is never written down
- **Found by:** A and B.
- **Where:** lines 121-128, 190-194, 335-336, 363, 375-378.
- **Problem:** The whole plan rests on one reader for all drafts. The format appears only in fragments: `- id:`, `status:`, `attach to <id>`, `well @ brindlemere#well`, `loot:`. Nothing says:
  - which heading level starts an entry;
  - how an entry's kind is declared;
  - how lines, speakers, replies under conditions and pages are written;
  - what the reader (`drafts.py`) hands back.
- **Fix:** Give one short example entry for each of the six kinds, with `drafts.py`'s exact output for each. Include an `attach to` and a `loot:`. Or, at minimum, say that piece 3's golden tests fix the format, and name where those tests will live.

### 5. The manifest has no format
- **Found by:** B (A ranked it Major).
- **Where:** lines 151-153, 401-403.
- **Problem:** The fields are named: id, kind, label, draft file and section, status, and the condition in words. The design does not say:
  - whether the file is a list or an object keyed by id;
  - the exact field names and status words;
  - whether pages and occurrences get their own rows;
  - how a condition is turned into words (only two examples are given at line 403);
  - what happens with a condition the tool cannot put into words.

  `report.py` and the gate at line 409 depend on this file.
- **Fix:** Show one complete manifest entry as JSON. Give a table that turns each kind of condition into words, with a fallback such as "show the raw condition".

---

## Major

### 6. Which things get an id is not settled
- **Found by:** A.
- **Where:** lines 39, 55-56, 140-142, 339.
- **Problem:**
  - The goal list (line 56) leaves out single lines.
  - Line 39 says lines need ids, and the "seen" table records lines, greetings and thoughts.
  - "Talk" and "person" are used loosely.
  - If every line gets an id written into the drafts, the change to the drafts is very large. A reader cannot tell whether that is intended.
- **Fix:** Give one list in three parts:
  - what gets an id written in the draft;
  - what gets a sub-id the tool works out (like `#p3`);
  - how lines inside a talk are numbered.

### 7. Three id files with overlapping jobs
- **Found by:** A.
- **Where:** lines 130-132, 337, 344.
- **Problem:** The `- was:` lines in drafts, `story/ids.lock.json` (committed) and `story/ids-was.json` (generated) all hold id history. The design does not say:
  - what each one holds;
  - which one wins when they disagree;
  - which kinds of id a save can hold, though it relies on that idea.
- **Fix:** Add one sentence per file saying what it holds and where it comes from. Then list the kinds of id that saves hold.

### 8. The staging file, scenes and the "spot" syntax are not defined
- **Found by:** A and B.
- **Where:** lines 117-119, 190-192, 373-376, 127.
- **Problem:**
  - `story/staging/P.json` lists its parts without a format: scenes, events, places, finds, defeats, gates, spans, lights, shelves and item icons. "Finds", "defeats" and "spans" appear nowhere else.
  - The table makes scenes and events draft kinds (scene, trigger), but piece 4 moves them into staging. If a scene's lines live in staging, that breaks "one source per text" (line 53).
  - In `brindlemere#well`, the design does not say whether `brindlemere` is a map id or whether `well` is a named point on that map.
  - `#` also marks a page (`#p3`), so the same sign means two things.
- **Fix:** Do four things:
  - Define each staging part in one line, or point to today's `STAGING` structure as the format.
  - Say which parts of a scene live where. For example: "staging holds moves and fades; spoken lines are quoted by id from drafts."
  - Define the spot syntax.
  - Use a different sign for either spots or pages.

### 9. "Byte-identical" checks clash with the id changes
- **Found by:** B.
- **Where:** lines 183, 195, 369, 385.
- **Problem:** Pieces 3 and 4 require the output to come out byte-for-byte identical. Yet piece 4 also says that after the merge there is "one reviewed diff (ids only)". A builder cannot tell which steps must produce identical output and which may change ids.
- **Fix:** List piece 4's steps in order. Mark each one "identical" or "ids-only diff".

### 10. The manifest piece depends on things that only arrive later
- **Found by:** A.
- **Where:** lines 212, 401-402.
- **Problem:** Piece 6 depends only on piece 2. But the manifest's status, section and grouping need the per-entry `status:` and the reorganised draft layout, and both arrive in piece 4.
- **Fix:** Either make piece 6 depend on piece 4, or say what status and section hold before piece 4 lands.

### 11. "How to reach it" has no source
- **Found by:** A.
- **Where:** lines 63-64, 215, 241-242, 408.
- **Problem:** The report promises "how to reach it" for each unseen entry. The manifest only holds the condition in plain words.
- **Fix:** Either say that "how to reach it" *is* the condition in plain words, or say where the extra guidance comes from.

### 12. Piece 8's four outcomes contradict a non-goal
- **Found by:** A and B.
- **Where:** lines 72-73 compared with lines 241-242 and 435-436.
- **Problem:** The non-goals rule out "can this still be reached" analysis. Piece 8 then sorts entries into four groups:
  - still reachable;
  - moment passed;
  - shut out by a choice;
  - unreachable on any path.

  That sorting is exactly that analysis, and the design gives no rule for deciding between the groups.
- **Fix:** Either state the rule for each group and the data it uses, or say that piece 8 gets its own design before it is built.

### 13. The server and play-log contracts are open
- **Found by:** A and B.
- **Where:** lines 216-217, 238-243, 404-406, 428-438.
- **Problem:**
  - **The two requests.** `POST /save-copy` and `POST /playlog` have no request body, no reply and no error codes.
  - **The limits.** "A size limit" appears three times with no number.
  - **Network.** The port and address are not given. Nothing says whether the server listens only on the home network.
  - **The play log.** Nothing defines:
    - what a log entry contains;
    - where the play-through id comes from, and when it changes (a new game, or every load);
    - batch size and send timing;
    - what happens when the browser's log space is full (drop the oldest entries, or stop recording);
    - the retry timing for "sends later".
  - **The `game.json` switch** has no key name.
  - **"The server confirms"** (line 241) is not defined.
- **Fix:** Add a short protocol block:
  - method, path, body, success and failure replies, and limits in bytes;
  - the shape of a log entry;
  - the play-through id rule;
  - the batch and full-log rules;
  - the config key.

### 14. The chapter hand-over leaves choices to the builder
- **Found by:** A and B.
- **Where:** lines 199-205, 390-397.
- **Problem:**
  - Line 202 checks quests, flags and items across packs.
  - The file list (line 390) merges quests, things, talks and triggers instead. Maps, scenes, fights and books are not mentioned.
  - "An id in two packs is an error" does not say when the error is caught (build or load) or what the player sees.
  - "`runner.js` or `main.js`" leaves the choice of file open.
  - Nothing says what moves the game to the next chapter, or where the current chapter is saved.
  - The stub for chapter 1 has no contents listed beyond its quest.
- **Fix:** Give five things:
  - one list of the merged content kinds;
  - where the duplicate check runs and what the failure looks like;
  - one named file;
  - the chapter-change trigger and the save field;
  - the stub's contents.

### 15. The screen parts and `loot:` have no interface
- **Found by:** A and B.
- **Where:** lines 225-228, 413-419, 423-424.
- **Problem:**
  - `parchment`, `textBlock`, `picture`, `takeList`, `openScreen` and `closeScreen` have no inputs or outputs.
  - "A key takes all" does not name the key.
  - "Fitted" could mean shrinking the text, cutting it, or turning to another page.
  - "Push the mode", "pop it" and "the HUD" assume the reader knows the engine.
  - The `layouts.json` keys are not given.
  - `loot:` has no format: item ids, or counts too? Nothing says:
    - whether "take one" leaves the rest in the chest;
    - whether an emptied chest stays empty after saving, and where that is saved;
    - how taking relates to "seen".
- **Fix:** Give one line per part with its inputs, outputs and keys. Define "mode" and "HUD" in one sentence each. Define the `loot:` format and how a chest's state is saved.

### 16. Terms the author and the builder are expected to know
- **Found by:** A and B.
- **Where:** first uses across the document (lines 25, 31-32, 69, 74-75, 102, 113, 159, 163, 182, 189, 309, 323-326, 373, 421-422, 444).
- **Problem:** These terms are used without explanation:
  - pack (story pack);
  - story sheet;
  - `quotable`;
  - `STAGING`;
  - runner;
  - fixture;
  - golden test;
  - gate;
  - step test;
  - HUD and mode;
  - SRD (D&D data);
  - Retro Diffusion;
  - PROVENANCE row;
  - "the serving machine" and "the Mac mini";
  - "Rowan's face drops off a line";
  - "the thing half of observations";
  - "the help popup";
  - `MEMORY.md` and `logs/`;
  - "build folder" and `plans/`.

  Also:
  - "Card" is defined only at line 308, long after its first use at line 163.
  - Piece 1 edits both `tools/story/compile.py` and `emit_engine.py`, and the design never says how the two relate.
- **Fix:** Add a short glossary under the Overview, or explain each term where it first appears. Include one sentence naming both machines and their roles, and one sentence on what `compile.py` and `emit_engine.py` each do.

### 17. Points in the brief are cited without a link
- **Found by:** A and B.
- **Where:** lines 341, 384.
- **Problem:** "B3 of the brief" and "M8 of the brief" assume the reader has the brief open.
- **Fix:** Link `docs/designs/systems-before-ch1/concepts_brief.md`, and add half a sentence on what each point says.

---

## Nits

### 18. The open questions are stale
- **Where:** lines 79-83.
- **Problem:** The questions are still listed as open, but D1 and D3 decide them. The pointer also names the "Record model section" when it means D1.
- **Fix:** Mark them resolved and point to D1 and D3.

### 19. Piece 1 keeps an "if" that D3 already decided
- **Where:** line 163.
- **Problem:** The text still says "One small engine card if the reader moves to `books.json`", though D3 settles it.
- **Fix:** Drop the "if".

### 20. Book draft file names are cut short
- **Where:** line 319.
- **Problem:** Books 5 to 7 are shown only as "…".
- **Fix:** List all five file names.

### 21. `conds.py` reads as a new file
- **Where:** line 403.
- **Problem:** The file already exists.
- **Fix:** Say "add a function to the existing `tools/story/conds.py`", and name the function.

### 22. The note about copying tests is unclear
- **Where:** lines 314-315.
- **Problem:** "The build folder copies them" only makes sense to someone who knows the card process.
- **Fix:** Add one sentence on what copies what, and when.

### 23. Two vague instructions
- **Where:** line 238 ("where it starts the step, not where it draws") and line 356 ("quiet the tips by their new ids").
- **Fix:** Rephrase both in concrete terms.

### 24. A repeated sentence and line numbers that will go stale
- **Where:** lines 240-241, 330, 356.
- **Problem:** "The server itself arrives in piece 6" appears twice in one paragraph. References like "today lines 374-480" and "around line 270" will go stale as the code changes.
- **Fix:** Delete one copy of the sentence. Refer to tests and functions by name instead of line number.

### 25. Ids should survive the reorganisation
- **Where:** line 378.
- **Problem:** Approval notes are said to move with their entries, but ids are not.
- **Fix:** Say that ids move with their entries, and that `ids.py` must report no lost id after the merge.

### 26. The 48 flags are not listed
- **Where:** lines 253, 347-350.
- **Problem:** The design says 48 flags become `seen:<id>` but does not list them or how each maps.
- **Fix:** Say that the mapping is generated into `ids-was.json`, or list it.

### 27. Item card v3 points to the v2 mockup
- **Where:** line 417.
- **Problem:** Item card v3 points to the mockup folder `item-card-v2/`, which reads like a mistake.
- **Fix:** Confirm the folder name, or add a word saying why v3 uses it.

---

## What matters most

- **For the local model:** Blockers 1-5 and Majors 8, 13 and 15. These are the places where two separate builds would certainly come out different.
- **For the author's approval:** Major 12 (the scope contradiction in piece 8), Major 16 (undefined terms) and Major 17 (unlinked brief). Lines 1-305 are otherwise fine to approve as plain English.
