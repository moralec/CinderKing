---
design: engine-v2
status: approved
review: docs/designs/engine-v2/review-1.md
approved-by: operator
approved-on: 2026-11-27
approval-quote: approved yes
opened-on: 2026-11-27
needs-design-because: 1. a new module (the engine, game-v2/), 2. new data shapes others read (the story pack, Tiled maps, the event-script language), 5. hard to undo (a rewrite replacing the current build)
---

# Engine v2: our own lean engine, a few general systems, everything else data

The author (27 Nov): "shouldn't the architecture just be a single rendering engine that pulls whatever it needs?"; "time to stop
depending on the local model ... make Fable write a plan for the end to end systems and let's code that with DeepSeek"; "how did
developers like Pokémon or Zelda manage to have so many stories and maps with little code?"; "I don't want to build this on an existing
software. I want our own engine."

Draft 2 (written by Fable, after review 1): docs/designs/engine-v2/DESIGN.md (+ APPENDIX-A-SCHEMAS.md, APPENDIX-B-PACKAGES.md, APPENDIX-C-PROLOGUE.md, APPENDIX-D-FILES.md: one spec page per file); answers in resolution-1.md. Workflow decided by the author: Fable's per-file specs, the local model writes the files, a DeepSeek run reviews all, DeepSeek + Claude write the base files and the spike. Maps: Tiled as a container around the painted picture (image layers + data layers).
The decisions in it: our own engine in the Pokémon model (about 5,300 lines in ~30 files against today's 9,078 lines in 151 files with
194 monkey patches); six systems (map, conversation box, scene runner, objects, story state, pages) and four services (input, save,
audio, screen/HUD); one mechanism, "when this is true, run this script", with two closed vocabularies (conditions, steps); maps in the
Tiled file format exported by the map machine; Phaser 3.90 kept only as the drawing/sound library behind a thin layer (the handheld
decides); ES modules, no build step; bitmap-font text; versioned saves; a clean rewrite in game-v2/ with the test suite as the
contract; DeepSeek codes ~31 packages, tests first by Claude; milestones M0 (one-day spike) to M6 (the Prologue on the handheld).

With all thirteen of draft 2's recommendations (DESIGN.md section 11), as the author was shown them: Phaser kept only to draw and play
sound; rewrite in game-v2/; old chapters wait; old saves dropped; bitmap font; one commit per accepted file on branch engine-v2, nothing
pushed without his word; a playable checkpoint at every milestone; pages as small code with positions as data; the machine's existing
rooms; Rats in the Kettle in the Prologue as data; the closed-house line "Nobody home." and a shut/open gate picture; recorded sounds;
aim 60 fps, accept a steady 30.

## Amendments after approval

- 27 Nov (author: "ok this is approved. Lets do this"): the base files are also written by the local model first, through localAI's
  card runner, with DeepSeek as the fallback writer after two failed tries (the same rule as every file); DeepSeek still reviews every
  file; the spike stays with DeepSeek. The runner must be able to start a card from game-v2/ in this repo (job T-00 checks it; a request to
  localAI if it cannot).
- 27 Nov (author: "the game should keep count of those but only show the full amount rounded down"): gold is kept exactly, to the
  hundredth of a gold piece (rounded to 1/100 after every change, so no float drift), and always shown rounded down to whole gold (HUD,
  shop, sheet). bag.addGold and shop-rules keep hundredths; every page shows Math.floor(gold).
- 27 Nov (author: "lets sell them in packs so minimum spend is 10. so Rope (x10) 1 gp"): a shop never shows a price under 1 gp: an
  item cheaper than 1 gp is sold as a pack ("Rope (x10)", 1 gp) sized so the pack costs a whole number of gp; buying gives the whole
  pack into the bag. Mabel's stock today: rations (x2) 1 gp, torch (x10) 1 gp (bulk price: 0.1 gp would round to 0). Weapons
  are never packed (author: "Weapons like a club or quarterstaff should be 1gp. Inflation is hard these days"): a weapon under 1 gp
  costs 1 gp, one at a time. Data: shops.json wares as {id, pack}; shop.js shows and buys packs.
- 27 Nov (author: "Yea that's ok" to marking story items): items the story needs carry `quest: true`; a defeat that robs Rowan
  takes any bag item except those.
- 28 Nov (author, 27 Nov: "once you ask a quesiton once (tell mea botu my father) you should not be able to ask it again. Insted
  either it dissapear or a follow-up appears"; card V2RA, steps 820-824): a talk's reply (A4.2) may carry `id` with `once: true` (gone
  once asked) or `then: {say, mood, pages, do}` (its follow-up, a reply of the same shape shown in its place once asked, asked as often
  as he likes). The same id may stand in several talks of one person. A reply with `leave: true` is never hidden and carries neither;
  a reply with neither is asked again and again, as before; things' `choice` steps do not change. The ids asked are a new list in the
  state and the save, `asked` (A7, like `used`; a save without it loads with `[]`, still version 2). D2 `markAsked(state, id)`,
  `wasAsked(state, id)`; D5 `repliesFor` leaves out an asked `once` reply and returns an asked reply's `then` object in its place; D17
  the talk loop marks the picked reply; D14 saves `asked`. The words are drafts (story/drafts/FOLLOW-UPS.md, read by the emitter's
  STAGING "follow-ups"; wired 28 Nov at the author's "wire everything now", to review).

## Review findings

| # | Finding | Outcome | Note |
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
