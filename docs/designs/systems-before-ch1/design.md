# Systems before Chapter 1

*   **Author:** Claude, for the author (Carlos)
*   **Status:** Approved 29 Nov (the author: "approved"), after the five-stage review
*   **Date:** 2026-11-29
*   **Brief:** [concepts_brief.md](./concepts_brief.md). **Review:** [consolidated_review_report.md](./consolidated_review_report.md)

--------------------------------------------------------------------------------

## Overview

The Prologue is nearly finished. Before Chapter 1 starts, the game's machinery should be finished too, so that every later chapter
is only new data: maps, people, lines, books, items, quests and fights, written by Claude and approved by the author, with no new
program code unless a chapter brings a genuinely new kind of play.

Alongside that, the game keeps a **record of what was played**, so that after a test session Claude can tell the author what he has
not seen yet ("you did not read Book 6, or ask Orwyn about the Hollowhorn Hills").

The work is seven pieces, approved one at a time, and a final test that proves the first goal. The new item card and the chest screen
run on their own track beside it.

## The Problem

**What is wrong today.** The engine itself is in good shape: it knows nothing about the story except the hero's name, and the
Prologue's people, things, talks, books, quests and fights are all data. The trouble is in the story compiler (the tool that turns the
approved drafts into the game's data, `tools/story/`) and in how the game loads chapters.

1.  **The Prologue's setup lives in program code.** A large Python block in the compiler (`STAGING`) holds the Prologue's scenes,
    places, gates, lights, shelves, the position of every spot, and two lines the player reads. The compiler refuses any chapter but
    the Prologue.
2.  **Quests, people and covers come from an old build outside the repository.** For each quest the compiler reads its name, its
    steps, who gives each step, its rewards and quest items, and it reads the lists of people and covers, from the old game's build
    folder (`~/Work/localAI/.../CK96A`). Chapter 1 has no such build, so a Chapter 1 quest or person would need code.
3.  **Sounds, overlays and the script's commands are lists written into the compiler.** A new sound in Chapter 1 means a compiler edit.
4.  **Some drafts change other entries by matching their words.** Rowan's thoughts, "mark" and "reword" find their target by its
    text, so rewording a line can quietly undo another change (Rowan's face drops off a line). Two kinds of id are also made from
    words, follow-up replies and keepsakes, so a typo fix changes an id an old save holds.
5.  **The game loads one chapter.** It reads only the first story pack, and a save that mentions a quest the pack does not declare
    loses it on load.
6.  **Book text is kept in several copies**, one of them (`books.json`) written but never read by the game.
7.  **Nothing records most of what was played.** The game records only things and triggers that happen once, some replies and the
    chapter cover. A plain reply, a book chapter or a fight leaves no trace a report could read.

**What we propose.** Move the setup, the quests and the lists out of Python and the old build into the chapter's data; give the two
word-made ids fixed ids and replace text matching with links by id; let the game load every chapter; keep each book in one draft; and
record, in the save, a short list of what was seen, so a tool can report what was not.

## Goals

*   **Chapter 1 is data only.** Measure: the final gate, a throwaway Chapter 1 scene with a new spot, a new person, a talk, a quest, a
    trigger and a new sound, compiles and plays with no change to the compiler's or the engine's code.
*   **One source per text.** Every line the player reads lives in exactly one file the author approves: a draft, the chapter's sheet
    or its script. Measure: the compiler reads only those; no generated or copied file is edited by hand; no player text in Python.
*   **Fixed ids for what a save holds.** Rewording a line never changes an id a save holds. Measure: the build refuses a missing or
    repeated id, or one that disappeared since the last build without a `- was:` line.
*   **No lost progress.** Measure: a fixture save from late in the Prologue loads after every piece with nothing dropped, the same
    things hidden and the same replies already asked.
*   **Chapters hand over.** Measure: with a stub Chapter 1 present, the late-Prologue save loads with The Restless Crypt still active,
    and no Chapter 1 trigger or talk fires during the Prologue.
*   **A play report.** Measure: after a session, from the author's save, a short list grouped by place and person of what he has not
    seen (things, replies, triggers, book chapters, fights), each with its condition in plain words; and a page with the detail.

## Non-Goals

*   **Adopting ink, Yarn or articy.** They would lose our checks (quoted from an approved draft, one speaker per line, fits the box)
    and replace a runner that works. We borrow their ideas (ids written by the line, counts of what was seen).
*   **A general "screens described by data" interpreter.** What is left in each screen is behaviour (buy, wear, take).
*   **Working out every path through the story.** The report says "seen" or "never seen", with the conditions in words. Saying
    whether an unseen entry can still be reached, or was shut out by a choice, is a later design.
*   **Recording every line and page.** The save records whole entries (a reply, a thing, a book chapter). A line-by-line log is
    piece 7, built only if the first report leaves gaps the author cares about.
*   **Anything online.** The save copy goes only to this machine, on the private network.
*   **Re-filing the approved Prologue drafts** by place and person. Only if the author asks.
*   **Save version 3.** Not needed now; it comes when an id a save holds must be renamed.
*   **Chapter 1 content, maps, the help popup, the old game (game-v1)**, and changes to how the author approves drafts.

--------------------------------------------------------------------------------

## Technical Plan

### How the pieces fit together

```
 story/drafts/*.md            story/sheets/<ch>.json            story/<CHAPTER>-SCRIPT.md
 (things, people, books,      (the sheet: greetings, replies,   (the scenes' lines)
  tips; each entry an id)      and sheet 3: the chapter setup)
            \                          |                          /
             +------------- the story compiler -----------------+
             |  checks: quoted from an approved file, one speaker, fits the box, ids present, unique, none lost
             v                                                    v
 game-v2/data/story/<ch>.json  (one pack per chapter)    game-v2/data/story/manifest.json (committed: every id, its label,
             |                                            file, condition in words)
             v                                                    |
 the game loads every pack, merged; records seen ids in the save  |
             |  Save also sends a copy                            |
             v                                                    v
 tools/playlog/saves/latest.json  ------------------------->  tools/playlog/report.py: what was never seen
```

### Words used here

*   **Pack:** one chapter's compiled data, `game-v2/data/story/<chapter>.json`. **Sheet:** a chapter's hand-written story file,
    `story/sheets/<chapter>.json`. **Sheet 3:** its third part, the chapter setup, planned in `docs/designs/engine-v2/DESIGN.md`.
*   **Draft:** an approved Markdown file in `story/drafts/`. **Entry:** one `## ` section of a draft, with an id.
*   **Spot:** a named point on a map (`brindlemere#well`). **Card:** a small engine change written by the local model, with a step test
    that runs the real game. **Golden test:** a small draft in, the exact data it must produce out.
*   **Reply:** what Rowan can choose to say. **Line:** one box of text. **Page:** one screen of a book or a long talk.
*   **Seen:** an entry the save records as experienced (table below). **Once:** an entry that, after it is seen, gives way to the next
    one whose condition holds (or vanishes if none).
*   **This machine** serves the game; the author plays it on **the Mac mini**, with a controller.

### The record model

**Kinds.** Everything the compiler reads is one of these, each becoming one part of the pack:

| Kind | Where it is written | Becomes in the pack |
|---|---|---|
| thing | drafts (signs, scenery, looks, library, observations, keepsakes) | `things` |
| person, reply | the sheet (greetings, replies), drafts (talks, follow-ups) | `talks` |
| trigger | drafts (tips), sheet 3 (events) | `triggers` |
| scene | the script (lines), sheet 3 (staging) | `scenes` |
| quest | sheet 3 (new: moved from the old build) | `quests` |
| place, gate, light, shelf | sheet 3 | `places`, `gates`, `lights`, `shelves` |
| book | `story/drafts/BOOK-<n>-<name>.md` | `texts` |
| item | `game-v2/data/items.json`, keepsakes | `items` |
| fight | sheet 3 (encounters) | `encounters` |

**Links by id.** An entry that adds to another (Rowan's thought on a person's line, a follow-up on a talk, a mark on a reply) says
`- attach: <id>`, never quotes the other's words.

**Ids.** Lower-case letters, digits, `-` and `.`; written in the source, never made from words. Today's ids stay as they are: things
and tips already have them (`## well`), sheet replies already have them, keepsakes keep `ks-<name>` (the maps use it as the spot name).
Pages within one entry are `<id>#p<n>` and may shift. The compiler only checks ids; it never writes into a draft. A separate command,
`python3 tools/story/ids.py mint`, gives ids to new entries, and the author sees its result as one diff.

**Renames.** The committed manifest is the record of the last build. A build fails if an id in it has disappeared, unless the new entry
says `- was: <old id>`. When the first such rename touches an id a save holds, save version 3 arrives with it (see Risks).

**What "seen" means and where it is kept.** The save already holds `used` (things and triggers that happened once) and `asked` (replies
that hide once asked); story conditions read these, and they stay as they are. A new list, `seen.ids`, inside the save's existing
`seen` entry, records everything the report needs. **No condition reads it**, and an old save without it starts with an empty list.

| Kind | Seen when | Recorded as |
|---|---|---|
| thing | A pressed on it and it speaks | `<thing id>` |
| reply | chosen (any reply, once or not) | `<reply id>` |
| trigger, scene | it starts | `<trigger id>` |
| book chapter | its last page is turned | `book:<book id>.<chapter n>` |
| fight | it ends (won, fled or lost) | `fight:<encounter id>` |

Each id is recorded once, so the list grows with the content (the whole Prologue is a few hundred ids, under 10 KB), not with play
time. The per-person line counter (`seen.lines`) is not a record of what was seen: it picks which line a person says next, and stays.

### Piece 1. Books from their drafts

*   **Depends on:** nothing.
*   **Changes:** books 3 to 8 move out of `story/BOOKS.md` into a draft each, like books 1 and 2. The compiler reads every book from its
    draft (grammar in the appendix); the sheet's copy (`books.list`) goes. Books stay in the pack's `texts`. `books.json` is deleted
    (D3). A book whose draft is not marked approved does not build.
*   **Gate:** every book's text in the pack is identical before and after; the reader shows every book.
*   **Cards:** none.
*   **Approval:** pending.

### Piece 2. Fixed ids and links by id

*   **Depends on:** nothing; best after piece 1.
*   **Changes:** today's follow-up reply ids and keepsake ids are written, exactly as they are, as `- id:` lines in `FOLLOW-UPS.md` and
    `KEEPSAKES.md`, so they no longer come from words. `mark`, `reword` and `thoughts` become `- attach: <id>`. The build writes a first
    `manifest.json` (id, kind, file, section) and checks ids against it. The compiler's condition reader accepts `.` in ids.
*   **Gate:** the pack is byte-identical before and after (the ids did not change); the fixture save loads with nothing dropped;
    rewording a follow-up reply in a scratch copy leaves its id unchanged.
*   **Cards:** none.
*   **Approval:** pending.

### Piece 3. The chapter's setup into data

*   **Depends on:** piece 2.
*   **Changes:** golden tests for each draft kind are written first. Then, one part at a time, each `STAGING` part moves into the
    sheet's setup (sheet 3), and the reader for the drafts that part feeds moves onto one shared drafts reader, with the pack
    byte-identical after every move. The quests, people, quest items and covers move out of the old build into sheet 3. The sounds,
    overlays and script commands are read from `game-v2/data/vocab.json`. Scenes link to script lines by id, not by number. The two
    player lines in `STAGING` move into a draft. The compiler accepts any chapter.
*   **Gate:** the Prologue's pack byte-identical after each move; the compiler runs with no old build present.
*   **Cards:** none.
*   **Approval:** pending.

### Piece 4. Chapters merge

*   **Depends on:** nothing for the cards (tested against a hand-written stub pack); piece 3 for a compiled Chapter 1.
*   **Changes:** the game loads every pack listed in `game.json` and merges them into the one `content.pack` the engine reads today:
    lists are joined, maps merged by id, and a repeated id is an error except a person's talks, which join. Every entry the compiler
    writes carries its chapter's condition (`chapter:<id>`), so a chapter's talks, triggers and places are live only in that chapter.
    The current chapter is a state value, set when a chapter's cover is shown; the Prologue's is `P`. The Restless Crypt stays in the
    Prologue's pack.
*   **Gate:** with the stub, the late-Prologue save loads with The Restless Crypt active; no stub trigger or talk fires in the Prologue;
    the Prologue playthrough is green.
*   **Cards:** two (`core/content.js`, the merge; `core/cond.js` and `core/state.js`, the current chapter).
*   **Approval:** pending.

### Piece 5. The play report

*   **Depends on:** piece 2 (the manifest).
*   **Changes:**
    *   **5a:** the game records seen ids at the five places in the table above.
    *   **5b:** `tools/playlog/report.py` compares a save's `seen.ids`, `used` and `asked` with the manifest and writes a short list for
        the chat and a review page, grouped by place and person, with counts ("Keepsakes 5/8") and each unseen entry's condition in
        plain words.
    *   **5c:** a small server (`tools/playlog/serve.py`) serves the game as today and keeps the last save sent to it; the game's Save
        also sends a copy there.
*   **Gate:** on the fixture save, the report lists exactly the manifest entries the fixture has not seen; a scripted playthrough that
    reads one book chapter shows it seen and the others unseen.
*   **Cards:** three (recording in `walk.js` and `triggers.js`; recording in `reader.js` and `battle.js`; the copy on Save in `menu.js`).
*   **Approval:** pending.

### Piece 6. Screen parts

*   **Depends on:** nothing.
*   **Changes:** two parts added to `pages/parts.js`: a text block (a heading with its rule, and wrapped, fitted text) and the open and
    close helpers (`openScreen`, `closeScreen`, from the existing `openPage`) that replace the closing step copied about 14 times. The
    parchment is a panel style in `layouts.json`; images and lists use the existing `icon`, `sprite` and `list`.
*   **Gate:** each part's step test; every page that closes shows the HUD again.
*   **Cards:** two.
*   **Approval:** pending.

### Piece 7. The live log (conditional)

*   **Built only if** the first report (piece 5) leaves gaps the author cares about; he decides after seeing it (28 Nov).
*   **Depends on:** piece 5.
*   **Changes:** every line said, page turned and card opened is logged with its id where it happens (talk, reader, item card), in a
    separate browser slot with a size limit, and sent in batches to the piece 5 server. The report adds lines and pages. It gets its
    own design first.
*   **Cards:** two or three.
*   **Approval:** pending.

### Final gate

A throwaway Chapter 1 scene (a new spot, a new person with a talk, a quest, a trigger and a new sound) is written as data only,
compiled, and played through by a test, with no code change. It is then deleted.

### Side track (not part of this design's approval)

Item card v3 (approved 28 Nov), the chest loot screen (take one, take all), item stories and painted icons, built from piece 6's parts
when they land.

### Decisions for the author

*   **D1. Where "seen" lives:** decided 28 Nov, revised 29 Nov after review ("Yes, apply all"): the story keeps today's `used` and
    `asked`; a separate `seen.ids` list, read by no condition, records what the report needs. No save version 3. (Refined after the
    last review stage: the book and fight records go in `seen.ids` rather than in `used`, so every reply is recorded too and story
    conditions are untouched.)
*   **D2. Chapters:** load every chapter's pack (decided 28 Nov).
*   **D3. `books.json`:** deleted; books stay in each pack (revised 29 Nov after review).

### Risks and mitigations

| Risk | How it is handled | Caught by |
|---|---|---|
| A piece changes the Prologue's data by mistake | Every compiler step keeps the pack byte-identical, except steps that say otherwise, which come with a reviewed diff | byte-identical gates, golden tests |
| Progress lost when an id changes | Ids never come from words; a missing id fails the build; when a save-held id must be renamed, save version 3 comes with a backup copy of the old save | the manifest check, the fixture save |
| The build edits the author's approved files | It never does; only `ids.py mint`, run on purpose, writes ids | review of the mint diff |
| Chapter 1 content leaks into the Prologue | Every entry carries its chapter's condition | piece 4 gate |
| The server accepts data from anyone | It listens only on the private network address the game is served on, and accepts only a save-sized body (256 KB) at one address | `serve.py` test |
| The report is stale | It reads the last save sent; the author saves before asking | the report shows the save's time |
| The save grows | `seen.ids` holds each id once, bounded by the content | a size check in the step test |
| Cards too big for the local model | Each card names one or two files and a step test | card review |
| Load size grows with chapters | Packs are about 100 KB; revisit past ten chapters | — |

--------------------------------------------------------------------------------

## Alternatives Considered

**Adopt ink or Yarn Spinner.** Both give every line an id (Yarn) or count visits (ink). Rejected: neither knows our checks (quoted from
an approved draft, one speaker, fits the box), ink's branching fights our "look unlocks a talk" and "asked once" rules, and they would
replace a runner that passes 55 game tests. We take their two ideas instead.

**Use articy:draft as the source.** Rejected: a paid desktop tool, while the drafts in Markdown already work for Claude and the author,
and the checks would have to be rebuilt against its export.

**One "seen" record for everything, replacing `used` and `asked`** (D1 as first decided). Rejected after review: recording every line
and page would grow the save without limit, the per-person line counter is not a "seen" record, and it needed save version 3.

**Track "seen" with flags.** Rejected: flags are story state; hundreds of them would sit in the save with nothing reading them.

**Make ids from a hash of the text.** Rejected: every typo fix changes the id.

**Mint ids into the drafts on every build.** Rejected after review: any build, including the tests, would rewrite approved files.

**A new setup file beside the sheet.** Rejected after review: the engine design already chose the sheet's third part, and two homes
for the setup break "one source".

**Keep `books.json` as a shared store.** Rejected after review: with every pack loaded, a book in one pack is readable everywhere.

**Merge every draft format and re-file the Prologue by place and person now.** Deferred: each kind moves onto the shared reader as its
setup moves (piece 3); re-filing approved drafts gains nothing for Chapter 1.

**A general screen interpreter.** Rejected: behaviour would need its own small language.

**Keep a line-by-line log inside the save.** Rejected (piece 7 uses its own slot); whole entries are kept in the save because they are
bounded by the content.

**A cloud service for the log.** Rejected: nothing needs to leave the private network.

--------------------------------------------------------------------------------

## Detailed Implementation

"Card" means engine code written by the local model through `sprints/cards/<folder>/`, with a step test that runs the real game. Every
other file is Claude's. Every text or art change gets a `PROVENANCE.md` row; each piece gets a board card with its approval.

### Before piece 1

*   `tests/fixtures/save-late-prologue.json` (new): made by a test script that plays the Prologue to the morning (replies asked,
    keepsakes found, the tale heard) and saves; checked in with the list of things it hides and replies it has asked, which every
    piece's gate compares against.
*   `tests/fixtures/check-fixture-save.mjs` (new): loads the fixture against the current pack in the headless game and compares.

### Piece 1

*   New drafts, one per book, with the header of books 1 and 2: `story/drafts/BOOK-3-hearth-book.md`,
    `BOOK-4-night-watch-of-highmarrow.md`, `BOOK-5-herbs-of-the-greenway.md`, `BOOK-6-charts-of-the-wreckers-coast.md`,
    `BOOK-7-grammar-of-the-dwarven-tongue.md`, `BOOK-8-brindlemere-rolls.md`.
*   `story/BOOKS.md` (modify): keeps only the list of books, where each is shelved, and which draft holds it.
*   `tools/story/compile.py` (modify, the books part): reads books from the drafts by the grammar in the appendix; refuses a book whose
    header is not approved.
*   `story/sheets/P.json` (modify): `books.list` goes; `quotable` lists the book drafts in place of BOOKS.md and keeps its other files.
*   `tools/story/emit_engine.py` (modify): stops writing `books.json`; `player_strings()` and `validate()` are unchanged (they read
    `texts`).
*   `game-v2/data/books.json` (delete). `game-v2/test/data-check.mjs` (modify): drops the check that `texts` equals `books.json`.
*   `sprints/cards/v2-book-reader/tests/step-790.mjs` (modify): compares `texts` against the previous pack instead of `books.json`.
*   `tools/story/tests/test_emit_engine.py` (modify): the book tests read the drafts.

### Piece 2

*   `story/drafts/FOLLOW-UPS.md`, `story/drafts/KEEPSAKES.md` (modify): an `- id:` line under each entry, with today's id.
*   `story/drafts/TALKS.md`, `story/drafts/ROWAN-VOICE.md` and the thoughts (modify): `- attach: <id>` in place of text matching.
*   `tools/story/emit_engine.py` (modify): follow-ups and keepsakes take the written id (a missing one is an error); `mark`, `reword`
    and `thoughts` resolve `attach` by id; writes `game-v2/data/story/manifest.json` and compares it with the committed one.
*   `tools/story/ids.py` (new): `check` (used by the build) and `mint` (gives ids to new entries, prints the diff).
*   `tools/story/conds.py` (modify): ids may contain `.`.
*   `tools/story/tests/test_ids.py` (new): missing, repeated, lost-without-`was`, and reworded-keeps-id cases.

### Piece 3

*   `tools/story/tests/golden/<kind>/` (new): for each draft kind, a small draft and its expected pack fragment.
*   `tools/story/drafts.py` (new): reads every draft into entries `{id, kind, fields, lines, file, line}`.
*   `story/sheets/P.json` (modify): a `staging` part (sheet 3) with one key per `STAGING` key (schema in the appendix), filled one key
    per step; `quests` gains each quest's name, steps, givers, rewards and items; `people` and `covers` lists.
*   `game-v2/data/vocab.json` (new): sounds, overlays, commands, conditions and triggers (today's `AUDIO`, `OVERLAYS`, `VOCAB_DEFAULT`).
*   `story/drafts/DOORS.md` (new): "Nobody home." and the thoughts lines, moved out of Python.
*   `tools/story/emit_engine.py` (modify): each step deletes one `STAGING` key and its reader; at the end `STAGING`, `ASSUMED` and the
    chapter check are gone and `known_gaps` comes from the sheet's `notes`; `context_for` reads people, items, covers and quests from
    the sheet, not the build.
*   `tools/story/compile.py` (modify): `--build` is no longer needed for `--emit engine`.
*   `game-v2/test/review/r15-*.mjs`, `r47-*.mjs`, `r48-*.mjs`, `r51-*.mjs`, `sprints/cards/v2-signs/tests/step-811.mjs`,
    `sprints/cards/v2-replies-once/tests/step-824.mjs` (modify, only where a step changes their data): find entries by id, not position.

### Piece 4

*   `game-v2/core/content.js` (card): loads every `{chapter, file}` in `game.json` `packs` and merges into `content.pack` (lists joined,
    maps by id; a repeated id other than a person's talks is an error, reported on load).
*   `game-v2/core/cond.js`, `game-v2/core/state.js` (card): a `chapter` state value (default `P`), set by the cover step in `main.js`;
    the condition `chapter:<id>`.
*   `tools/story/emit_engine.py` (modify): every talk, trigger and place entry gets `chapter:<id>` added to its condition.
*   `game-v2/data/story/C1.json` (new, a hand-written stub until piece 3): `{pack: 1, chapter: "C1", title, quests: [], things: [one],
    talks: {orwyn: [one]}, triggers: [one]}`, used by the step tests only.

### Piece 5

*   `game-v2/core/state.js`, `game-v2/systems/walk.js`, `game-v2/systems/triggers.js`, `game-v2/core/store.js` (card 5a-1):
    `markSeen(state, id)` adds to `state.seen.ids` once; called beside `markAsked` (any reply chosen), when a thing speaks, and beside
    `markUsed` in triggers; the save check allows `seen.ids` to be missing and treats it as `[]`.
*   `game-v2/pages/reader.js`, `game-v2/systems/battle.js` (card 5a-2): `book:<id>.<n>` when a chapter's last page is turned;
    `fight:<encounter id>` when a fight closes.
*   `tools/story/conds.py` (modify): `words(cond)` writes a condition in plain words ("after the tale", "the storm night only").
*   `tools/story/emit_engine.py` (modify): the manifest gains each entry's label, condition in words, place and chapter.
*   `tools/playlog/report.py` (new): `report.py [save.json]` (default `tools/playlog/saves/latest.json`) writes the chat summary and
    `board/designs/play-report/index.html`.
*   `tools/playlog/serve.py` (new): serves `game-v2/` as `python3 -m http.server` does; `POST /save-copy` with a body up to 256 KB writes
    `tools/playlog/saves/latest.json` and answers 204; anything else 404. Bound to the same private address and port as today.
*   `game-v2/pages/menu.js` (card 5c): after a successful Save, `fetch('/save-copy', {method: 'POST', body, keepalive: true})`; a failure
    changes nothing in the game.
*   `.gitignore` (modify): `tools/playlog/saves/`.

### Piece 6

*   `game-v2/pages/parts.js` (card 6-1): `textBlock(layout, heading, text)`: a red heading with its rule, text wrapped and fitted with
    `core/textfit.js`.
*   `game-v2/pages/parts.js`, `game-v2/pages/items.js` (card 6-2): `openScreen(engine, mode)` and `closeScreen(engine)`, moved from
    `items.js` `openPage`; the items page switched to them as the proof; the others when touched.
*   `game-v2/data/layouts.json` (modify): a `parchment` panel style (ground `#e3cf9f`, heading `#8a2a1c`, rule `#c0604a`).

### Piece 7

*   Its own design, if the author asks for it after the first report.

### Final gate

*   `tools/story/tests/chapter_gate/` (new, scratch): a sheet, a draft and a stub map for a one-scene Chapter 1; a test compiles it with
    the unchanged compiler and plays it in the headless game; deleted after it passes.

--------------------------------------------------------------------------------

## Appendix: formats

### Draft entry

```
## <id> @ <map>#<spot>          the heading: the id, and for a thing its spot
- kind: thing | reply | tip | …  only when the file holds more than one kind
- when: <condition>              optional
- status: draft | to review | approved
- attach: <id>                   optional: adds to another entry
- was: <old id>                  optional: a rename
> <a line the player reads>      one per box; "- say:" for a reply's words
```

Everything outside `>` lines and `- say:` values (the file header, notes, the `- ` fields) is never shown to the player and is not
checked as game text.

### Book draft

```
# <anything>                       the file's title line and the author's notes: never book text
- id: <book id>                    the fields, before the first chapter
- title: <the title the game shows>
- note: <the line under the title> optional
- status: approved <date> (<where>)  a book that is not approved does not build
## <n>. <chapter title>            chapters run 1, 2, 3 ...
![<picture id>](<path>)            optional, before the chapter's first paragraph (game-v2/assets/books/<id>.png)
<paragraph>                        one per block of lines between blank lines
```

Lines in *italics*, `---` and any other heading are notes, never book text (as built, 29 Nov: `tools/story/bookdraft.py`).

### Sheet 3 (`staging` in `story/sheets/<ch>.json`)

One key per part of today's `STAGING`, keeping its current shape, with these changes: a reference to a script scene is
`{"scene": "<scene id>", "lines": "<from id>..<to id>"}` (was `Ref(5, …)`); a quest start is `{"quest-on": "<quest id>"}` (was
`QuestOn(7)`); `quests` holds `{id, name, steps: [{kind, who, item, count}], rewards, items}`.

### Manifest (`game-v2/data/story/manifest.json`)

`{"build": <date>, "entries": [{"id", "kind", "label", "file", "section", "chapter", "place", "when", "when_words", "status"}]}`, sorted
by id and committed.
