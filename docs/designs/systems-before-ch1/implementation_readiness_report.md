# Implementation readiness review: Detailed Implementation

**Target:** `docs/designs/systems-before-ch1/design.md`, lines 306-445 ("Detailed Implementation"). Lines 1-305 were read for context only.
**Reviewers:** implementation readiness, codebase details, style. All three checked file, function and line references against the code; I confirmed the two counts (book drafts, flags) myself.
**Date:** 2026-11-28

## Verdict

Not ready to turn into cards yet. The section lists the right files and most references are correct. These all check out:

- the seven reader methods in `emit_engine.py`;
- `emit()` (about 240 lines) and `player_strings()`;
- `STAGING` at `emit_engine.py:67`;
- the tip-quieting lines at `tests/lib/harness.mjs:270` and `game-v2/test/review/_game.mjs:28`;
- `v2play.mjs` re-implementing the game's conditions;
- `SAVE_VERSION = 2` and the `asked` default in `store.js`;
- the `plans/<folder>/tests` note.

The gaps are in the shapes. A card for the local model needs:

- the exact data shape;
- the function names;
- the draft syntax;
- a named step test.

Pieces 2, 4, 5 and 6 leave at least one of these for the implementer to invent. Piece 1 breaks tests it does not list.

Summary: 9 Blockers, 17 Major, 14 Nits.

---

## Blockers

### 1. Piece 1 removes `pack.texts` but leaves out the tests and compiler code that read it
- **Where:** lines 315 ("No old card changes"), 326-331, 369.
- **Problem:** books leave the pack's `texts`, but these places still read them:
  - `game-v2/test/data-check.mjs:173-209`, which checks that `pack.texts` equals `books.json`;
  - the review tests `r29-shop-reader.mjs:50`, `r30-pages-browser.mjs:57` and `r31-pages-real.mjs:71`;
  - these card tests:
    - `v2-book-reader/tests/step-790.mjs:48` and steps 795-797;
    - `v2-shelf-redraw` steps 795-797;
    - `v2-book-pics/step-862.mjs:11-13`;
    - `v2-pages-b/step-659.mjs:15`;
    - `v2-signs/step-811.mjs:16`;
    - `v2-replies-once/step-824.mjs:20`;
  - in the compiler, `player_strings()` (`emit_engine.py:1680-1682`) and `validate()` (`emit_engine.py:1892`), both of which look for books in `texts`.

  Piece 1's gate cannot pass as written. Piece 3's gate leans on "the check step-790 already makes" (line 369), and piece 1 breaks that check.
- **Fix:**
  - List each file as Modify, with its new assertion.
  - Drop "No old card changes", or name which old card tests are edited.
  - Give a landing order. Either the reader card reads `content.books` and falls back to `pack.texts`, or the compiler change and the reader card land in one commit.
  - Re-point piece 3's gate at a check that still exists after piece 1.

### 2. Piece 2: the shape of the new "seen" record is undefined
- **Where:** lines 341, 345-349.
- **Problem:** the design does not say:
  - what the record looks like (a list of ids, or a map of counts);
  - which save key holds it;
  - whether `used` and `asked` fold into it (D1 says one record, but line 347 still names an `asked:<id>` condition and never mentions `used:<id>`);
  - which id it stores. The record model (lines 134-136) keeps two ids apart: the story id answers "asked once", and the occurrence id answers "seen". Neither the format of the occurrence id nor the pack field that holds it is given.

  A card writer would have to invent all of this. Storing the wrong id breaks "asked once" across talks.
- **Fix:** give the version 3 save shape exactly, for example `seen: {covers: [...], ids: [...]}`. Then give:
  - the new `state.js` functions (for example `markSeen(state, id)` and `wasSeen(state, id)`);
  - whether `markUsed`, `isUsed`, `markAsked`, `wasAsked` and `used:` stay as aliases;
  - the occurrence id format and its field, for example `{id: "pella.bar", at: "pella.bar@talk-2"}`;
  - which id `markAsked` (`walk.js:270`) stores, and which id `repliesFor` (`story.js:51`) reads.

### 3. Piece 2: `seen.lines` is a rotation pointer, not a record of lines seen
- **Where:** line 346.
- **Problem:** `turn()` and `setTurn()` (`game-v2/core/state.js:127-136`) store which plain line a person says next, and `walk.js:239-240` uses them for that. Turning a count into "seen by id" loses where each person's rotation stands. The "nothing dropped" gate would still pass while the game behaves differently.
- **Fix:** do one of two things:
  - keep the pointer and add "seen" beside it;
  - or state the rule that rebuilds the next line from seen ids (for example, the first unseen line, and wrap after the last), along with the 2-to-3 upgrade rule that turns a count `n` into ids.

### 4. Piece 2: the save upgrade has no way to reach `ids-was.json`
- **Where:** lines 344-346.
- **Problem:** the mapping is written to `story/ids-was.json`, which is outside the served game folder. Upgrades are pure functions of the save, `UPGRADES[n - 1](obj)` (`store.js:31-34, 84-93`), and `hasSave(storage)` calls `parse()` with no content at all (`store.js:16-17`).
- **Fix:**
  - Emit the mapping into `game-v2/data/story/ids-was.json` and list it in `game.json` `files`.
  - Load it in `core/content.js`.
  - Change the upgrade signature to `UPGRADES[n-1](save, content)`.
  - Say what `hasSave` does without content: check the version only, or run the upgrade.

### 5. Piece 2: the compiler's condition parser rejects `seen:<id>` and dotted ids
- **Where:** lines 347-350 (only `cond.js` is named).
- **Problem:**
  - `tools/story/conds.py:13-21` allows `used:` only with `[a-z0-9-]+`, so ids with dots such as `hollis.tale` are refused. There is no `seen:` form.
  - The fallback at `conds.py:46-49` raises on any unknown `x:y`.
  - `VOCAB_DEFAULT["conditions"]` (`emit_engine.py:38`) has no `seen`.
  - The shared `tools/story/tests/cond-vectors.json` (used by `v2-core-b` steps 416 and 417) has no `seen` vectors.
  - The design also leaves out the engine files that call the asked/used functions:
    - `core/story.js:4, 50-52, 146, 347`;
    - `systems/walk.js:7, 270, 334`;
    - `systems/triggers.js:21`.
  - `asked:<id>` does not exist today, but the design names it as if it did.
- **Fix:**
  - Add `conds.py` (`parse`, `check`, `words`, `evaluate`) to piece 2, with an id pattern that allows `.`.
  - Add `VOCAB_DEFAULT` and new cond-vectors entries.
  - List `story.js`, `walk.js` and `triggers.js` as Modify in the `state.js` card.
  - Mark `asked:<id>` as new.

### 6. Piece 4: the staging file has no schema, and parts of `STAGING` are not accounted for
- **Where:** lines 373-374, 380-381.
- **Problem:**
  - `STAGING["P"]` (`emit_engine.py:67-220`) also holds keys the list leaves out: `title`, `start`, `maps`, `quests`, `pays_gold`, `doors`, `thoughts`, `items`, `not_data` (which feeds the gaps list at `:556`), and the file-reader keys.
  - `ASSUMED` (`emit_engine.py:222-262`) is not mentioned.
  - Two keys hold player text, which breaks "one source per text":
    - `doors."*".line.new` ("Nobody home.", `:129`);
    - `thoughts.lines` (`:156`).
  - Scene steps use Python objects, `Ref(5, "scene", "who")` and `QuestOn(7)` (`:108-123`), which have no JSON form.
  - "Finds", "defeats" and "spans" are used nowhere else, and "events" overlaps the trigger kind. The plan's list at line 190 differs from this one.
- **Fix:**
  - Give a JSON schema for `story/staging/<chapter>.json` with one key per `STAGING` key, including a JSON encoding for Ref and QuestOn (for example `{"ref": [5, "scene", "who"]}`).
  - Say where the door and thought text goes (into a draft), where `ASSUMED` and `not_data` go, and the order of the "one part per step" moves.
  - Define the new terms, and make line 190 match.

### 7. Piece 4: the merged draft format is not specified
- **Where:** lines 375-379, and piece 3's `drafts.py` (line 363).
- **Problem:** there are only examples (`@ brindlemere#well`, `- id:`). Missing:
  - the entry heading syntax;
  - how an entry declares its kind;
  - the fields per kind;
  - the "attach to `<id>`" syntax;
  - the `status:` syntax;
  - how conditions, replies, follow-ups and pages are written.

  Today's drafts use at least three layouts: a table (`KEEPSAKES.md:15-24`), `## <id>` sections (TIPS) and prose. The brief (`concepts_brief.md:78`) asks to see where every existing section lands before the merge. `SIGNS.md`, `FOLLOW-UPS.md` and `PLAYTHROUGH-FIXES.md` are missing from the list of files replaced.
- **Fix:**
  - Add a draft-format spec with one full example entry per kind.
  - Add an old file/section → new file/entry id table covering every draft file, including `SIGNS.md` and `FOLLOW-UPS.md`.
  - Specify `drafts.py` against the same grammar.

### 8. Piece 5: how packs merge is undefined, and the `packs` shape is wrong
- **Where:** lines 390-397.
- **Problem:**
  - `content.js:51-52, 62` reads only `packs[0].file`.
  - Consumers read `engine.content.pack.*` directly:
    - `main.js:154, 185, 233, 286`;
    - `walk.js:35-62, 216-384`;
    - `triggers.js:16-25`;
    - `hint.js:35`;
    - `effects.js:33, 47`;
    - `store.js:129, 139`;
    - `reader.js:9`.
  - The pack has 19 keys (`PACK_KEYS`, `emit_engine.py:32-33`). The design names only quests, things, talks and triggers. "Talks" is not one of the six kinds, and the plan at line 202 says "quests, flags and items".
  - Line 395 writes `packs: ["P", "C1"]`, but `game.json:52-57` has `packs: [{"chapter": "P", "file": "data/story/P.json"}]`.
  - Line 394 says "`runner.js` or `main.js`". The runner knows nothing about chapters; the cover step and the start script are in `main.js:167, 271-288`.
- **Fix:**
  - State that the merged result keeps the single `content.pack` shape (optionally adding `content.packs` by chapter).
  - Give the merge rule for each top-level key: lists are concatenated, maps merge by id, and say which `start` runs.
  - Keep the `{chapter, file}` entry shape.
  - Name `main.js` as the file for the chapter start, and give the exact trigger.

### 9. Piece 5: The Restless Crypt moves to C1 while P still refers to it
- **Where:** lines 396-397.
- **Problem:** `game-v2/data/story/P.json` uses the quest at `:124, 145, 165, 182, 195, 2636, 2871, 3002, 3010`: `stage:the-restless-crypt:0` conditions, the `QuestOn(7)` in p6-night, and the lights. It also has a journal entry at `:2855`.
  - Two compiler checks reject a quest the pack does not declare: `conds.check` (`conds.py:83-85`) and `validate()`.
  - `chapter-N` needs the pack's quests (`cond.js:100-111`).
  - `Emitter.__init__` exits for a chapter without `STAGING` (`emit_engine.py:320-322`), so piece 5 cannot compile C1 before piece 4 lands.
  - The C1 stub's required contents are not given.
- **Fix:**
  - Specify cross-pack validation: load every staging file's quests, or add a `--with C1` option.
  - List `validate`, `context_for` and `conds.check` as Modify.
  - Say whether the journal entry moves.
  - Make piece 5 depend on piece 4, or hand-write `C1.json` until then.
  - Give the minimal C1 JSON (`pack: 1`, title, start, quests).

---

## Major

### 10. Piece 1: book 3 has no draft and its text would be lost
- **Where:** lines 319-322.
- **Problem:** only `BOOK-1-childs-history.md` and `BOOK-2-wardens-book.md` exist (confirmed). The Hearth Book lives only in `story/BOOKS.md:47`. The design moves books 4-8 and then strips `BOOKS.md` of its text.
- **Fix:** add `story/drafts/BOOK-3-hearth-book.md` (new).

### 11. Piece 1: the book draft syntax is not defined
- **Where:** lines 323-325.
- **Problem:** the id, the blurb (the sheet's `note`), each chapter's picture (`pic`), the `ask`/`back`/`mark` words and the shelf order live only in `story/sheets/P.json:990-1043`. `tools/story/sheet.py:19-24` validates the `books` key. The drafts hold only `## N. Title` headings and prose, and BOOK-1 ends with a `## New details for your approval` section (`:225`) that must not become a chapter.
- **Fix:**
  - Give the draft syntax for the id, blurb and picture.
  - Say which headings count as chapters (for example `## <n>. <title>` only) and that paragraphs split on blank lines.
  - Say which words stay in the sheet.
  - Add `sheet.py` as Modify.

### 12. Piece 1: `quotable` would drop sources that are not books
- **Where:** line 325.
- **Problem:** `story/sheets/P.json:5-13` also lists `TALES.md`, two old-build JSON files and `PLAYTHROUGH-FIXES.md`, and `compile.py:685` reads them all.
- **Fix:** "`story/BOOKS.md` leaves `quotable`; the BOOK-* drafts for books 3-8 are added."

### 13. Piece 1: `books.json` loading is underspecified
- **Where:** lines 328-329.
- **Problem:**
  - `content.js:25` (`FILES`) requires a `files` entry in `game.json`, and there is no `books` entry yet.
  - `reader.js:9` indexes books by id, but `books.json` is `{books, ask, back, mark, list: [...]}` (`emit_engine.py:1500-1507`).
- **Fix:**
  - Add `game.json` `files.books` (Modify) to piece 1.
  - Define `content.books` exactly, for example `{ask, back, mark, byId}`.
  - Say whether it joins `VERSIONED`.

### 14. Piece 2: `ids.py` has no rule for making ids or for writing them back
- **Where:** lines 335-338, 344.
- **Problem:** "A short id" is not a rule. Missing:
  - the id grammar;
  - how a new id is made;
  - how clashes are settled;
  - where `- id:` goes in a table row or in TIPS (whose heading already is the id);
  - how a key is written into the sheet without reformatting the JSON;
  - JSON schemas for `ids.lock.json` and `ids-was.json`, whose roles overlap. Which one does the `- was:` data feed?
- **Fix:** give the id pattern and how it is made for each kind, the write-back place for each draft layout, and both schemas.

### 15. Piece 2: some ids are already written ids
- **Where:** line 340.
- **Problem:** ids are made from words only for follow-up replies (`emit_engine.py:805`) and keepsakes (`:1179, :1191`). TALKS.md replies already take their id from the heading (`:865, :960`), and tips from `## <id>` (`:1195`).
- **Fix:** keep the TALKS and TIPS heading ids as the fixed ids. Make new ids only for follow-ups and keepsakes. This also shrinks the `was:` list.

### 16. Piece 2: renaming keepsakes must also move bag and worn items and their map spots
- **Where:** lines 340, 344-345.
- **Problem:** keepsake item ids sit in `save.bag` and `hero.worn`, and `store.js:111-125` drops unknown items. The spots in `game-v2/data/maps/brindlemere.tmj` are named `ks-<slug>`.
- **Fix:** list every save field the version 3 upgrade renames (bag, hero.worn, used, asked, flags, quests, notes), and say whether the `.tmj` spot names change.

### 17. Piece 2: the flag count and mapping are wrong or missing
- **Where:** lines 347, 350.
- **Problem:** `story/flags.json` holds 35 `looked-`/`got-`/`asked-` flags plus 8 `tip-*` flags, 43 in all (confirmed), not 48. There is no table saying what each one becomes (for example, `got-apples` → `seen:<which id>`).
- **Fix:** correct the count, add an old flag → new condition table, and say whether the `tip-*` flags change.

### 18. Piece 2: the test changes need a hook action and an adapter
- **Where:** lines 354-356.
- **Problem:**
  - Both tests quiet the tips with `window.__game.actions.setFlag(...)` (`game-v2/hook.js:337`), and the tip triggers test `not:tip-*` (`P.json:2703, 2726`). If tips move to `seen:<id>`, the hook needs a new action, and `hook.js` is not listed.
  - `v2play.mjs:120-136` works on its own `S = {flags, quests, has, used, armed}`. Importing `core/cond.js` needs an adapter.
- **Fix:**
  - Add `hook.js` with the new action name, and give the exact new call.
  - Name the `v2play` adapter (for example `toState(S)`) or the callers that change.

### 19. Piece 2: the fixtures have no recipe, no baseline and no test
- **Where:** lines 352-353, 357-358, and the gates at 397 and 409.
- **Problem:** `tests/fixtures/` does not exist yet. Nothing says:
  - how the saves are made (by hand, or captured from a scripted run at which commit);
  - what they contain;
  - what "the same replies and things" are measured against;
  - which test loads them through `readSave`.
- **Fix:**
  - Name the generating script.
  - Commit the expected results beside each save (for example `save-late-prologue.expect.json`, and later `.unseen.json`).
  - Name the test file and its assertions (`dropped == []`, the same hidden list).

### 20. Piece 3: "one reader" and "seven old readers stay" contradict each other
- **Where:** lines 362-368.
- **Problem:**
  - Nothing says which readers `drafts.py` replaces now. There are ten file readers in `STAGING`'s inputs (`emit_engine.py:132-176`).
  - The golden fixtures are not listed.
  - Piece 4's merge will make the goldens obsolete, and the design does not say so.
  - The plan says behaviour does not change, but line 368 makes a missing draft an error. That is a deliberate change. The one reader that crashes is `tips()` at `emit_engine.py:1201`.
  - The plan names three stages; this section names four ("read, build per kind, link, check").
- **Fix:**
  - State that in piece 3 `drafts.py` only splits files into entries with file:line, and the old readers consume its output.
  - List the goldens by file, and say that they are rewritten in piece 4.
  - Call the missing-file error the one deliberate change, and name `tips()`.
  - Make the stage count match the plan.

### 21. Piece 6: the report has nothing to compare against for most kinds
- **Where:** lines 401-409, with 345-349 and 428.
- **Problem:** the report reads only the save. No piece 2 card makes `walk.js`, `reader.js`, `bag.js` or `battle.js` record lines shown, pages, items or fights, and recording every id is piece 8, which is conditional. On the fixture save, almost everything would show as "not seen", so the gate at line 409 cannot be checked against anything.
- **Fix:** do one of two things:
  - list in piece 2 or 6 which "seen" events are written into the save, and where: `walk.js:239, 270, 334`, `triggers.js:21`, the reader's last page, adding to the bag, and the end of a battle;
  - or limit piece 6's report to what the save holds (things used, replies asked, flags, quests), and say so.

### 22. Piece 6: the manifest's source and schema are wrong or missing
- **Where:** lines 401-403, 407-408.
- **Problem:**
  - `player_strings()` (`emit_engine.py:1620-1689`) returns only (json path, text) pairs: no id, kind, draft file, section, status, place or person.
  - Per-entry `status` arrives only in piece 4.
  - `conds.py:156` already has `words(cond, quest_names, flags)`, which writes a condition in words. Line 403 reads as if a new function were needed.
- **Fix:**
  - Give the manifest schema (id, kind, label, place, person, file, line, status, cond, cond_words).
  - Build it from piece 3's `drafts.py` entries, and keep `player_strings()` only as a completeness check.
  - Make piece 6 depend on piece 4, or fall back to the file header's status.
  - Extend `words()` rather than adding a new function, and mark `conds.py` as existing.

### 23. Piece 6: the server and the save-copy contract are open
- **Where:** lines 404-406.
- **Problem:**
  - Missing: the port, the bind address, the size limit, the response codes, and how the game finds the server.
  - Files in `pages/` reach the outside only through the engine object (`chunk-797.md:4-6`). There is no `engine.net`; the only network access is the `getJson` passed to `loadContent` (`content.js:36`).
  - The only recorded serve command is in `README.md:43`, and it serves the old `game/` folder.
- **Fix:**
  - Specify `engine.net.post(path, obj) -> Promise<boolean>`, created in `main.js`, with a stand-in for Node tests.
  - Give the request and response format and the limit in bytes.
  - Update `README.md`.

### 24. Piece 7: the parts have no interfaces, and existing code is not reused
- **Where:** lines 413-424.
- **Problem:**
  - No signatures, return values, `layouts.json` keys or step-test names are given for `parchment`, `textBlock`, `picture`, `takeList`, `openScreen` and `closeScreen`.
  - Much of this exists already:
    - `panel(engine, rect, opts)` with `opts.style` (`parts.js:22`);
    - `list()` (`parts.js:188`);
    - `icon()` and `sprite()` (`:131, :168`);
    - `textfit.js` `rows()` and `fitPage()` (`:13, :93`);
    - `core/itemfacts.js`, which already builds the D&D characteristics;
    - item icons mapped at `layouts.json:458` `items.icons`.
  - The `loot:` shape (ids, counts, once only?) and how it relates to the chest's existing `give` are missing.
  - "The item drafts" names no file.
  - No compiler file is named for the loot check.
  - "A key takes all" does not name the key.
- **Fix:**
  - For each part, say what it wraps or extends, give its signature, its layout key and its test.
  - Give the loot schema and its take/used rules.
  - Name the items draft file and its fields.
  - Name the take-all key.
  - Say how `assets/items/` connects to `layouts.items.icons`.

### 25. Piece 8: the runner is not where the events happen, and the log contract is missing
- **Where:** lines 428-436.
- **Problem:**
  - `runner.js` (`createRunner` at `:9`) only dispatches script steps. Replies and things used happen in `walk.js:257-336`, pages in `reader.js`, items in `core/bag.js`, and fight ends in `battle.js:375-389`.
  - The event list differs from the "What seen means" table (lines 140-149).
  - Missing: the entry format, the size limits, the batch size and retry rule, how the playthrough id is made, and the name of the `game.json` switch (and `game.json` is not in this piece's file list).
  - Nothing says how the four outcomes are decided, and "unreachable" needs path analysis that the Non-Goals put off.
- **Fix:**
  - List each hook site by file and function, and point to the "seen" table as the one that governs.
  - Give the entry JSON, the limits, the batching and retry rules, and `game.json` `playlog: false`.
  - Name how each outcome is decided.

### 26. Undefined references and kind names an implementer would misread
- **Where:** lines 339, 341, 345-346, 364, 384.
- **Problem:**
  - "B3 of the brief" and "M8 of the brief" refer to a document the reader is not given.
  - "Folds the `asked` default into the upgrades" is unclear.
  - The kind names drift from the record model's six (thing, person, trigger, book, item, scene). Line 339 says "talk" and "fight", and nothing says where fights and quests are built (line 364).
- **Fix:**
  - Give the reasons in words, or link the brief once.
  - Say plainly what happens to the `asked` default: "the separate step that fills an empty `asked` list on load is removed; the version 3 upgrade creates it."
  - Use the six kind names, and say once where fights (for example `battle.json`) and quests live.

---

## Nits

27. **Line 308 vs 443: "card" means two things.** At 443 it means a board card, not an engine card. Write "one board entry per piece".
28. **Headings do not match the Technical Plan's piece names** (lines 360, 371, 399, 411, 426). Copy them word for word.
29. **"Why" is promised at line 308 but missing in pieces 3-8** and at lines 351 and 356. Add one clause per bullet, or soften the promise.
30. **Line 314-315: undefined process terms.** "chunk-*.md", "chunks.json" and "the build folder" need a few words each, and "the reviewers flagged this" is history, not a task.
31. **Line 330: the line range is off.** The book tests run 372-489, with more at `:106` and `:141-151`. Name the test functions rather than line numbers. The same goes for "around line 270/28" (line 356) and "the 240-line build step" (line 367).
32. **Line 331: the book gate needs a name and a stored baseline**, for example `tools/story/tests/golden/books-before.json`.
33. **Line 351: say `game.json` `save: 3` lands in the same card as `SAVE_VERSION = 3`.** `readSave` throws on a mismatch (`store.js:98-100`).
34. **Line 369: give the path** `sprints/cards/v2-book-reader/tests/step-790.mjs` (and see Blocker 1).
35. **Line 379: the glossary list.** It includes "answer", which the design never uses, and leaves out talk, greeting, thought, tale, story id and occurrence id.
36. **Lines 382-384:** say what the moved tests check afterwards ("find entries by id and check their fields"), and whether card steps 810 and 820-823 are affected.
37. **Lines 395-396:** introduce `P` and `C1` once.
38. **Line 416-417:** item card v3's mockup sits in `board/designs/item-card-v2/`. The folder does hold the right design (`index.html:72-102`), so say so to avoid confusion.
39. **Line 423:** "thing entries gain `loot:`" names no file. Point it at the thing drafts and `build/things.py`.
40. **Mixed wording and markers.**
    - "Play-through" and "playthrough" are both used; pick "playthrough".
    - `hollis.tale#p3` (line 127) reuses `#`, which already means map#spot (`content.js:211-226`).
    - Mark changed files "(Modify)" as new ones are marked "(new)".
    - Line 444 should give the full `MEMORY.md` and `logs/` paths, or drop the line.

---

## Suggested order of repair

1. Settle the shapes first: the "seen" record and the version 3 save (Blockers 2-5), the draft format and staging schema (6, 7), and the pack merge (8, 9). Each is a short schema block in the design, and most of the Major findings follow from them.
2. Then fill in each piece's file list from Blocker 1 and Majors 10-25. The file:line evidence above gives the exact sites.
3. The Nits can be cleaned up in the same pass.
