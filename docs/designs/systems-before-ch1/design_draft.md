# Systems before Chapter 1

*   **Author:** Claude, for the author (Carlos)
*   **Status:** In Review
*   **Date:** 2026-11-28

--------------------------------------------------------------------------------

## Overview

The Prologue is nearly finished. Before Chapter 1 starts, the game's machinery should be finished too, so that every later chapter
is only new data: new maps, people, lines, books, items and fights, written by Claude and approved by the author, with no new
program code unless a chapter brings a genuinely new kind of play.

Alongside that, the game gets a **play record**: it writes down everything the player sees and does, so that after a test session
Claude can tell the author exactly what he has not played yet ("you did not open Book 6, or ask Orwyn about the Hollowhorn Hills").

This design covers both. It is split into eight pieces that the author approves one at a time.

## The Problem

**What is wrong today.** The engine itself is in good shape: it knows nothing about the story except the hero's name, and the
Prologue's people, things, talks, books, quests and fights are all data. The trouble is in three other places.

1. **The Prologue's setup lives in program code.** The story compiler (the tool that turns the approved drafts into the game's data)
   carries a large block of Python that holds the Prologue's scenes, places, gates, lights, shelves and the position of every spot,
   and even a few lines the player reads. It refuses any chapter but the Prologue. Chapter 1 as things stand would mean a second
   block of Python.
2. **Each new kind of content has needed new compiler code.** The drafts come in ten kinds (tips, keepsakes, the library, looks,
   observations, talks, Rowan's voice, follow-ups, scenery, signs), read by seven different hand-made readers, and some of them
   find what they change by matching text, so rewording a line can quietly undo another change (Rowan's face drops off a line).
3. **The game loads one chapter at a time, and forgets what it does not know.** It reads only the first story pack. A save that
   mentions a quest the current pack does not declare loses it on load. The Restless Crypt, handed over at the end of the Prologue,
   is a Chapter 1 quest; moving to a Chapter 1 pack would silently wipe it.

Three smaller problems ride along:

4. **Ids are made from words.** A reply's id is built from its wording, so fixing a typo in a reply makes an old save think it was
   never asked, and once-only things come back. Many lines have no id at all, which a play record needs.
5. **Book text is kept in five copies**, and one of them, `books.json`, is written but never read. Today the same fix had to be made
   twice.
6. **Two new screens are coming** (item card v3, the chest loot screen), and every menu screen so far has been written by hand.

**What we propose.** Give every piece of content a fixed id written in its draft; make the drafts the one source of every text; move
the Prologue's setup out of Python into a data file per chapter, in a few general formats; let the game hold more than one chapter
and carry quests and flags from one to the next; add the missing drawing parts so new screens are assembled, not written; and record
play by id so a report can list what was not seen.

## Goals

*   **Chapter 1 is data only.** Once the eight pieces are done, Chapter 1 can be added with drafts and data files alone. Measure: the
    first Chapter 1 scene compiles and plays with no change to the compiler's code or the engine's code.
*   **One source per text.** Every line the player reads exists in exactly one approved draft file. Measure: the compiler reads the
    drafts directly, and no other file holds a copy that is edited by hand.
*   **Fixed ids.** Everything that can be saved or recorded (a thing, a reply, a talk, a book chapter, a trigger, a fight, an item)
    has an id written in its draft, never made from its words. Measure: rewording any line leaves every save and every play record
    valid; the compiler refuses a missing or repeated id.
*   **No lost progress.** A save from late in the Prologue loads after every piece with nothing dropped and the same things hidden
    and the same replies already asked.
*   **Chapters hand over.** Quests and flags carry from one chapter to the next; The Restless Crypt survives the move.
*   **New screens from parts.** Item card v3 and the chest loot screen are built from shared drawing parts, each part made and tested
    on its own.
*   **A play report.** After a test session the author gets a short list, grouped by place and person, of what he has not seen, each
    with how to reach it; and a page with the full detail.

## Non-Goals

*   **Adopting ink, Yarn or articy.** They would lose our checks (quoted from an approved draft, one speaker per line, fits the box)
    and replace a runner that works. We borrow their ideas (line ids, visit counts) instead.
*   **A general "screens described by data" interpreter.** What is left in each screen is behaviour (buy, sell, wear, take), which
    would need its own small language; too big and too risky to be written by the local model in small cards.
*   **Working out every path through the story.** The first report says "seen" or "never seen", with the conditions in plain words;
    a full "can this still be reached" analysis is later.
*   **Anything online.** The play record goes only to the machine on the private network that serves the game.
*   **Chapter 1 content, art, maps, the help popup**, and changes to how the author approves drafts.
*   **Rewriting old menu screens.** They move to the new parts only when they are changed anyway.
*   **The old game (game-v1).**

## Open Questions

*   Should the record of "already asked / already used" switch to the new ids (one place for both the game and the play record), or
    stay as it is with the play record kept separately? Settled in the Record model section.
*   Is `books.json` kept as the store for all books across chapters, or deleted? Settled in piece 1.

--------------------------------------------------------------------------------

## Technical Plan

### How the pieces fit together

```
 story/drafts/*.md  (the approved text, each entry with a fixed id)          story/staging/<chapter>.json
        |                                                                     (scenes, places, gates, lights: data)
        v                                                                                 |
 the story compiler  ---- checks: quoted, one speaker, fits the box, ids present and unique, no id lost ----+
        |                                    |                                                             |
        v                                    v                                                             |
 game-v2/data/story/<chapter>.json      the manifest (every id, a readable label, its draft file, when it can happen)
        |                                    |
        v                                    |
 the game: loads every chapter pack;         |
 the runner logs each id it shows  -----> the play log (in the browser, and sent to the serving machine)
                                             |
                                             v
                                the play report: what was never seen, how to reach it
```

### The record model (shared by every piece)

**Kinds of content.** Everything in a draft is one of six kinds:

| Kind | What it is | Today's drafts that become it |
|---|---|---|
| **thing** | something on a map Rowan can look at or use: a sign, a shelf, the well, a keepsake, a chest | signs, scenery, looks, library, the thing half of observations and keepsakes |
| **person** | someone Rowan talks to: greetings, replies, and what each reply says, under conditions | talks, follow-ups, the talk half of observations |
| **trigger** | something that happens when a condition is met: a tip, a scene start, a chapter cover | tips, the Prologue's events |
| **book** | a title and chapters of paragraphs, with pictures | BOOK-*.md |
| **item** | something that goes in the bag: story, characteristics, special features, icon | items.json, the item half of keepsakes |
| **scene** | a scripted sequence: fades, moves, lines, choices | the Prologue's scenes |

A seventh thing is not a kind but a link: **attach to `<id>`** adds to an entry of another kind by its id (Rowan's thought on a
person's line, a follow-up reply on a person's talk), never by matching its text. That replaces today's patches that find their
target by its wording.

**Fixed ids.** Every entry gets an id, written in the draft, short and readable: `hollis.tale`, `well`, `book2.ch7`. The compiler
gives a new entry its id the first time it compiles and writes it back into the draft; after that it refuses a draft with an entry
that has no id or an id used twice. Pages inside one entry are numbered from the entry (`hollis.tale#p3`); only those may shift.
Words never make an id: rewording a line keeps its id, so saves and the play record stay valid.

**Renaming.** If an id must change, the draft says `- was: <old id>`. The compiler compares each build with the last one and refuses
to drop an id that a save could hold unless a `was:` explains it; the game's save upgrade uses the same `was:` list to move old saves
onto the new id.

**Two meanings kept apart.** "Asked once" is about the story: once you have asked Pella about the bar, the reply goes, wherever it
appears. "Seen" is about the play record: which copy you actually saw. The same reply placed in two talks keeps one story id and gets
one occurrence id per place.

**What "seen" means**, one rule per kind, matching what the game already does:

| Kind | Seen when |
|---|---|
| a line, a greeting, a thought | it is shown in the box |
| a reply | it is chosen |
| a long reply or tale (several pages) | its last page is turned (as Hollis's tale today) |
| a book chapter | its last page is turned; each page is also recorded |
| a thing | it is used (A pressed on it) |
| a trigger, a scene | it starts |
| a fight | it ends (won, fled or lost, recorded) |
| an item | it enters the bag; its card opened is recorded too |

**The manifest.** Each build writes `game-v2/data/story/manifest.json`: every id, its kind, a readable label ("Old Hollis ›
Tell me the story again? › page 3"), its draft file and section, its status (draft / to review / approved) and the condition under
which it can happen, in plain words ("after the tale", "the storm night only").

### Piece 1. Books from the drafts only

*   **Depends on:** nothing.
*   **Changes:** the compiler reads chapters and paragraphs straight from `story/drafts/BOOK-*.md` (books 4 to 8 move out of
    `story/BOOKS.md` into a draft each). The story sheet's copy of the books goes. The quote, speaker and width checks run on the
    drafts as before. `books.json` is kept as the one store of all books across chapters (the reader loads it), as decided in D3.
*   **Gate:** the game's book text comes out unchanged, byte for byte, before and after; the compiler tests pass; the reader shows
    every book.
*   **Cards:** one small engine card if the reader moves to `books.json`; otherwise compiler only.
*   **Approval:** pending.

### Piece 2. Fixed ids and the save upgrade

*   **Depends on:** piece 1 (books get their ids in their drafts).
*   **Changes:** the compiler writes ids into the drafts and the sheet on first build and checks them after; reply, keepsake and
    flag ids made from words are replaced by written ids; a `was:` list maps every old id that a save can hold. The game's save goes
    to version 3: an upgrade step moves old ids to new ones and replaces the per-person line counters with "seen" by id.
*   **Gate:** a fixture save from late in the Prologue (the morning, replies asked, keepsakes found, the tale heard) loads with
    nothing dropped and hides the same replies and things as before; a version 1 save still upgrades; no id a save can hold is lost.
*   **Cards:** two engine cards (the save upgrade in `core/store.js`; "seen" by id in `core/state.js`), plus compiler work.
*   **Approval:** pending.

### Piece 3. Tidy the compiler, with tests that pin its output

*   **Depends on:** piece 2.
*   **Changes:** the compiler's one long build step becomes three stages: one reader for all drafts (it returns entries with their
    id, fields, lines and file:line), one builder per kind, and a separate link stage for "attach to". Behaviour does not change.
    Golden tests per draft kind (this draft in, this data out) are written first.
*   **Gate:** the Prologue's data comes out byte-identical before and after.
*   **Cards:** none (compiler only).
*   **Approval:** pending.

### Piece 4. The chapter's setup moves into data, and the formats merge

*   **Depends on:** piece 3.
*   **Changes:** the Python block that sets up the Prologue moves into `story/staging/P.json`, one part at a time (scenes, places,
    gates, lights, shelves, spots). A thing's spot is written in its own entry (`well @ brindlemere#well`), so the separate spot lists
    go. The draft kinds merge into the six kinds above; each draft keeps its header (the author's words, its status, how it works,
    open points), is arranged by place or person, and gets a `status:` per entry. The compiler accepts any chapter, not only the
    Prologue.
*   **Gate:** byte-identical output after each part moves; then the old readers are deleted.
*   **Cards:** none (compiler only).
*   **Approval:** pending.

### Piece 5. The hand-over between chapters

*   **Depends on:** piece 2 (ids), and can run beside pieces 3 and 4.
*   **Changes:** the game loads every chapter pack listed in `game.json`, and quests, flags and items are checked against all of
    them together, so nothing in a save is dropped for belonging to another chapter. The Restless Crypt moves from the Prologue's
    pack into Chapter 1's (D2).
*   **Gate:** a save made at the end of the Prologue loads with a stub Chapter 1 pack present and The Restless Crypt still active.
*   **Cards:** two or three engine cards (`core/content.js` loading, `core/store.js` checking against all packs, the chapter change in
    the runner).
*   **Approval:** pending.

### Piece 6. The manifest and the first "not played" report

*   **Depends on:** piece 2.
*   **Changes:** the compiler writes the manifest. A tool, `tools/playlog/report.py`, compares a save (what it holds: things used,
    replies asked, flags, "seen") with the manifest and writes the report: a short list for the chat, grouped by place and person
    with counts ("Keepsakes 5/8"), and a review page with every entry's label, how to reach it, its draft and its status. The save
    lives in the Mac mini's browser, so the game's Save also sends a copy of the save to the serving machine; the small server
    (`tools/playlog/serve.py`) therefore arrives here, not in piece 8.
*   **Gate:** on the fixture save, the report lists exactly the entries the fixture has not seen.
*   **Cards:** one engine card (Save also sends the save to the server).
*   **Approval:** pending.

### Piece 7. Screen parts, then item card v3 and the chest loot screen

*   **Depends on:** nothing for the parts; piece 4 for the chest's contents as data.
*   **Changes:** new parts in `pages/parts.js`, one card each: a parchment panel, a headed text block that wraps and fits, a picture
    slot, a list where you take one or all, and two helpers to open and close a screen (today the closing step is copied about 14
    times). Then item card v3 (Story, Characteristics, Special features on ochre parchment, approved 28 Nov) and the chest loot
    screen (take one, take all), each built from the parts. A thing gets a `loot:` field for what is inside it.
*   **Gate:** each part's step test; the new item card matches the approved mockup; the chest gives exactly its loot.
*   **Cards:** about seven engine cards, one part or screen each.
*   **Approval:** pending.

### Piece 8. The live play log and the full report (conditional)

*   **Built only if** the first save-based report (piece 6) leaves gaps the author cares about; he decides after seeing it
    (the author, 28 Nov).
*   **Depends on:** pieces 2 and 6.
*   **Changes:** the runner records each id it shows, where it starts the step (not where it draws); the record is kept in its own
    browser slot (not the save, so it can never fill the save up) with a size limit; it is sent in batches to the serving machine,
    which runs the small server added in piece 6 (one more address that accepts the record). Each entry carries the play-through and a running number, so a batch sent twice is counted once; a batch is kept until
    the server confirms it (the server itself arrives in piece 6). The report then says, for each unseen entry, one of four things: still reachable; its moment has passed
    (the storm night); shut out by a choice you made; or unreachable on any path (a mistake to fix).
*   **Gate:** a scripted playthrough produces a log whose report matches what the script did; a batch sent twice is counted once.
*   **Cards:** two or three engine cards (the runner hook, the browser slot and sending).
*   **Approval:** pending.

### Decisions for the author

Decided 28 Nov by the author: option 1 on all three ("Approve with the recommendations").

**D1. Where "asked once" and "used" live after the change.** Recommendation first.
1.  **One record by id (recommended).** The game's "already asked / already used / already seen" all become "seen by id"; the play
    record and the story read the same thing. Fewer flags (most of the 48 `looked-`, `got-`, `asked-` flags go). Costs: a bigger save
    upgrade in piece 2. Fails if: an id is renamed without `was:` (the compiler refuses that).
2.  **Keep today's records, add "seen" beside them.** Smaller change; the play record is separate. Costs: two records of nearly the
    same thing, and the 48 flags stay.

**D2. How chapters hand over.** Recommendation first.
1.  **Load every chapter's pack (recommended).** All packs are loaded at start; a save is checked against all of them. Simple, and a
    player can go back to Brindlemere in Chapter 3. Costs: start-up loads more data (small: the Prologue's pack is about 105 KB, its books 40 KB).
2.  **Load one chapter, carry state over by a rule.** Only the current pack is loaded; quests and flags named as "carried" survive
    the change. Less to load. Costs: every carried item must be listed; going back to an earlier map needs that chapter's pack again.

**D3. `books.json`.** Recommendation first.
1.  **Keep it as the store of all books (recommended).** Books are shared across chapters (Rowan's house shelf is there in every
    chapter); the reader loads it. One small engine card.
2.  **Delete it.** Books stay inside each chapter's pack. No card. Costs: a book shelved in two chapters is copied into both.

--------------------------------------------------------------------------------

## Alternatives Considered

**Adopt ink or Yarn Spinner for dialogue.** Both are mature narrative tools that already give every line an id (Yarn) or count visits
(ink). Rejected: neither knows our checks (a line must be quoted from an approved draft, said by one speaker, and fit its box), so we
would rebuild them on top; ink's branching model fights the rules we already have ("looking unlocks a talk", "a reply is asked once");
and they would replace a runner the local model built and that passes 55 game tests. We take their two ideas instead: ids written next
to the line, and counts of what was seen.

**Use articy:draft (Disco Elysium's tool) as the source of truth.** A full writing database with ids and export. Rejected: a paid
desktop tool for a team where Claude writes and the author approves in chat and review pages; the drafts in markdown already work for
both, and the compiler's checks would have to be rebuilt against its export.

**Track "seen" with flags only.** Rejected: flags are story state; recording every line, page and reply as a flag would put thousands
of entries into the save that nothing in the story reads, and the save has a size limit. The log is kept apart from the save.

**Make ids from a hash of the text.** Stable while the text is stable, with no ids to write. Rejected: every typo fix changes the id,
which is the same fault as today's ids made from words.

**A general screen interpreter (screens described entirely by data).** Rejected: what remains in each screen is behaviour (buying,
wearing, taking), which would need a small language of its own, written in small cards by the local model; past cards of that size
needed several retries. We add the missing drawing parts instead and build each new screen from them.

**Merge only the look-at drafts now and the rest when Chapter 1's drafts arrive.** Cheaper now, and it avoids designing formats
before seeing Chapter 1's needs. Rejected as the plan, kept as a fallback: the author's goal is that Chapter 1 is data only, and
leaving the other formats means new compiler code during Chapter 1. If piece 4 runs long, the look-at kinds go first and the rest
follow in the same piece.

**Send the play log to a cloud service.** Rejected: nothing about play needs to leave the private network, and a small server on the
machine that already serves the game is enough.

**Keep the play log inside the save.** One place for everything. Rejected: the browser gives the save about 5 MB, a failed save is
silent, and a long playthrough's log would one day stop saves. The log gets its own slot with a size limit.

--------------------------------------------------------------------------------

## Detailed Implementation

Every file this design touches, by piece, with what changes and why. "Card" means engine code written by the local model through a
card in `sprints/cards/<folder>/` (an instruction file and a step test that runs the real game); everything else is Claude's.

### Shared, before piece 1

*   `docs/design-records/systems-before-ch1.md`: the design record; each piece's approval is noted here as it lands.
*   `sprints/cards/*/chunk-*.md`, `chunks.json` (new cards only): test paths are written as `plans/<folder>/tests/...`, which is
    where the build folder copies them; the reviewers flagged this as confusing, so new cards say so in one line. No old card changes.

### Piece 1. Books from the drafts only

*   `story/drafts/BOOK-4-night-watch.md` … `BOOK-8-brindlemere-rolls.md` (new): books 4 to 8 move out of `story/BOOKS.md`, one draft
    per book, with the header the other book drafts have (the author's words, status, how it works). Why: one source per book.
*   `story/BOOKS.md`: keeps only the list of books and where each lives (shelf, chapter); its text moves to the drafts. Why: no second
    copy.
*   `tools/story/compile.py` (the books part): reads chapters, paragraphs and pictures from each `BOOK-*.md` instead of the sheet.
    Why: the drafts become the source.
*   `story/sheets/P.json`: the `books.list` copy goes; `quotable` lists the book drafts only. Why: no second copy.
*   `tools/story/emit_engine.py`: books are written to `game-v2/data/books.json` only, no longer into the pack's `texts`. Why: one
    store of all books (D3).
*   `game-v2/pages/reader.js` (card): reads books from `engine.content.books` (loaded from `books.json`) instead of the pack's
    `texts`. `game-v2/core/content.js` (same card): loads `data/books.json`. Why: D3.
*   `tools/story/tests/test_emit_engine.py`: the book tests (today lines 374-480) read the new shape. Why: they pin the old one.
*   Gate: a test compares every book's text in the game before and after: identical.

### Piece 2. Fixed ids and the save upgrade

*   `tools/story/ids.py` (new): mints a short id for an entry that has none, writes it back into the draft (`- id: hollis.tale` under
    the entry's heading, or an `"id"` key in the sheet), and checks: none missing, none repeated, none lost since the last build unless
    a `- was:` line names it. The last build's ids are kept in `story/ids.lock.json` (new, committed). Why: ids are written once and
    never made from words.
*   `tools/story/emit_engine.py`: every reply, thing, talk, trigger, fight, book chapter and item takes its written id; the ids made
    from words (replies today are `person.words.condition`, keepsakes `ks-<name>`, flags `asked-<heading>`) go; a reply placed in two
    talks keeps one story id and gets one occurrence id per place. Why: B3 of the brief.
*   `story/drafts/*.md`, `story/sheets/P.json`: gain their ids on the first build after this piece (written by the tool; reviewed as
    one diff). Why: ids live in the source.
*   `story/ids-was.json` (new, generated): every old id a save can hold and the new id it becomes. Why: feeds the save upgrade.
*   `game-v2/core/store.js` (card): `SAVE_VERSION` 3; an upgrade step that renames old ids by `ids-was.json`, folds the `asked`
    default into the upgrades, and turns the per-person line counters (`seen.lines`) into "seen" by id. Why: no lost progress.
*   `game-v2/core/state.js` (card): one "seen" record by id (D1): `seen:<id>` and `asked:<id>` conditions read it; the 48 generated
    flags (`looked-*`, `got-*`, `asked-*`) become `seen:<id>`. `game-v2/core/cond.js` (same card): understands `seen:<id>`.
    Why: D1, one record.
*   `story/flags.json`: the generated flags leave it (they are now `seen:<id>`); hand-written story flags stay. Why: D1.
*   `game-v2/data/game.json`: `save: 3`.
*   `tests/fixtures/save-late-prologue.json`, `tests/fixtures/save-v1.json` (new): a save from the morning with replies asked,
    keepsakes found and the tale heard; and an old version 1 save. Why: the gate.
*   `tests/lib/v2play.mjs`: stops re-implementing the game's conditions and imports `core/story.js` and `core/cond.js`. Why: it would
    drift from the game with every shape change.
*   `tests/lib/harness.mjs` (around line 270), `game-v2/test/review/_game.mjs` (around line 28): quiet the tips by their new ids.
*   Gate: the late-Prologue save loads with nothing dropped and hides the same replies and things; the v1 save upgrades; `ids.py`
    reports no lost id.

### Piece 3. Tidy the compiler

*   `tools/story/tests/golden/` (new): for each draft kind, a small draft in and the data it must produce. Written before the change.
*   `tools/story/drafts.py` (new): one reader for every draft file: returns entries with id, kind, fields, lines and file:line.
*   `tools/story/build/` (new, one file per kind: `things.py`, `people.py`, `triggers.py`, `books.py`, `items.py`, `scenes.py`):
    builds each kind's data from its entries.
*   `tools/story/link.py` (new): the "attach to `<id>`" step, after all kinds are built.
*   `tools/story/emit_engine.py`: the 240-line build step becomes: read, build per kind, link, check; the seven old readers stay until
    piece 4 replaces them one by one. A missing draft file is an error everywhere (today one reader crashes).
*   Gate: `game-v2/data/story/P.json` and `books.json` byte-identical before and after (the check step-790 already makes).

### Piece 4. The chapter's setup into data, and the formats merge

*   `story/staging/P.json` (new): the Prologue's scenes, events, places, finds, defeats, gates, spans, lights, shelves and item icons,
    moved out of `STAGING` in `emit_engine.py`, one part per step, output byte-identical after each.
*   `story/drafts/` reorganised by place and person (`places/brindlemere.md`, `places/rowan-house.md`, `people/orwyn.md`,
    `triggers/tips.md` …): each entry has its kind, id, spot (`@ brindlemere#well`), status and lines; each file keeps the author's
    header. The old files (SCENERY, OBSERVATIONS, KEEPSAKES, TIPS, TALKS, ROWAN-VOICE, ORWYN-HOUSE, MAREN-COTTAGE) are replaced; the
    author's approval notes move with their entries.
*   `story/GLOSSARY.md` (new): one meaning each for reply, answer, line, page, once, seen. Why: these are used loosely today.
*   `tools/story/emit_engine.py`: `STAGING` and the seven old readers are deleted; the chapter is a parameter, not always `P`; the
    `known_gaps` and assumption notes move to `story/staging/P.notes.md`.
*   `game-v2/test/review/r47-maren-cottage-real.mjs`, `r48-village-things-real.mjs`, `r51-library-real.mjs`, `r15-tiled-content.mjs`,
    and the tests of cards `v2-signs` (step 811) and `v2-replies-once` (step 824): they pin positions and exact bytes of today's output;
    they move to ids. Why: M8 of the brief.
*   Gate: byte-identical output while parts move; after the merge, one reviewed diff of the output (ids only, no text change), and the
    full game suite and Prologue playthrough green.

### Piece 5. The hand-over between chapters

*   `game-v2/core/content.js` (card): loads every pack listed in `game.json` `packs` and merges their quests, things, talks and
    triggers by id (an id in two packs is an error).
*   `game-v2/core/store.js` (card): checks a loaded save against all packs together, so nothing is dropped for belonging to another
    chapter.
*   `game-v2/systems/runner.js` or `main.js` (card): the step that starts a chapter (its cover, its map) works for any chapter.
*   `game-v2/data/game.json`: `packs: ["P", "C1"]`.
*   `story/staging/C1.json`, `game-v2/data/story/C1.json` (new, a stub): Chapter 1's pack with The Restless Crypt, moved from P.
*   Gate: the late-Prologue fixture save loads with C1 present and The Restless Crypt active; the Prologue playthrough is green.

### Piece 6. The manifest and the first report

*   `tools/story/manifest.py` (new): writes `game-v2/data/story/manifest.json` from the compiler's walk over everything the player
    can read (today `player_strings()` in `emit_engine.py`): id, kind, label, draft file and section, status, condition in words.
*   `tools/story/conds.py`: a function that writes a condition in plain words ("after the tale", "the storm night only").
*   `tools/playlog/serve.py` (new): serves the game folder as today and accepts `POST /save-copy` (the latest save, kept as
    `tools/playlog/saves/latest.json`); refuses bodies over a limit. It replaces today's `python3 -m http.server` command.
*   `game-v2/pages/menu.js` (card): Save also sends the save to `/save-copy`; a failed send changes nothing in the game.
*   `tools/playlog/report.py` (new): reads `saves/latest.json` and the manifest; writes a short list for the chat and
    `board/designs/play-report/index.html`, grouped by place and person with counts.
*   Gate: on the fixture save, the report lists exactly what the fixture has not seen.

### Piece 7. Screen parts, item card v3, the chest

*   `game-v2/pages/parts.js` (one card per part): `parchment` (the ochre panel), `textBlock` (a red heading with its rule and wrapped
    text, fitted), `picture` (an image scaled to a slot), `takeList` (a list where A takes one and a key takes all), and
    `openScreen` / `closeScreen` (push the mode and hide the HUD; pop it and let the walk show the HUD).
*   `game-v2/data/layouts.json`: the geometry and colours of each part and of the two screens (from the approved mockup,
    `board/designs/item-card-v2/`).
*   `game-v2/pages/itemcard.js` (card): rebuilt from the parts: Story, Characteristics, Special features; no price; no Rowan line.
*   `game-v2/pages/loot.js` (new, card): the chest screen from the parts.
*   `game-v2/data/items.json`, `game-v2/data/srd/items.json` and the item drafts: each item's story (the world's voice) and special
    features; its characteristics come from the D&D data. Text drafted for the author's approval.
*   `game-v2/assets/items/` (new): a painted icon per item (Retro Diffusion), with a PROVENANCE row.
*   Thing entries gain `loot:`; the compiler checks every looted item exists.
*   Gate: each part's step test; item card v3 matches the mockup in a screenshot test; the father's chest gives exactly its loot.

### Piece 8. The live play log and the full report (conditional, see the plan)

*   `game-v2/systems/runner.js` (card): records each id where its step starts (a line, a reply chosen, a page turned, a thing used,
    a trigger, a fight's end) into `engine.playlog`.
*   `game-v2/core/playlog.js` (new, card): keeps the record in its own browser slot (`cinderking.playlog`, with a size limit), sends
    batches to `/playlog` with the play-through id and a running number, and keeps a batch until the server confirms it; off unless
    `game.json` turns it on.
*   `tools/playlog/serve.py`: also accepts `POST /playlog`, appending to
    `tools/playlog/logs/<play-through>.jsonl`; refuses bodies over a limit.
*   `tools/playlog/report.py`: reads the log as well as the save; the four outcomes (still reachable, moment passed, shut out by a
    choice, unreachable).
*   Gate: a scripted playthrough's report matches what the script did; a batch sent twice is counted once; with the server down, the
    game plays on and sends later.

### Records, every piece

*   `PROVENANCE.md`: a row for every text or art change.
*   `board/board.json` (through `board/card.py`): one card per piece, with its approval.
*   The project's `MEMORY.md` and `logs/`: lessons and session notes.
