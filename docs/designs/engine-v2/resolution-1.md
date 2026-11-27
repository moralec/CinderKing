# Engine v2: what was done with review 1

27 Nov 2026. `review-1.md` made 45 findings on draft 1. Each is answered here and in draft 2 (`DESIGN.md` and appendices A to D).
"DESIGN 7.2" means section 7.2 of `DESIGN.md`; "A2" a section of `APPENDIX-A-SCHEMAS.md`; "B" `APPENDIX-B-PACKAGES.md`; "C"
`APPENDIX-C-PROLOGUE.md`; "D17" a page of `APPENDIX-D-FILES.md`.

**Totals: 44 fixed, 0 rejected, 1 deferred.** The facts behind findings 1, 2, 3, 6, 7, 8, 10 and 26 were checked again in the files
the review names before the draft was changed; all held.

| # | Finding (short) | Outcome | Note (where fixed, or why) |
|---|---|---|---|
| 1 | ES modules do not load on Powerboat | fixed | DESIGN 7.2: stated as known; modules stay the source; one esbuild bundle (`dist/game.js`) ships on the web and the handheld alike; the suite runs on the bundle at every milestone. The bundle step is in job T-00 (B) and is spike check b (DESIGN 10.1) |
| 2 | The suite cannot load a v2 build; about 35 `ui` tests read the old data | fixed | DESIGN 8.1 says so plainly and counts 35 re-pointed tests. Job T-01 "the suite on v2" comes before any engine file (B, M0) and its first cut is spike check a. `tests/v2-status.json` lists every id as kept, re-pointed, waiting or retired. The hook gains `screen`, `start`, `places` (A10) |
| 3 | The map machine already makes interiors | fixed | DESIGN 6.2: the exporter covers room runs; T-10 installs `rowan-house/r03`, `brass-kettle/r02`, `fenn-store/r02`; hand-made rooms dropped; A2's example is the 14x11 run; open question 9 is now "which run"; only the cellar is left to make |
| 4 | 194 patches should be 191 | fixed | DESIGN 1 and 3 |
| 5 | 13 smaller data files, not 12 | fixed | DESIGN 3 table |
| 6 | Wrong path for the golden pages | fixed | `tools/story/tests/golden_pages.json` in DESIGN 6.1, B, D6 |
| 7 | Hand-over files are stage 8, not Assemble | fixed | DESIGN 6.2, B T-10 |
| 8 | The design record already exists | fixed | DESIGN header points to `docs/design-records/engine-v2.md` |
| 9 | Two "current builds"; Phase A was on CK96A | fixed | DESIGN 2: a table naming CK148C, v0.7 (`game/`) and CK96A with each one's role; "freeze" replaced by "is not changed again" |
| 10 | `engine.drawn` is worth keeping; new ids reuse the `engine.` prefix | fixed | DESIGN 8.1: `engine.drawn` kept, replay, r4 and zones retired; new browser tests are `v2.*` (B, D) |
| 11 | Rowan has eight outfit sheets | fixed | A3: `rowan-0` to `rowan-7` and the rule (armour weight, plus 4 with a shield) as data; DESIGN 6.3; `hero.outfit` on D7 |
| 12 | "needed 23 steps" reads as done | fixed | DESIGN 3: "still draws at 256x192 ... would need" |
| 13 | The journal cannot show Scene 2's lines in the order found | fixed | A new command `note` adds a line to a quest's journal page; notes are kept in order in the save (A7 `notes`) and shown under the quest's current entry (A4.5, DESIGN 4.3 system 5, D2 `addNote`, D5 `journal`) |
| 14 | No condition on gold | fixed | `gold:<n>` added (DESIGN 5.1, A9, D1); the inn's paid bed is a reply with `if gold:5` (A5) |
| 15 | Eight of r04's eleven doors lead nowhere; the checker would fail | fixed | A door with no `to` is allowed and must have a line in the pack's `doors` (A2, A4.6, DESIGN 6.4, D5 `lockFor`). The line is new text: open question 11 |
| 16 | The drawn gate on the east road is not modelled | fixed | A map object `block` (the gate's cells) and a gate's `block` key: the cells are solid while the gate is closed (A2, A4.6, D5 `closedBlocks`, D15 `setBlocks`). The shut and open pictures of the gate are art, asked in open question 11 |
| 17 | Stairs entered by one direction | fixed | Door property `dir` (A2; D17 tests it) |
| 18 | Trigger timing on entering a map is undefined | fixed | DESIGN 4.3 and A4.4: map loaded and people placed under black; the `enter` script starts there; the fade-in comes at `{"fade": "in"}` or the script's end. The storm example now has its `fade` in the right place |
| 19 | Three owners of the light; light in the save | fixed | Light is worked out from the pack's `lights` list (first true entry for the map); `overlay` is only a script's override; `light` is out of the save and out of the map file (DESIGN 4.3, A4.6, A7, D5 `lightFor`) |
| 20 | Triggers fired inside a script | fixed | Triggers are queued and run only when the walking mode is back on top (A4.4, D18). The `quest` trigger is gone: Maren's talk shows the cover in its own `do` (C) |
| 21 | `once` on triggers is not saved | fixed | Triggers have ids; `once` writes `used:<id>` (A4.4, A7, D18) |
| 22 | The `wear` trigger's filter | fixed | `"items": [...]`, with a table of trigger keys (A4.4) |
| 23 | `travel` to a door name | fixed | One rule: `map#name` is a spot or a door; a door means its `out` cell, facing away (A conventions, D12 `placeOf`) |
| 24 | The storm's "walks back in" was a teleport | fixed | The example moves Rowan one step up before `travel` (DESIGN 4.3) |
| 25 | `pose` has no vocabulary | fixed | A3 `poses`; the checker rejects an unknown pose (DESIGN 6.4) |
| 26 | Quest stage numbering conflicts with the compiler | fixed | The compiler's numbering is kept as it is: off, on at 0, up by one, done. A quest is turned on by `quest ... "to": "on"`; `chapter-N` keeps today's meaning; no sheet key moves; the shared vectors are written before `cond.js` (DESIGN 5.1, D1, D2). The `quest:` condition of draft 1 is dropped |
| 27 | The engine's own strings are text in code | fixed | `data/texts.json` with templates (rule 1 in DESIGN 4.1, A1, A5, D4) |
| 28 | No format for shop wares, the inn's price, battle backdrops | fixed | `shops.json` and `backdrops.json` in the manifest (A1, A5); the inn is talk data (A5) |
| 29 | The page-layout language is unwritten | fixed | By removing it: see 42. `data/layouts.json` holds numbers only (A6); each page is a small code file with its own spec page (D23 to D30) |
| 30 | Rule 6 broken: Phaser loading Tiled, content as a service | fixed | Our own reader `core/tiled.js` parses the map in Node-testable code (D12); `gfx/` only gets pictures; the Tiled version is pinned and written in the examples (A2, DESIGN 4.1 rule 6, 6.4) |
| 31 | `story.play` cannot reach its states by keys alone | fixed | DESIGN 8.1: one full key-only run in a fixed order, walking by a path helper in the harness; plus per-state checks set up through the hook and then talked through with keys |
| 32 | The mock-ups to compare are not named | fixed | DESIGN 9.5: a table from each screen to its exact file (`ref-map.png`, `ref-hud-top.png`, `ref-talk.png`, `ref-menu.png`, `ref-party.png`, `ref-battle.png`, `title.png`, `cover.png`) and what was approved after it; the five pages with no 320x240 picture get mock-ups first (B T-30b) |
| 33 | The spike is not one day and tests the wrong risks | fixed | DESIGN 10.1: four pass/fail checks (the suite drives a v2 build; the bundle in Powerboat; a painted map from a Tiled file with a door; one script from JSON with ordinary text), time-boxed; what the PC can and cannot tell is a table in DESIGN 7.5; model quality is measured on real files (CHK-B), not on the spike |
| 34 | Packages depend on later packages | fixed | B is re-ordered around files: a fixture pack and map in T-00; `hero.js` and `bag.js` before the HUD and before the runner; `ui.title.continue` with the title; the `wear` trigger in `triggers.js`; files that span milestones are built in parts against fakes |
| 35 | Packages over the size rule | fixed | The unit of work is now one file with one spec page; the base is six small jobs (B, M0 to M4) |
| 36 | Eleven kept `ui` tests had no package | fixed | B, "The 45 `ui` tests": all 45 assigned to a file's check or listed as waiting with what brings them back |
| 37 | A lint cannot tell that a function was rewritten | fixed | The lint only compares the file's exported names with its spec page and checks imports; rewriting is caught by the DeepSeek review and Claude's diff reading (DESIGN 9.3, 9.4) |
| 38 | "Rats in the Kettle" has no package | deferred | Until the author answers open question 10 (in the Prologue, or with Chapter 1). If in: job T-40 (data, the cellar from the map machine, the rat as a `battle` command) |
| 39 | Cut what the Prologue does not use | fixed | Cut: the `music` command, the `flag`, `zone` and `quest` triggers, SELECT, the tall-grass tile (fights come from zones). 23 commands and 2 trigger kinds remain (DESIGN 5.2, 12) |
| 40 | Merge near-duplicates | fixed | `lines` are talks with `turn: true`; `narrate` is `say` with no `who`; `show`/`hide` are `place` with `at: null`; a reward is a `give` (A4, DESIGN 5.2, C2) |
| 41 | Two validators | fixed | Shapes are checked once, by `tools/data/check.py`; the game checks only versions and ids (DESIGN 4.1 rule 8, 6.4, D13) |
| 42 | Pages as data may cost more than they save | fixed | Taken, and for every page: positions, sizes and words are data, each page is about 100 lines of plain code (DESIGN 4.3 system 6, A6). Put to the author as open question 8, because his first direction said "layouts filled from data" |
| 43 | Terms a new reader cannot follow | fixed | DESIGN 2 extended: the three builds, Fable, the brief's test count, Phase A and B, the card pipeline and card machine, sheet 2 and 3, r04, the size rule, the SRD, PortMaster, gptokeyb, the board's columns, and a table of the 13 cards cited with what each holds. References to another design's decisions now say what the decision is |
| 44 | The 30 fps / 300 MB gate has no basis | fixed | DESIGN 7.1: the measured figures from `docs/designs/platform/RESEARCH.md` beside the gate, and what is measured (the device's `log.txt`) |
| 45 | Covers at 256x192 on a 320x240 screen | fixed | Framed in the middle, as the approved `cover.png` shows (DESIGN 6.3, 9.5, D30); repainting at 320x240 is a later art job |

Not numbered in the review, from its vocabulary verdict: Old Hollis's tale needs a `say` that B can leave at any page. Deferred until
card CK-68 brings Hollis in (DESIGN 12).

## Changes that did not come from the review

- **The workflow** (the author, 27 Nov): one spec page per file (`APPENDIX-D-FILES.md`, 39 pages); the local model writes 31 files
  through cards; DeepSeek reviews every file and takes any that fail twice; DeepSeek with Claude write the eight base files and the
  spike (DESIGN 9, B).
- **Maps** (the author, 27 Nov): the Tiled file is only a container around the painted picture, which is never cut into tiles
  (DESIGN 0, 4.3, A2), with the memory figure and when a picture would be split.
- **The size estimate** went from about 5,300 lines in 30 files to about 5,980 in 39, counted file by file (DESIGN 0).
- **Phaser** stays open for the author as question 1.
