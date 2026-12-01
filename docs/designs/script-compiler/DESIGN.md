# The script compiler: an approved scene in, game data out

**Since 1 Dec 2026** (docs/designs/compiler-any-game/design.md, phase 2): the old emitter this design describes (`tools/story/emit_phaser.py`, `--emit phaser`, `capabilities.json`, the old builds it wrote into) is retired. It lives on the branch `prologue-frozen`, with its tests. The compiler now writes only the engine's story pack, from the repository alone.

Draft 2, 26 Nov 2026, after review 1 (`review-1.md`: 14 findings and 5 gaps, each answered in the record, R1-R19 below). Card CK-159, the
first machine of CK-158. Author, 26 Nov: "building the systems that create the game. Just like the mapping a system where we give a
reference and get something that works out, we should think the same for other building blocks" / "I prefer us to spend more time in the
lore and the storytelling" / "the plan for machines is approved" / "We do not need local ai to design or code the machines. Only the work
inside the machine that relates to actual game code."

## Words used here

- **Script**: a chapter's human document, approved by the author scene by scene (`story/PROLOGUE-SCRIPT.md` today).
- **Sheet**: the same chapter as structured data, written by the game agent (Claude) from the approved script.
- **Build**: a folder holding a complete copy of the game (its `data/` and `js/`), e.g. the last build that landed.
- **Card**: one change to the game, made of numbered steps; the game's code in a card is written by the local coding model (Qwen3.6-35B on
  the Mac Pro GPUs) from Claude's step pages and checked by tests. A card's **data steps** edit `data/*.json` lines; its **code steps** edit `js/`.
- **The local model writes no part of this machine**; Claude (or a cloud agent it briefs) writes and maintains it.

## Why

Card CK-148 (Orwyn's lost things v2, Scenes 1-3) took most of a session: every line copied by hand into `data/world.json` and
`data/journal.json`, each condition ("once Orwyn's mission is on", "once all three are found") worked out as a flag, talks rebuilt as lists,
pages that ran off the screen found only by the full suite, step pages and tests written around the result. The bookkeeping, not the words.

## What it is

`python3 tools/story/compile.py <chapter> --build <build folder> --out <dir>` compiles **a whole chapter** (all its sheets; R6) against one
build and writes, into `--out`: the data edits, `expect.json`, and `report.md`. Nothing goes into a build or the queue by itself; the
output is what a card's data steps and tests are made from. Code lives in `tools/story/` (D8).

## The script stays the author's (R1, R11, R12)

The compiler never parses the script's prose. It reads the script only as **the set of quotable text**: the whole chapter file with markup
removed (`**...**`, `*...*`, `**[...]**`), hard line-wraps joined, and parentheticals at the end of a span dropped ("(kept)", "(the shield)").
Two small marks are added to the script format, for the author's eye as much as the machine's:
- `[[OPEN: ...]]` around anything not decided (the father's name: `- [[OPEN: D.]]`): a quote containing an open mark is a **hold** (R11);
  the compiler stops and lists it.
- A line written twice in the script (the bed's question in Scenes 5 and 6) is one line; its owner is its first scene (R12).

## The sheet (R5, R13)

One file per chapter, `story/sheets/<chapter>.json` (`"sheet": 2`), split by scene so each part names the scene it serves:

```json
{"sheet": 2, "chapter": "P", "script": "story/PROLOGUE-SCRIPT.md",
 "scenes": [{"scene": 1, "title": "Orwyn by the pond: My father's things",
   "people": {"orwyn": {"talks": [{"when": "active:lost-things", "greet": ["How are you getting on, lad?"], "replies": [
       {"say": "Any idea where they went?", "pages": ["If I knew that, I'd have fetched them myself.", "The wind went every which way last night. Try the edges of the village, where things fetch up."]},
       {"say": "Hollis told me about the dragon", "when": "hollis-tale", "pages": ["..."]},
       {"say": "I'll keep looking", "leave": true, "pages": ["Good lad."]}]}]},
     "elder-maren": {"lines": [{"when": "stage:lost-things:1-3", "lines": ["Brindlemere has stood by its pond for three hundred years.", "Something big and round went rolling past my door in the night. Down towards the water, I think."]}]}},
   "quests": {"lost-things": {"set": {"before": "Someone's things. Orwyn will know whose."}, "steps": {"0": {"pages": ["Rowan, lad. Good, you're up.", "..."]}}}},
   "journal": {"lost-things": {"0": "", "1-3": "The wind scattered three of Orwyn's things across the village: ..."}},
   "defer": [{"quote": "Orwyn's things? Wind like that, lad, everything ends up where it shouldn't. Look where nobody looks.", "card": "CK-68"}]}]}
```

Sections a scene may have (all optional):

| Section | What | Becomes (today's emitter) |
|---|---|---|
| `people.<id>.talks` | conversations: `when`, `greet`, `replies` (`say`, `pages`, `when`, `mood`, `leave`); a page `{"text": ...}` is narration | the person's `talk` list |
| `people.<id>.lines` | lines that follow a flag: `when`, `lines` | the person's `after` entries |
| `people.<id>.place` | where they stand, by flag: `{"when", "zone", "at"}` (Orwyn at the gate in the storm, Hollis on his bench) | a place entry, or **needs code** if the build cannot move people by flag |
| `people.<id>.new` | a person the build does not have yet (name, short, zone, title, sprite key) | a new npc line |
| `quests.<id>` | `set` (quest fields), `steps.<n>` (fields of a step), or `new` (a whole quest) | the quest's lines |
| `gives_quest` | who gives which quest and on which talk (Maren gives The Restless Crypt in the morning) | the quest's `giver`/`until`, or needs code |
| `things.<id>` | an object Rowan can press: `at`, `says` (by flag), optional `choice` (like a talk: `ask`, `replies` with `pages` and `effect`) | a thing entry; the bed, the hearth, the chest, the bookshelf |
| `items.<id>` | a new item: name, desc, use note, read text (the note) | a `quest_items` line |
| `journal.<quest>.<stage or a-b>` | journal pages; a range shares one page; `""` is empty | `journal.json` |
| `gates` | roads closed until a flag, with their lines | the `closed` list |
| `locks` | a door or exit closed until a flag, with Rowan's line (he stays home the storm night) | a lock entry, or needs code |
| `events` | what the game must *do*: `storm`, `fade`, `set-flag`, `cover`, `encounters` (rate, where), each with its words | **needs code** unless the build has it (R16) |
| `defer` | script text that belongs to another card (`card`) | listed in the report |
| `omit` | script text deliberately not in the game, with `why` (stage notes, the author's quotes) | listed in the report |

## Decisions

- **D1. The sheet is the input, the script the reference** (above). One sheet per chapter; versioned (`"sheet": 2`).
- **D2. Words: quote or declare (R2, R3, R4).** Every string in a sheet is one of: a **quote**: a substring of the chapter's quotable text
  (any scene; the report names the scene it was found in); **kept**: a string the build already has, left as it is (`{"kept": true}`);
  **new**: text the agent writes that the script does not give (item descriptions, a step's `log`, the journal's "I found the draught."
  built from the script's *the draught.*), marked `{"new": "..."}` and listed in the report for the author. Part of a script line may be
  spoken by code ("Two more to find."): the sheet names it in `generated` so the coverage check counts it. **Coverage:** every speech
  span of the script (a span opened by `**<speaker>:**` where the speaker is a person's name or short name in the build or a sheet's
  `new` people, running to the next marker or blank line; reserved labels like `Journal:` and `Gates:` are not speakers) and every
  italic narration span (italics that are not a title listed in `story/titles.json`) must be quoted, `generated`, `defer`red or `omit`ted;
  the report lists the rest as **unplaced**, and an unplaced span fails the compile.
- **D3. Conditions: a fixed vocabulary plus a flag registry (R7).** `chapter-N`, `done:<quest>`, `active:<quest>`, `stage:<quest>:<n>`,
  `stage:<quest>:<a>-<b>`, and plain flags. Plain flags must be in `story/flags.json` with what sets them (an `events.set-flag` in a sheet,
  or a card: `hollis-tale` set by CK-68); a typo fails. The compiler checks the build understands each form (D6).
- **D4. Order and merging (R6).** A person's talk list is built from all scenes of the chapter: entries ordered **later scene first**
  (later story states win), within a scene in sheet order; an entry with no `when` goes last. The emitted entries carry `"chapter": "P"`;
  build entries without that tag (Mabel's `done:a-letter-for-mabel`) are **kept after** the chapter's entries; a recompile replaces only
  tagged entries. The report warns when a `when` can never be reached (shadowed by an earlier entry with no condition).
- **D5. The box measure (R8).** `tools/story/fit.py` mirrors the build's own `js/talkbox.js` (`Talk.rows`, `Talk.draw`): the name is row 1;
  rows beside a 48 px face: `ceil((48 - 1) / 11)`; widths 22 letters beside the face, 29 below or without; continuation rows indented one
  letter; sentences split on `.!?` with lowercase starts rejoined; box height `6 + max(48 or 0, rows*11) + 8 + replies*14 + 2` (no
  replies: `max(44, 6 + max(face, rows*11) + 8)`), and the box top `140 - h` must be >= 2. A page that only fits **without** the face
  is a **warning** (the game drops the face); one that fits neither way **fails** with a suggested split (a split must keep the words). Replies
  are counted worst case (all conditional replies shown) and each must be <= 29 letters. A face counts only for people in the build's
  `data/portraits.json`. `fit.py` has a golden test: page heights measured in the real game (headless) for a fixed set of pages.
- **D6. Needs code, against a capability list (R16).** Each emitter ships `capabilities.json`: the sheet features and condition forms a build
  supports, and how to detect them in a build (e.g. `active:` = `/active:/` in `js/closed.js`; `talk` as a list = `Talk.which` in
  `js/talkbox.js`). A feature the build lacks is listed as **needs code** with what it must do; the card's code steps come from that list.
  The rest of the chapter compiles anyway.
- **D7. Engine-neutral at the sheet; emitters per engine (R14, R17).** `tools/story/emit_phaser.py` knows today's layout: one person a line;
  quests as lists under `quests.main`/`quests.side` (found by id), each a header line, one line per step, a closing line; `quest_items`
  one per line; `journal.json` keys. It reads the build's schema (talk as object or list) and refuses a build older than it supports.
  Output: `world.edits.json`/`journal.edits.json` (each edit: the file, the exact old lines, the exact new lines, so a card's data step
  can say "replace these lines by these"), the patched copies (loaded to prove valid JSON), and `diff.txt`.
- **D8. Where and who.** `tools/story/`: `compile.py`, `sheet.py` (schema), `quote.py` (quotable text, coverage), `fit.py`, `conds.py`,
  `emit_phaser.py` + `capabilities.json`, and `tests/` (unit tests on the Prologue). Claude (or cloud/opencode agents it briefs) writes it.
- **D9. Proof and trial (R9).** (a) **Regression:** the Prologue sheet for Scenes 0-3, compiled with `--build` = the CK96A build, must
  produce the same `data/world.json` and `data/journal.json` as card CK-148's data steps (chunks 373-375) applied to that build, byte for
  byte; fields the sheet does not express (`at`, `sprite`, `gives`, `reward`) are carried from the build or the sheet's `kept` and listed.
  (b) **Trial:** Scenes 4-7 compiled against the build after CK-148: the data for cards CK-149..CK-153 plus their needs-code lists.
- **D10. Checking the logic, not only the words (R15).** Words are guaranteed by D2; conditions are checked by **`expect.json`** read as a
  play: `report.md` renders it as a plain script ("While Orwyn's mission is on, A on Pella: Pella: Morning, Rowan... Replies: ...") that
  the agent reads against the approved script, and the card's tests play it with the keys.
- **D11. Revisions (R19).** When the author revises an approved scene, the agent updates the sheet; the compiler's `diff.txt` against the
  last compile shows exactly what changes in the game; the next card carries it.
- **D12. Report and errors (R18).** `report.md`: changed people/quests/journal, quotes by scene, new text (for the author), holds, unplaced
  spans, defers, omits, warnings (face dropped, shadowed `when`), needs code. Errors are one line each with the sheet path, e.g.
  `scenes[2].people.pella-thrushcombe.talks[1].replies[2]: "Seen anything of Orwyn's ?" is not in the script (closest: "Seen anything of Orwyn's?", Scene 1)`.

## Not in this design

The card machine (sheet + compile output -> step pages and tests) uses these outputs and gets its own design. Art, maps and items' pictures
are other machines. The platform question (research done: keeping Phaser at 320x240 ranks easiest) does not change the sheet; a new engine
would get its own emitter (D7), and a 320x240 box would change `fit.py`'s numbers through the build's own `talkbox.js`.

## Open questions for the author

1. You approve the script only; the compiler's quote/coverage check guarantees the words, and new text (item descriptions, journal
   phrasings) is listed in each report for you. Recommended: yes.
2. Page splits (D5): allowed without asking as long as the words are unchanged, listed in the report. Recommended: yes.
3. The two marks in the script (`[[OPEN: ...]]` for undecided text) acceptable? Recommended: yes; the father's name is the first one.
