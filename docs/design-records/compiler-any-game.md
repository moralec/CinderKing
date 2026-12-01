---
design: compiler-any-game
status: approved
review: docs/designs/compiler-any-game/review/consolidated_review_report.md
approved-by: operator
approved-on: 2026-12-01
approval-quote: "Yes"
opened-on: 2026-11-30
needs-design-because: 1. new modules (Sources, story/quests.json, schema.json, the chapter checks, card V2LP), 2. data shapes others read change (game.json packs and begins, a later pack's from, quest declarations), 3. crosses the engine/game boundary for every later game, 5. hard to undo (the compiler's inputs and the pack join order change for every game)
---

# The compiler for any game (the engine rework, Half 2)

Design: docs/designs/compiler-any-game/design.md, Draft 5 (written by Fable), brainstorm.md beside it, earlier drafts in
drafts/. North Star studies: docs/designs/engine-rework/north-star/ (solarus.md, tuxemon.md, revisit.md).

The author, 1 Dec 2026: "I don't like the idea that we are reinventing the wheel instead of copying a proven pattern";
"Solaris and Tuxemon should be our North Star"; "Can we do this in steps. We can make the smaller scope first - test and
then do another refactor"; "all rewrites go into a different branch". Approval of Draft 5: "Yes".

Approved scope: the smaller scope, 6.25 sessions plus a 0.5 stretch (page fit by the engine's fitter), inside the
7-session box (kill point end of session 10 of the rework): byte gate as a test; fixed ids with the lost-id check
against kept saves; no old build (Sources, story/quests.json); STAGING into the sheet and a stub Chapter 1; chapters by
one listed `begins` flag per pack, a later pack's `from` under its chapter id, and one engine card (V2LP, later packs
first, step 927); names out of the compiler; schema.json read by the compiler and the data checker; thing kinds and the
sample game compiled; handheld (RG40XXV) test and merge 2. Built on its own branch `compiler-any-game`. The second
refactor (engine reads schema, behaviours, sample second chapter, exit conditions, CinderKing's data folder) is a
separate later design.

Decisions by the author: 30 Nov Q1-Q9 (all recommended); 1 Dec revisit 1a-7a (all recommended: begins flag, later
chapter wins, schema file, box 7, engine fitter, no text-by-id now, data folder after merge 2); 1 Dec review RD1-RD7
(all recommended: smaller scope, plan to ~6 sessions with narrowed G6/G7/G10/G11/G12, no `- was:`, old fit warns and
phase 7 a stretch, begins flag kept with the departure from both studies recorded, one quests.json, interim blocking
thing for old exits); one branch per rewrite. Design's own decisions D21-D25 shown to the author before approval.

## Review findings

Full per-id tables with lines: design.md "Review findings" (consolidated review) and "Re-review findings".

| # | Finding | Outcome | Note |
|---|---|---|---|
| B1-B4, E1-E2 | Time box; stub Chapter 1 compile; suite ids unregistered; V2LF taken; full-scope blockers | fixed | smaller scope; stub path; v2-status.json ids; round V2LP |
| M1-M18 | Data shapes, contradictions, terms, Half 1 dependencies, card format | fixed | design.md "Review findings" |
| M19, S2, S3, S5, D5 | Engine half of schema check, general readers, emptied:/takes/free, schema entries part | deferred | the second refactor ("Where each cut item went") |
| S1, S4, S6 | Scope items kept | fixed | |
| N1-N13 | Nits | fixed | |
| N14, D3, D7 | --emit engine kept; no first-true schema attribute; key table not full setup schema | rejected | as the review concluded |
| D1, D2, D4, D6, D8 | Reviewer disagreements | fixed | resolved as the review suggested |
| R-X1 | Later pack's `from` collides in _mergePacks | fixed | D21, `from` under the chapter id; trial verified by the main session 1 Dec |
| C-M1-C-M10, R-M1-R-M13 | Re-review Majors (pack list order, branches, ids count, patterns honesty, wording, phase 7 loss, ...) | fixed | design.md "Re-review findings" with lines; spot-checked by the main session |
| C-N1-C-N27, R-N1-R-N21 | Re-review Nits | fixed | |

## Amendments after approval

Small mechanical deviations made while building, each with its reason. None changes a decision of the design.

| Phase | Row | What was done differently | Why |
|---|---|---|---|
| 0 | 0.2 | `lift.compiler.gate` says WAIT on any `OK (skipped=N)`, not only `skipped=1` | The skip is raised once for the class, so today it is 1; the looser match keeps the wait if a case is added. The wait went in phase 2 (row 2.9) |
| 1 | 1.4 | A `## mark` section of `TALKS.md` is applied after every `## reply` section of the file, not in file order | An `- attach:` id may be the id of a reply written lower in the same file. The Prologue's one mark names two follow-up replies, so the pack is the same bytes |
| 1 | 1.4 | Two more stops: a `## mark` still written with `- ask:`, and a follow-up id that does not start with its section's person and a dot | The design gives both rules in "Ids" and names no test for them; `test_ids.py` has one for each |
| 2 | 2.2 | In `story/quests.json` the crypt quest's defeat step has `monster` and no `as` | The old build's name for it ("the Gravecaller") is not one of the fourteen approved strings, and a declared `as` of a quest whose pack is `P` is checked as player text. Chapter 1 writes it. Nothing in the Prologue's pack reads it |
| 2 | 2.2 | `story/quests.json` and the sample's have a top-level `note` beside `quests` and `list` | As `story/flags.json` and `story/titles.json` have: the file says what it is |
| 2 | 2.4 | `Sources` finds `cast`, `items`, `covers`, `audio`, `overlays` and the `srd` files through `files` of `data/game.json`, with the design's paths as the default | That is how the engine finds them (`core/content.js`); both games list the design's paths today |
| 2 | 2.6, 2.7 | Every verdict of the old fit model is in the report's own part "By the old game's box", the "fits only without the face" ones too, and the summary line counts them apart from the warnings | "Risks and Mitigations" asks for their own part of the report; the face verdicts are the same model's, and were warnings already |
| 2 | 2.8, 2.10 | `tools/story/tests/test_conds.py`: three asserts on `conds.feature` removed | Row 2.8 deletes the function; row 2.10 does not list the file |
| 2 | 2.10 | `test_compile.py`: the cases that were written against the proof sheet's Scenes 0 to 3 are re-pointed at lines of the live sheet (Scenes 0 to 7); the old emitter's cases and the class `Merging` are gone | Row 2.10 moves the class to `story/sheets/P.json`; the proof sheet's exact lines are not all in it |
| 3 | 3.1 | The Python comments that say why are `"//"` strings inside the entry they belong to (inside the first element, for a list); a comment of a folded key (`finds`, `defeats`, `pays_gold`) is one sentence of the `note` of `story/quests.json` | The setup allows a `"//"` in any object; `find` and `fight` have fixed fields |
| 3 | 3.2, 3.4 | `test_staging_move.py` was written, run and deleted inside the one commit of phase 3, as rows 3.2 and 3.4 say. Its result, 1 Dec: 4 cases, all passed (`staging.same`: the sheet's `staging`, read back, is the Python dict key for key and in the same order; the folded keys are in `story/quests.json`; `notes` is `ASSUMED` then `known_gaps`; the comparison reports a planted slip) | "Run once, before the dict goes" |
| 3 | 3.3 | Three more checks in `sheet.py`: `staging` or `notes` in a sheet that says `"sheet": 2`; a draft key's `file` outside the game sources; `title` may be `{"new": ...}` as well as a quote | "Version 3 adds two top-level keys"; the title is player text like any other |
| 3 | 3.4 | A scene event the setup has no entry for (`storm`, `night`, `wear-line`, `encounters`, `cover`) is an error that names the event, for all five, not only `cover` | With the defaults an empty `events` is possible, and the four others would raise `KeyError` the same way |
| 3 | 3.5 | `storytree.py`: the option `--game` is renamed `--content` | It was the same folder under another name; nothing else called it |
| 3 | 3.6 | `load_vocab` no longer looks for `game-v2/src/core/vocab.json` and returns `VOCAB_DEFAULT` | The file was never written (Q8 was replaced by 3a), and the path named `game-v2` under `--root`. Phase 6 replaces the list by the schema file |
| 3 | 3.11 | `validate` also refuses a later pack whose `start` is not empty | The same rule as D23, held at the check as well as at the write |
| 2 | 2.6, 2.7 | An answer label of the talks draft over 29 letters (`emit_engine.py`, in `deeper`) is a warning in "By the old game's box", no longer an error; `test_sources.py` has the case | Rows 2.6 and 2.7 list the fit failures to soften and do not name this line, but it is the same old box (29 letters) and RD4 says the old fit model's failures become warnings. Decided by the main session, 1 Dec, after phase 3 |
| 4a | 4a.4 | The stub's notice stands at `brindlemere#rowan-gate`, a spot of the installed map that no thing or place of the Prologue uses (cell 43,35); the tree's map is not changed | The design left open whether a free cell exists; one does |
| 4a | 4a.4 | `stub_tree(tmp, own_map=True)` adds an exit object `east` to its copy of the sample's yard | `begins.gate` writes a gate on `stub-road`, and the pack check asks that a gate's exit is on the map; the sample's yard has none |
| 4a | 4a.7 | The exported play-through, `playPrologue(t, D, { wait, shared, args, out })`, takes one more thing than the design lists: `out`, the folder its pictures go to | The second run (`lift.chapters.play`) would else write over the pictures of `story.play.P`; it writes to `tests/out/v2-chapters/` |
| 4a | 4a.3 | `load_maps` keeps a door's cell too (its `out` cell), beside each spot's | A thing may stand at `map#door`; the engine resolves that to the door's `out` cell |
| 5 | 5.1 | The stop on a `- rowan:` line is a stop on any `- <word>:` field of a section that the talks reader does not know; the message lists the fields and names `- hero:` | The compiler may not hold the old name to look for it (G7); the design says a field the pattern does not know was passed over without a word |
| 5 | 5.1 | The report's sentence for a sheet thing is built from its fields (its id, how many states, what it needs); the four Prologue sentences (the chest, the hearth, the bookshelf, the bed) are gone | One of them named `brass-key`, a game word; all four were the Prologue's prose |
| 5 | 5.4 | `tools/story/storytree.html` changed too: the hero's bubble is the class `hero`, picked by the name in the page's data, and the lede takes the hero's name from the data | The page compared a line's speaker with the Prologue's hero by name; the design listed the file as "not opened" |
| 5 | 5.5 | The sample's `start` line is written in its `staging` as a plain string that quotes the opening of `SAMPLE-SCRIPT.md` (above its first scene), not as a `ref` | `start` takes no `ref` today, and a line above the first scene is quotable without being asked for by the coverage check |
| 6 | 6.1 | `game-v2/core/schema.json` has a `note` beside its five parts | The file says what it is and who reads it, as the other data files do |
| 6 | 6.2 | `load_maps` takes the schema's `objects` and remembers each map object whose type is not one of them; `validate` makes it an error that names the map file (a warning for a map given with `--maps`) | `schema.counter` asks for "the compile's map check", and Python's list of object kinds was read by nothing before: this is the check that reads it |
| 6 | 6.2 | A field the schema does not list for a command, and a needed field that is missing, are two messages that each name the command and the field | `schema.fields` asks that the error names both; the old single message listed every field |
| 7 | 7.3 | A containers entry with no `kind:` line stops the compile, as an unknown kind does | Every entry of `CONTAINERS.md` has one; with kinds, an entry without one says nothing a thing can be written from |
| 7 | 7.3 | An entry's own values are the lines `who:`, `mood:`, `once:`, `sprite:`, `solid:`, `loot:` of its section (yes or no for the three switches) | The design gives the rule "an entry's own value wins" and names no form for writing one |
| 7 | 7.4 | `test_kinds.py` runs the containers reader alone on the golden fixture (`golden/containers/`: a `story/kinds.json`, a draft, `expected.json`), and CinderKing's kinds through the whole compile | The fixture needs no game folder of its own that way |
| 7 | 7.5-7.7 | Applied after the author saw the diff (1 Dec: "lets build by the compiler"). The parcel's spot is at cell 10,5 of the sample yard | At 4,4 the walk back to the door crossed the fight zone and the play failed on a chance fight |
| 7 | 7.5-7.7 | `emit_engine.py`: the setup's `events.encounters` may give its own `when`; a last talk whose sheet entry has `"gives": []` pays with no item | The sample's hero carries no weapon (the handler wrote `armed`); the Prologue's bytes are unchanged |
| 7 | 7.5-7.7 | `lift.sample.play` finds the chest and the parcel by what they do, not by `things[0]` | The compiled pack's order differs from the hand-written one |
