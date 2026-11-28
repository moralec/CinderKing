# Systems before Chapter 1: concept brief (brainstorm)

Mode: BRAINSTORM. Six reviewers looked at this: design, codebase-details, zoom-out, comprehension, implementation-readiness and structural. Each one read the code. This brief removes the duplicates between them and sorts the findings by severity. I checked the most surprising claims against the code myself, and they are marked "(verified)".

## The answer in short

The four ideas are sound in principle, but the plan as stated would not deliver "Chapter 1 is data only". Two blockers sit outside it:

- the Chapter 1 content's staging is written in Python;
- the engine loads only one pack.

Ids come before everything else. The formats, saves, the play record, and "attach to" patches all depend on ids that are written in the source and never derived from text. Do not build the page kit as a data interpreter. Add a few parts to the `parts.js` that already exists. Do not adopt ink or Yarn. Borrow their id and visit-count ideas.

## Blockers

### B1. Chapter staging is Python code, not data
- **Lenses:** zoom-out, structural, design (verified)
- **Where:** `tools/story/emit_engine.py:67-220`
- **What:** `STAGING = {"P": {...}}` holds all of these: scenes as command lists, events, places, finds, defeats, gates, spans, lights, shelves, item icons, the spot maps (`at`) for every look-at file, and some text the player sees (`"Nobody home."` :129, the thoughts lines :156). At :320-322 the compiler stops for any chapter other than P. The module docstring (:10-14) and `docs/designs/engine-v2/DESIGN.md:526` already plan for "sheet 3" to take this over.
- **Why it matters:** Chapter 1 would need a second Python dict, so every sign, shelf or scene would be a compiler edit. Merging the formats alone covers only the draft-file pointers in STAGING. It leaves the wiring where it is.
- **Do:** state that "merged formats" and sheet 3 are the same plan. Move STAGING into a per-chapter data file (in the sheet, or `story/staging/<ch>.json`). Use the convention "the spot name is the thing id", or `## id @ map#spot`, so the `at` maps go away. Move `known_gaps` and `ASSUMED` (:180-262) out of the code at the same time, or list that as a later step.

### B2. The engine loads one pack, and a save loses quests that are not in it
- **Lens:** design (verified)
- **Where:** `game-v2/core/content.js:51-62` (only `game.packs[0]`); `game-v2/core/store.js:127-143` (drops any quest or note whose id is not in `content.pack.quests`)
- **What:** `the-restless-crypt` is a Chapter 1 quest declared in the P pack (`emit_engine.py:72`). Switch to a Chapter 1 pack, and loading a save quietly deletes live quest state.
- **Do:** design how one chapter hands over to the next before any format work. Either load several packs, or carry state over by a rule. Flags and quests become global, and `readSave` checks them against the union of all packs. This is engine work and needs cards. The doc should say so, not promise "no engine code for Chapter 1".

### B3. Ids are derived from text or position, so they are not stable
- **Lenses:** all six
- **Where:**
  - Reply ids are `pid.slug(say).slug(condition)` (`emit_engine.py:804-805`), e.g. `orwyn.tell-me-about-my-father.done-lost-things`.
  - Keepsake ids are `ks-<slug of name>` (~:1246).
  - Auto flags are `asked-<section heading>` (:921, :975).
  - The text paths are positional: `things.x.says[0].pages[i]` (:1255, :1312), `talks.pid.oid[i]` (:1115).
  - Most content has no id at all: greetings, pages, thing `says`, scene `say`, journal entries, encounters. A reply with no follow-up gets no id, only a warning (:793).
- **Why it matters:**
  - Rewording a reply changes its id. Old saves then show an answer the player has already asked (`state.asked`, `state.js:102-113`).
  - The play record loses its history after any typo fix.
  - Positions already go stale within one compile: `observations` inserts at `says[0]` (:1089) after `signs` has recorded `says[0]`.
- **Do:**
  - Write the ids into the source, as Yarn's `#line:` tags do. The compiler is the only thing that mints them. It writes a short id on first compile, and after that it fails on a missing or duplicate id.
  - Never derive an id from text. Reject content hashes too, because every typo fix would break them.
  - Use authored ids for anything saved or logged (thing, reply, section, book, item). Use positional sub-ids only for the pages inside one entry (`<id>#p3`).
  - Compare each compile with the previous manifest. Fail if an id disappears, unless the draft says `- was: <old-id>`. That line also feeds a save upgrade (`UPGRADES`, `store.js:84`).
  - Keep separate ids for **semantic** state (asked/once) and for **occurrence** (the play record). One reply is deep-copied into several talks under the same id (`emit_engine.py:979-982`; `pella-thrushcombe.bar` at `P.json:540` and `:669`). That is intended for "asked once", but a coverage tool cannot tell which copy was seen.

### B4. "Seen" and "exclusive" are not defined
- **Lenses:** comprehension, design, codebase-details, implementation-readiness
- **What:** the code already uses three meanings of "seen":
  - Hollis's tale counts only when its last page is turned; pressing B leaves without setting the flag (known_gaps, ~:202).
  - A reply counts once it is chosen.
  - An observation counts once the thought is shown, and its reward once it is collected.
  
  Most "unplayed" content is not ruled out by a choice. It belongs to a window that has closed: before oak-shield, the storm night, Maren in the morning, the gear tip while not armed. No data today records which entries rule each other out.
- **Do:**
  - Define "seen" for each kind of content, and match the flag the game already sets.
  - Report at least four outcomes:
    - still reachable;
    - window closed;
    - shut out by a choice made;
    - unreachable on any path (an authoring bug).
  - The manifest has to carry each entry's `when`, and the log has to record the flags and quests in force at that moment.
  - Version 1: report only "shown / never shown", with the conditions listed in plain words beside each entry. Leave the full reachability analysis for later.

## Major

### M1. The 10 formats do not reduce to 4 shapes. The real fault is patching by matching text
- **Lenses:** codebase-details, comprehension, design, zoom-out
- **What:** there are 7 parsers, not 10, and about 520 lines. `signs(key)` (:1277-1317) already serves signs, scenery, looks and library. There is also an 11th key, `thoughts`, which has no file and rewrites output afterwards. The outliers are patch operations, not entities:
  - follow-ups attach by (person, say, condition) (:789-790);
  - talks `mark` finds a reply by its text (:910-916);
  - voice `reword` finds a talk by its `when` (:609-614);
  - `before`/`thoughts` re-speak lines whose text is equal (:1132-1149), so editing a line quietly removes Rowan's face from it;
  - observations make a thing edit, a talk and two flags (:1083-1122);
  - keepsakes make an item and a thing;
  - tips `on: pickup` is not an engine trigger (`VOCAB_DEFAULT.triggers` is enter/wear/win/level/hurt). It appends a step to every `ks-*` thing (:1222-1231).
- **Do:** the shapes are thing, person, trigger, book, **item**, plus an **attach-to `<id>`** operation that links across kinds. Show where every existing section would land before the merge is approved. The merge comes after ids (B3) or together with them. Zoom-out's alternative is worth weighing: merge only the look-at files now (already one parser) and decide the rest once Chapter 1 drafts show what they need.

### M2. Restructure the emitter into stages before merging
- **Lens:** structural
- **Where:** `Emitter.emit()` at `emit_engine.py:420-662`, 240 lines
- **What:** the loaders are passes with side effects, and they run in a fixed hidden order. Signs must stay last (:515), observations look up things that signs made (:1076), tips find `ks-` things by prefix, and thoughts walk everything made before them (:1144). Each loader parses Markdown its own way. A missing file is an error for signs and observations, but a crash for tips (:1201).
- **Do:** as the first compiler deliverable, refactor with no change in behaviour:
  1. one drafts reader that returns typed records (id, fields, lines, source file:line);
  2. builders for each kind;
  3. a separate link stage for cross-record work;
  4. the gate: P.json and books.json come out byte-identical.
  
  After that, the merge only changes the reader's grammar.

### M3. One source per text: there are five copies, and books.json is dead output
- **Lenses:** codebase-details, design, structural, zoom-out, comprehension (verified)
- **What:** one book line appears in five places:
  - `story/BOOKS.md:14`
  - `story/drafts/BOOK-1-childs-history.md:23`
  - `story/sheets/P.json:1003` (`books.list`, from :990)
  - `game-v2/data/story/P.json:3039` (pack `texts`)
  - `game-v2/data/books.json:15`
  
  The sheet lists both BOOKS.md and the drafts as `quotable`. Books are parsed in `compile.py:308-332`, and the compiler never reads the BOOK-*.md drafts. The engine never loads `books.json`: `reader.js:9` reads `content.pack.texts`, and `content.js:79-95` has no books.
- **Do:**
  - Make the BOOK-*.md drafts the only source. The compiler reads chapters and paragraphs from them, and the sheet's `books.list` goes.
  - Name the file that wins. The quote check, the one-speaker check and the width check must still apply to it, and the "approved" stamp moves with it.
  - Choose one output: either keep books.json as the store for all books and load it, which suits several packs (B2), or delete it.
  - Rewrite `test_emit_engine.py:374-480` to the new shape.
  
  This is the smallest piece that can be approved on its own, and it needs no Qwen card.

### M4. The page kit: build parts, not an interpreter
- **Lenses:** zoom-out, design, codebase-details, implementation-readiness, comprehension
- **What:**
  - A kit already exists. `pages/parts.js` (292 lines) has group, panel, label, bar, icon, portrait, sprite and list, with 49 call sites. `data/layouts.json` already keeps each screen's geometry as data.
  - The six pages named come to 1,636 lines, not about 2,300. What is left in them is behaviour (buy/sell, wear, paging). A declarative page would have to encode that as a mini-language, written by a 35B model through small cards.
  - `sprints/queue.json` shows the retries this kind of work brings (CK148 tried three times at :286-338; regression cards V2BR2 and V2PP3).
  - Real duplication to remove:
    - the "pop mode, show the HUD if walk is on top" block, about 14 copies (items.js:270, sheet.js:34/66, shop.js:193, reader.js:351/418/518);
    - `tpl()`, copied in sheet.js:8 and shop.js:7;
    - `openPage`, which already exists at items.js:35.
- **Do:**
  - No generic interpreter.
  - Add the parts the two new screens need, one card each with a step test:
    - a parchment panel style;
    - a framed heading plus wrapped text block, fitted with textfit;
    - a picture slot;
    - a multi-select list for take one / take all.
  - Write `openPage(mode)` / `closePage()` helpers.
  - Build item card v3 and chest loot from these parts. Move old pages over only when they are touched anyway, and require pixel equality before and after (step-796 already compares screenshots).
  - Never put two pages in one card.
  - Call it a "screen kit". "Page" already means a box of text, a menu screen and a book page, and a card that says "page kit" invites Qwen to rewrite parts.js or dialogue.
  - Split chest loot in two: 2a, the screen (engine only, can run in parallel), and 2b, loot as a field on the thing record (after M1/M2), because its items come from `items()`/`keepsake_items()` (:1447-1467, :1184).

### M5. Getting the log to the serving machine
- **Lenses:** implementation-readiness, design, zoom-out, codebase-details
- **What:**
  - `python -m http.server` answers POST with 501.
  - The game has no fetch except GETs for assets (`gfx/screen.js:129`).
  - The save is one localStorage key, `cinderking.save` (`store.js:4`). It belongs to the page's origin, so a change of IP or port means a different save.
  - localStorage holds about 5 MB, and `writeSave` swallows a failed write and returns false (`store.js:75-80`). A log kept inside the save would one day stop saves silently.
  - Adding a save key touches SAVE_KEYS, SAVE_VERSION, UPGRADES, `broken()`, `newState` (`save: 2` is hard-coded in `state.js:7`) and `game.json` all at once. `readSave` throws if they disagree (`store.js:98-100`), which breaks the rule of one file per card.
- **Do:**
  - Keep the log **out of the save**, in its own key `cinderking.playlog`, with a size cap.
  - Add `tools/playlog/serve.py`, about 30 lines: `SimpleHTTPRequestHandler` plus `do_POST /playlog`, appending JSONL and refusing oversized bodies. It replaces today's serve command, and GET behaves as before.
  - The game sends batches with `fetch(..., {keepalive:true})` on Save (menu.js:319), on reaching a size threshold, and on `visibilitychange`. It keeps a batch until the server has acknowledged it.
  - Each event carries a play-through id and a sequence number, so duplicates can be removed. Log by id, not text: `{t, id, kind, map, flags digest}`.
  - Show the number of unsent events in the Start menu as a fallback. No clipboard or download, since neither works well with a controller.
  - Turn the log off by default on the handheld build (DESIGN.md:860).
  - Cheaper first version, from zoom-out: no network at all. A tool diffs an exported save (`used`, `asked`, `flags`, `seen` already cover thing, reply and trigger coverage) against the manifest.

### M6. Log at one choke point, by id
- **Lenses:** design, codebase-details
- **What:** `engine.talk.say` (`systems/talk.js:114`, 8 callers) receives bare text. talk.js writes text in at least five places (:36, 37, 94, 105, 231), and reader.js writes its own. `engine.text.drawn()` (`gfx/text.js:114`) exists for tests.
- **Do:** say, reply and page shapes carry their id, and the runner logs where a step starts, not the drawing code. Build the manifest from the existing `player_strings()` walk (`emit_engine.py:1620-1689`), keyed on the new ids.

### M7. Migrating the shipped Prologue: the save holds content four ways
- **Lenses:** implementation-readiness, codebase-details
- **What:**
  - The save keeps `flags`, `used` (thing and trigger ids), `asked`, the `notes` text itself, `seen.lines[who]` (a counter per person, so inserting a line shifts it), and `seen.covers`.
  - `readSave` drops unknown items, quests and maps, but silently keeps flags and used/asked ids that no longer exist. A renamed id brings once-only content back.
  - Generated flags (`looked-*`, `got-*`, `asked-*`, `tip-*`) each need a hand-written entry in `story/flags.json` (checked at `emit_engine.py:1753`). Those entries describe themselves with STAGING paths.
- **Do:**
  - Add an id-preservation gate: collect every id that P.json can put in `used`, `asked`, `flags` and `quests` before and after a change, and fail on any loss unless it is mapped by `was:`.
  - Add a fixture save from late in the Prologue (morning, asked replies, used keepsakes) that must load with `dropped` empty and hide the same replies and things after every step. Add a v1 fixture for the upgrade chain.
  - Plan for SAVE_VERSION 3.

### M8. Tests that pin today's format, and tests that copy game logic
- **Lenses:** codebase-details, implementation-readiness, structural
- **What:**
  - These pin the current output:
    - `step-811.mjs:13`: signs are the last two things;
    - `step-824.mjs:13`: pins P.json's exact bytes and snapshots in `plans/v2-replies-once/assets/talks-824.json`;
    - `harness.mjs:270` and `test/review/_game.mjs:28`: pre-set `tip-*` and `tip-keepsake`;
    - r47/r48/r51: read `things[].says[0].pages[0]`;
    - r15: spot counts;
    - `test_emit_engine.py:89-107` and 374-480.
  - `tests/lib/v2play.mjs:121-161` re-implements `cond`, `repliesFor` and `markAsked`.
  - No unit test covers any draft parser.
  - `step-790.mjs:60-65` already compares compile output byte for byte, which is the right gate.
- **Do:**
  - Before the merge, write golden tests per format (draft in, pack fragment out).
  - Freeze P.json and books.json.
  - Add the new readers alongside the old ones, move one STAGING key at a time with byte-identical output, and only then delete the old reader.
  - Any intended change to the output gets its own step, with a reviewed JSON diff.
  - Change v2play.mjs in the same step as any shape change, or have it import `core/story.js`.

### M9. The author must still be able to read and approve the merged formats
- **Lens:** comprehension
- **What:** today each draft opens with the author's quote, its status ("approved; wired" or "DRAFT, wired, to review"), a plain-English "How it works" and "Open points for you". KEEPSAKES is a table you can take in at a glance. The spot ids sit in STAGING, where the author never looks.
- **Do:**
  - Arrange the merged files by place or by person, as the author thinks about them.
  - Put the spot inside each entry.
  - Keep the header, and add a `status:` field to each entry (draft / to review / approved).
  - Add a short glossary: reply/answer/ask/choice and line/page/say are used interchangeably today.
  - Give "once" one meaning, with explicit options: vanish, be replaced, or fall back to the usual talk.
  - Draft kind names must not collide with the engine's `things`/`triggers`, or must match them exactly.

### M10. The coverage report has to be usable by the author
- **Lens:** comprehension
- **Do:** each unplayed entry shows:
  - a readable label ("Orwyn: 'And the Hollowhorn Hills?'");
  - how to reach it, in plain words;
  - its outcome (B4);
  - its draft file and section;
  - its status (M9).
  
  Group entries by place and by person, with counts ("Keepsakes 5/8"). Never show raw condition strings.

### M11. Do not adopt ink or Yarn
- **Lenses:** design, zoom-out (unanimous)
- **Why:**
  - The engine has its own checked command set: place, move, fade, travel, overlay, battle (`emit_engine.py:35-43`, `validate()`).
  - Adopting ink or Yarn would throw away the quote/approval check, the one-speaker rule and the box measure (compile.py, fit.py).
  - It would replace a runner that the local model built and tested.
  - ink's branching fights the "look unlocks talk" and "asked once" rules already in state.
  - The drafts' `## id` / `- key:` / `> line` grammar already reads much like Yarn.
- **Borrow:** Yarn's line tags, as B3; ink's visit counts, as `seen` keyed by id, which could replace the per-person `seen.lines` counters (`state.js:129-135`) and most of the 48 `looked-`/`got-`/`asked-` flags (`seen:<id>`, `asked:<id>`).
- **On the author's question:** yes, this is common practice. Yarn line ids, ink visit counts, articy technical names, and dialogue coverage in QA are all standard. What the plan adds is reporting why a line was not reached.

## Nits
- **N1.** The `tips` loader crashes on a missing file, while the others report an error (`emit_engine.py:1201` vs 1056/1288). Fix this during M2.
- **N2.** The card chunks point test paths at `plans/v2-book-reader/...` (chunk-793.md:38, chunks.json), but the files live in `sprints/cards/`. Fix this before new cards copy it.
- **N3.** `seen.lines` is counted per person, not per talk (walk.js:225). Write the rule down. Ids could replace it later.
- **N4.** `asked` gets its default outside UPGRADES (`store.js:39`). Fold that in when SAVE_VERSION 3 comes.
- **N5.** The proposal's sizes are off. The figures are 7 parsers of about 520 lines, not 10 formats, and 1,636 lines in the six pages, not about 2,300.

## Out of scope (proposed)
- A generic data-driven page interpreter.
- Adopting ink, Yarn or articy.
- Full reachability solving (version 1 lists conditions for the author to judge).
- Cloud telemetry, and any server beyond the POST handler on the private network.
- Changes to the story runtime beyond the id plumbing and the log hook.
- Rewriting compile.py's quote and box checks.
- The (i) help popup (`- help:` is still a gap, :1216).
- Art, spot placement, missing maps (thornwood, gate pictures).
- Chapter 1 content itself, and changes to the author's approval process.
- Migrating game-v1 data.

## Order of work

The reviewers agreed on this order, except for the point noted under step 4.

1. **Books from the drafts only (M3).** Compiler only, no Qwen card. It removes a real double edit before books 4-8 grow, and it is the **smallest first step**. The design reviewer would put the id work (step 2) first instead, because it is the base for everything else. Both are compiler-only and small.
2. **Stable ids written in the source (B3).** The compiler writes and checks ids, fails on duplicates, compares with the previous manifest, and reads `was:`. One save upgrade maps the old slug ids in `asked`. This immediately surfaces the shared `pella-thrushcombe.bar`.
3. **Restructure the emitter (M2)** with byte-identical output, plus golden tests per format (M8).
4. **Move STAGING to data, sheet 3 (B1),** one key at a time, byte-identical. The formats merge here (M1): the look-at files now. Zoom-out would leave the rest until the first Chapter 1 drafts show their shape.
5. **Hand-over between packs (B2):** an engine design and its cards. Must land before any Chapter 1 pack.
6. **Manifest from `player_strings()`, keyed on ids (M6).** First coverage: diff an exported save against the manifest, with no network.
7. **Screen parts (M4) in parallel from now on:** parchment panel, text block, picture slot, multi-select list, open/close helpers. Then item card v3 and chest loot (2a), and loot on things (2b) after step 4.
8. **Play log:** the runner hook by id, a separate capped key, `serve.py` POST, retry and de-duplication. Then the diff tool with the four outcomes (B4) and the author-facing report (M10).

## How to structure the design doc

Start with one shared section: the record model (kinds, field grammar, id scheme, source provenance, glossary, the definition of "seen"). Then give each piece its own H2 (books, ids, emitter, sheet 3, packs, screen parts, manifest, log, diff), each with the same subsections: Depends on, Changes (files), Gate (the test that proves it), Cards (Qwen, or Claude-only), Approval status. That way the author can approve each piece on its own.
