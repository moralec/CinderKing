# Appendix B: the jobs, in order

Part of `DESIGN.md` (engine v2, draft 2, 27 Nov 2026). Draft 1 listed 31 packages for DeepSeek. The author then decided the workflow
(`DESIGN.md` section 9): one spec page per file (`APPENDIX-D-FILES.md`), the local model writes each file through a card, DeepSeek
reviews every file, DeepSeek with Claude write the eight base files and the spike. This appendix is the order of that work.

**Kinds of job.** **T** = a tool or data job, by Claude (or a cloud agent it briefs). **Base** = one of the eight files written by
DeepSeek with Claude. **Card** = a file written by the local model, one card per file, then reviewed by DeepSeek. **CHK** = a check
Claude runs and reports.

**The same frame for every file** (so it is not repeated below): tests first, by Claude, seen to fail on an empty stub; steps of one
exported function or one behaviour each, with one test each; the file's `check.sh` (its Node tests, the lint, the data checker, the
named suite tests, screenshots where it draws); the DeepSeek review against the spec page; Claude's final check. A file that fails
twice locally goes to DeepSeek.

**A file may be built in parts.** Where a file's later functions need files of a later milestone, the file gets one card per part
(marked "part 1", "part 2" below); the spec page describes the whole file. Each part is tested against fakes of what it calls, so no
card waits on a file that does not exist yet.

**Suite tests are named** as in `tests/`. New browser tests of the engine are `v2.*`. Every one of the 45 `ui` ids is assigned to a
file below or listed as waiting (the list at the end).

## M0. Spike and base

| Job | What | Passes when | Board piece |
|---|---|---|---|
| **SPIKE** | The one-day spike of `DESIGN.md` section 10.1: four checks (the suite drives a v2 build; the bundle runs in Powerboat; a painted map from a Tiled file with walking and a door; one script from JSON). Scratch code by DeepSeek with Claude, thrown away | each check is a written pass or fail with its evidence | Ship it / The handheld; Tools / Card machine |
| **T-00** | The frame: the empty `game-v2/` tree; `vocab.json`; the schema files of Appendix A; the lint (`tools/engine/lint.py`); the bundle step (esbuild to `dist/game.js`, and the suite's `--bundle` switch); the Node test command; a hand-written **fixture pack and fixture map** (a 10x8 room, two people, one thing, one door) for tests before the compiler's emitter exists; one throw-away local card gated on Node tests, to learn whether the runner needs a change | the lint catches a planted `wrap(`, a planted `Phaser.` in `core/`, a planted screen number and an export not on the spec page; the throw-away card lands or the needed runner change is written down for localAI | Tools / Card machine |
| **T-01** | The suite on v2 (`DESIGN.md` section 8.1): `loadData` reads `game.json` and its files; the harness uses the hook's `ready`, `idle`, `mode`, `screen`, `drawn()`, `start`, `places` and never names game internals on a v2 build; a walking helper that finds a path on the walk grid; `tests/v2-status.json` with every test id as kept, re-pointed, waiting or retired | the suite still passes unchanged on v0.7 (`game/`); on the spike's build `ui.title.new` passes; the runner refuses a v2 run when an id is missing from the status file | Tools / Card machine |
| **Base 1** | `config.js`, `gfx/screen.js` (D38, D31) | `v2.screen`: exact 2x, 4x, 2x at three window sizes | Game systems / Screen & HUD |
| **Base 2** | `gfx/text.js`, `gfx/draw.js` (D32, D33), with the bitmap font made from Press Start 2P | `v2.text`: `drawn()` matches the pixels | Game systems / Screen & HUD |
| **Base 3** | `input.js` (D35) | Node tests on the mode stack; `v2.input` | Game systems / Controls |
| **Base 4** | `gfx/fx.js` part 1 (fades), `hook.js` part 1 (`ready`, `idle`, `mode`, `screen`, `drawn`), `main.js` part 1 (boot to an empty walking mode) (D34, D39, D37) | `v2.boot` | Game systems / Screen & HUD; Ship it |
| **Card** | `core/cond.js` (D1), after Claude writes `cond-vectors.json` | every vector passes in Node and in `tools/story/conds.py` | Game systems / World rules |
| **Card** | `core/state.js` (D2), `core/rng.js` (D10), `core/clock.js` (D11) | their Node tests | Game systems / World rules |
| **CHK-A** | The M0 bundle on the Phase A harness: loads, keys, the bitmap font | a written result with screenshots | Ship it / The handheld |
| **CHK-B** | The first three local cards and their reviews measured: steps, GPU minutes, repairs, what DeepSeek changed, its cost | the milestone table of `DESIGN.md` section 10.2 redone with real numbers | Tools / Card machine |

## M1. Walk

| Job | What | Passes when | Board piece |
|---|---|---|---|
| **T-10** | The map export: stage 8 of `art/machine/build.py` writes `<area>.tmj` (the pictures whole, as image layers), for outdoor and room runs; `tools/maps/install.py`; Brindlemere r04, Rowan's house r03, the Brass Kettle r02 and Fenn's Store r02 installed, with the story's spots named; the data checker's map part (`tools/data/check.py`) | the checker passes on the four maps; the machine's own checks are unchanged on r04 | Tools / Map machine |
| **Card** | `core/tiled.js` (D12) | Node tests on r04's file | Game systems / Screen & HUD |
| **Card** | `core/content.js` (D13) | Node tests with good, missing and wrong-version files | Game systems / Screen & HUD |
| **Card** | `core/bag.js` (D3), `core/hero.js` (D7), after **T-30a** (the golden numbers taken from the current build through its hook) | the golden numbers; `balance.hero.fixed`, `balance.hero.hp` | Game systems / Items & gear rules |
| **Card** | `core/story.js` part 1 (D5: places, things, gates, locks, blocks, lights), on the fixture pack | Node tests | Game systems / World rules |
| **Card** | `systems/map.js` (D15) | `v2.map.grid`, `engine.drawn`; a screenshot against r04's picture | Game systems / Screen & HUD |
| **Card** | `systems/actors.js` (D16) | `v2.walk`, `v2.places` | Game systems / Screen & HUD |
| **Card** | `systems/walk.js` part 1 (D17: arrows, doors with `dir`, exits, gates and blocks, locks, entering a map) | `v2.doors`, `v2.gates` | Game systems / Controls |
| **Card** | `pages/parts.js` (D23), `pages/hud.js` (D24) | `v2.parts`; `ui.status.values`, `ui.status.zone`, `ui.status.nobuttons`; a screenshot against `ref-hud-top.png` | Game systems / Screen & HUD |

**Milestone check M1:** the author walks Brindlemere on the web. If the handheld is here, the M1 bundle goes on it (the Phaser gate).

## M2. Talk and story

| Job | What | Passes when | Board piece |
|---|---|---|---|
| **T-20** | The compiler's engine emitter (`tools/story/emit_engine.py`); `story/sheets/P.json` Scenes 0 to 3 in sheet 3; the suite part `story.play` (one full key-only run, and per-state checks set up through the hook; `DESIGN.md` section 8.1) | the pack for Scenes 0 to 3 compiles with nothing listed as needing an engine change; the compiler's own unit tests still pass; Claude reads the play report against the script | Tools / Script compiler |
| **Card** | `core/textfit.js` (D6) | every page of `tools/story/tests/golden_pages.json` | Game systems / Conversations |
| **Card** | `systems/talk.js` (D19) | `ui.layout.talk`, `story.pages.fit`, `story.pages.whole`; a screenshot against `ref-talk.png` | Game systems / Conversations |
| **Card** | `core/effects.js` (D4) | Node tests; the bed and the inn's paid rest as data on the fixture pack: `ui.rest.bed`, `ui.rest.inn` | Game systems / World rules |
| **Card** | `core/story.js` part 2 (D5: talks, replies, lines in turn, entries, the journal with its notes) | Node tests at each story state of Scenes 0 to 3 | Game systems / Quests & journal |
| **Card** | `systems/runner.js` (D20) | Node tests with fake handlers | Game systems / Conversations |
| **Base 5** | `main.js` part 2 (the handler table), `hook.js` part 2 (the state names and set-ups of A10) | `story.play` for Scenes 0 to 3 | Game systems / Screen & HUD |
| **Card** | `systems/walk.js` part 2 (A on a person or a thing; START) | `story.play` for Scene 2: the three things found in two different orders, the count lines, the journal's notes in the order found | Game systems / Controls |
| **Card** | `core/store.js` (D14) | Node tests; the golden-save test | Game systems / Menus |
| **Card** | `pages/menu.js` (D25), `pages/title.js` (D29) | `ui.menu.pages`, `ui.layout.quest`, `story.quest.added`; `ui.title.new`, `.continue`, `.nostatus`, `.animated`; all of `credits.mjs` | Game systems / Menus; Title, opening & ending |

**Milestone check M2:** `story.play` passes for Scenes 0 to 3; the author plays them.

## M3. Hero, pages and battle

| Job | What | Passes when | Board piece |
|---|---|---|---|
| **T-30b** | The rules data in place: `data/srd/` copied; `items.json`, `shops.json`, `texts.json`, `backdrops.json` written from the current build's data and screens; win-rate bands recorded from the current build; mock-ups of Items, Gear, Journal, Save and the shop at 320x240 for the author | the checker passes; new wordings listed for the author; the mock-ups approved | Game systems / Items & gear rules |
| **Card** | `pages/items.js` (D26), `pages/sheet.js` (D27) | `ui.items.list`, `.drink`, `.equip`, `.unequip`, `.worn`, `.sections`, `.hint`, `.compare`; a screenshot against `ref-party.png` | Game systems / Items & gear rules |
| **Card** | `core/shop-rules.js` (D9), `pages/shop.js` (D28) | `ui.shop.buy`, `.confirm`, `.sell`, `.compare`, `.scroll`, `ui.layout.shops` | Game systems / Menus |
| **Card** | `core/battle-rules.js` (D8) | Node simulation: same seed, same fight; the recorded bands | Game systems / Battle |
| **Card** | `systems/battle.js` (D21) | `ui.battle.menu`, `.narration`, `.potion`, `.turn`, `.names`, `.nobox`, `.controls`, `.portrait`, `.backdrop`, `ui.flee.fails`, `ui.flee.boss`, `ui.layout.battle`, `ui.status.maponly`; a screenshot against `ref-battle.png` | Game systems / Battle |
| **Card** | `systems/defeat.js` (D22); `systems/walk.js` part 3 (fights from zones) | `ui.defeat.home`, `ui.defeat.price`; no fight while unarmed, fights in the wheat once armed | Game systems / World rules |

**Milestone check M3:** Scene 4 plays (the chest, the gear, the first fights); every assigned `ui` test runs.

## M4. Scenes

| Job | What | Passes when | Board piece |
|---|---|---|---|
| **T-40** | Scenes 4 to 7 in sheet 3 (Appendix C); the books as texts; overlay and audio data; "Rats in the Kettle" as data, with the cellar made by the map machine (if the author keeps it in the Prologue: open question 10) | the whole Prologue compiles with nothing needing an engine change; Claude reads the play report against the script, scene by scene | Tools / Script compiler |
| **Card** | `systems/triggers.js` (D18) | Node tests: the storm fires once; a `wear` trigger waits for the map | Game systems / World rules |
| **Base 6** | `gfx/fx.js` part 2 (overlays: tint, rain, flash); `main.js` part 3 (the handlers for `place`, `move`, `face`, `travel`, `overlay`, `sound`, `loop`, `cover`, `open`, `battle`) | `v2.fx`; `perf` with the storm on; a screenshot against the storm mock-up once the author has approved one (card CK-150) | Game systems / World rules |
| **Card** | `audio.js` (D36) | Node tests; the bell tolls three times with the script's pauses; a recording on the board for the author's ear | Game systems / Sound engine |
| **Card** | `pages/reader.js` (D30) | `ui.intro`; a screenshot against `cover.png`; the three books open | Game systems / Title, opening & ending |

**Milestone check M4:** `story.play.P` passes from New game to the Chapter 1 cover.

## M5 and M6

| Job | What | Board piece |
|---|---|---|
| **CHK-C** | The whole Prologue played by the suite, on the modules and on the bundle; every screen laid beside its approved picture on one sheet; the `perf` test | Prologue / Playtest |
| **Fixes** | One card (or one DeepSeek fix) per note from the author's playtest | the piece of the file each touches |
| **T-60** | The handheld package: `tools/ship/portmaster.py` builds the PortMaster folder (the bundle, the data and pictures, the Powerboat runtime, the control map) | Ship it / The handheld |
| **CHK-D** | On the device: boot time, frames per second walking, in the storm and in battle, memory, the save across a restart; from the device's `log.txt` | Ship it / The handheld |
| **T-61** | Cutover: delete the old `game/`, rename `game-v2/`, point `tests/run.mjs` at it, update `README.md`, `PROVENANCE.md` and `CREDITS.md` | Ship it / Release |

## The 45 `ui` tests

| Where it is checked | Ids |
|---|---|
| `pages/hud.js` | `ui.status.values`, `ui.status.zone`, `ui.status.nobuttons` |
| `systems/talk.js` | `ui.layout.talk` |
| `core/effects.js` (data: the bed, the inn) | `ui.rest.bed`, `ui.rest.inn` |
| `pages/menu.js` | `ui.menu.pages`, `ui.layout.quest` |
| `pages/title.js` | `ui.title.new`, `ui.title.continue`, `ui.title.nostatus`, `ui.title.animated` |
| `pages/items.js` | `ui.items.list`, `.drink`, `.equip`, `.unequip`, `.worn`, `.sections`, `.hint`, `.compare` |
| `pages/shop.js` | `ui.shop.buy`, `.confirm`, `.sell`, `.compare`, `.scroll`, `ui.layout.shops` |
| `systems/battle.js` | `ui.battle.menu`, `.narration`, `.potion`, `.turn`, `.names`, `.nobox`, `.controls`, `.portrait`, `.backdrop`, `ui.flee.fails`, `ui.flee.boss`, `ui.layout.battle`, `ui.status.maponly` |
| `systems/defeat.js` | `ui.defeat.home`, `ui.defeat.price` |
| `pages/reader.js` | `ui.intro` |
| **Waiting** (in `tests/v2-status.json` with what brings each back) | `ui.chests.loot` (chests with drawn loot: Chapter 1), `ui.doors.houses` (every house enterable: when the other houses get rooms), `ui.map.foes` (quest foes drawn on the map: "Rats in the Kettle" or Chapter 1) |

## What may run side by side

Local cards run one at a time on the GPUs, as today. What can overlap is the cloud work beside them: a base file, a tool job, and
the DeepSeek reviews of files already landed. Within the local queue the order above already puts every file after the base it draws
through; pure `core/` files have no order among themselves beyond what their spec pages list under "Uses".
