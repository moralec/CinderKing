# Stage 9 re-review (Draft 3), DetailedRange 560-707 + Technical Plan 224-475

Three reviewers, fresh contexts: implementation-readiness, codebase-details, style.

## Verdicts

| | Readiness | Codebase | Style |
|---|---|---|---|
| Half 1 (lift the engine) | Ready with small fixes (7 Majors, no Blocker) | Mostly accurate; breaks tests it doesn't list | No Blocker; verb-less table cells |
| Half 2 (compiler for any game) | Not ready (1 Blocker) | Not ready (1 Blocker) | - |

## Half 1: fixes to write in before card 1 is queued

1. **Card 4 breaks tests nobody repairs.** step-522 (v2-walk-a, its own game.json; not found by the SAVE_KEY search), review tests r15-tiled-content.mjs:68 (no save_key) and r26-store.mjs:29/33/49 (old signatures); review tests can't be retired via v2-superseded.txt (v2pipe.sh:13). Step 640 is already superseded. Fix: search `SAVE_KEY|cinderking.save|hasSave(|writeSave(|loadContent(`; Claude rows editing r15, r26 and the step tests after card 4; stand-in game.json gets a save_key. (ready 3; code 1)
2. **Bundle rename breaks r13-ship.mjs:14** (`/CinderKing\.start\(\)/`). Fix: a 1.2 row updating it. Only index-bundle.html gets `Game.start()`; index.html is a module page. (code 2, 10)
3. **build.mjs output and esbuild lookup unspecified.** run.mjs --bundle needs index-bundle.html and dist/game.js or esbuild at node_modules/.bin or $ESBUILD (run.mjs:48-58). Fix: state the output layout and reuse run.mjs:54-58's lookup. Name the title placeholder and what `npm run bundle` writes. (code 3; ready 12)
4. **lift.sample.play unspecified.** run.mjs runs one Session on one folder (run.mjs:47, 101). Fix: build to a temp folder, start its own Session, list steps and checks (talk, quest steps, fight, chest loot). The sample needs two maps if card 1's test goes through a door. (ready 1, 7; code 8)
5. **Kept-save checkpoints don't match play.mjs.** Ham Thief comes before the storm (play.mjs:298-326); no "east road open" step; `--save-at` must be added to run.mjs VAL (run.mjs:41) since play.mjs is a suite part. Fix: table of checkpoint / exact play.mjs step name / tests/saves/<name>.json (raw storage text). (ready 2; code 9)
6. **Comment blanker at data-check.mjs:86 also blanks strings**, so the boundary check would never see `'rowan'`. Fix: use only its comment branches; say how HTML comments, package.json and regex literals are handled. (ready 4; code 7)
7. **data-check.mjs mixes engine and game roots** (ROOT :10 serves code :79, :140 and data); requires engine ui icons inside the checked folder (:28, :219-225); `lift.sample.data` fails from 1.0.6 until `--content` lands in 1.1.9. Fix: ENGINE and CONTENT roots; a picture passes if in either; `lift.sample.data` waits until `--content` exists. Scanned files for "every key the screens read" are only pages/*, battle.js, defeat.js. (ready 5; code 4, 6, 8)
8. **"What a game folder must hold" misses fields:** cast.json `cast: 1`, `frame`, `hero.outfits` (hero.js:234-246), `hero.battle.scale` (battle.js:170); map `id` = file id (tiled.js:16, content.js:290), door `out` (tiled.js:78); game.json hero field is `cls` (state.js:18); `xp_first` optional; cite tiled.js:8-121. (ready 6; code 5)
9. Nits: name camelCase renames (`stepHero`, `heroOutfit`); hook.js:76 replacement; sample hero id/name fixed (avoid short names); `lift` part v2-only; frozen build folder and checkout; sample port folder on the handheld; status values for lift.* ids; `layouts.gear.hero`; hook.js:390 stores the seed, not reseeds; package.json name; WHERE.md vs sample `story/`; cite the "69" count.

## Half 2: blockers and majors

1. **Blocker: Prologue code in the emitter outside STAGING.** emit_engine.py:577-599 (storm/night/scene/wear-line/encounters), :583 `host = "p5-storm" if ... else "p6-night"`, :584 "Orwyn at the gate", :580, :621, :1766, :562 `signs("chapel")`, :769/:837 "Rowan's"; storytree.py:50, :221-228, :497 (`rowan` id and portraits); `ASSUMED` (261-303) report prose; `LONG_OK` (2549); compile.py:727 help text. G7 and "any chapter" fail; generalising these handlers is a design decision. (ready B1; code 17, 18)
2. **Blocker: the "every read" table is incomplete.** Missing: the sheet's `quotable` list reads another project's old build (P.json:16-17, CK148C world.json/journal.json via compile.py:694-701); compile.py b.npc :274/:462/:478, b.item :279, quest_lengths :282, world quests :288, detect :438, portraits :453, quest :474; emit_engine.py quest_lengths :463, quest :473/:492-528; tests/helpers.py:14/136 tied to CK96A (test_compile, test_emit_engine, test_fit, test_proof, test_quote). The Compiler class is shared with the Phaser emitter (compile.py:746; write_outputs 586-672): new sources must apply only to `--emit engine`. (code 11; ready M2-M4)
3. **Quest schema** can't hold what the emitter reads (step `type`, npc, reward xp/gold, pays_gold, defeats, finds, text fields) and conflicts with approved Piece 3's `staging` shape; sheet version unaddressed; `pellas-knight` source. (ready M6; code 12, 20)
4. **fit.py** models the old 240-px box; v2 numbers live in `layouts.talk.measure` (face 64, bottom 236, cols 28/37, rows 6; layouts.json:151-168), mirrored by core/textfit.js. Decide re-model (new goldens) vs move source only; state expected verdict changes. (ready M5; code 15)
5. **load_vocab** reads `game-v2/src/core/vocab.json` under `--root`; resolve from the tools' own location. Drift test: handlers minus `scene`, plus EFFECTS, plus if/run/choice, and CMD_FIELDS (emit_engine.py:2128-2137); say how Python extracts keys. (ready M9, N11; code 13, 14)
6. **Draft-kind grammars** for searches / item-spots / signs kind undefined (headings, fields, id rules that keep P.json identical; how `who`/`once` map onto sign output; where a sign's kind line goes). (ready M7, M8; code 19)
7. Needs-code features (`self.use(...)`, compile.py:154-419) are not vocab words: list them and the rule for new ones. Compiled vs hand-written sample pack: which wins. (code 16; ready M10)
8. Nits: DOORS.md name and line count; drafts.py in scope?; `--content` default; golden kinds and folder; chapter-gate scene location; ids.py/manifest.json marked Create; vocab `objects` lacks `counter`; moods hard-coded at compile.py:61.

## Style (plan section)

No Blocker. Majors: give every Change cell a verb; "the port" reads as a network port; Why column mixes reference types; split long passive cells (1.3.2, 2.6.1); make test cases checkable; step tests aren't pytest, name the byte-identical selector. Nits: owner sentence, casual words, heading suffixes, brackets, full paths, capitals, define "lift".
