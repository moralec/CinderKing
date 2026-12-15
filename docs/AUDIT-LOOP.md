# The engine-audit loop: fix and test every finding (the author, 13 Dec)

The author, 13 Dec, on the audit page https://claude.ai/artifact/6LJmPULdJrrxx4UPEszkzP:
"1. I like this. We don't want to reward people hitting A all the time but if there is unbalance we should addressed.
2. Follow them and reduce the levels of the bosses if needed. 3. Follow the rules. 4+ let's fix all", then
"Let's plan a long loop to rigorously address and test all."

Start it with: `/loop Do the next open round of docs/AUDIT-LOOP.md, following its rules`

Each wake-up takes the **first round below that is not ticked**, does that one round, and ends. This file is the whole memory of
the audit: the six audit reports are not saved anywhere else, so every finding is written out here with its place in the code.
Line numbers are from commit b8b749d; they drift, so search for the quoted code.

## Rules for every round

1. **One round, one finding (or one tight group).** If it is bigger than a round, do the first part and write the rest in as a new
   round straight after it.
2. **Test first.** Write the regression test, run it on the old code and **see it fail** (or, for a speed round, record the number
   before). Then fix, and see it pass. Note both results in the tick. A round whose bug cannot be made to fail in a test says so
   and explains why (e.g. timing on the device only).
3. **Tests in every round:** the new test; the review tests of the files touched; `node engine/test/data-check.mjs --content
   cinderking --strict`; `node tests/run.mjs --v2 --content cinderking --fast --only "<prefixes touched>"`.
   **At the end of each batch** (the last round of A, B, C...): the whole fast suite `node tests/run.mjs --v2 --fast` (~20 min,
   save its output to logs/audit/suite-<batch>.txt) and compare with the baseline of round 0.2. Anything newly red is fixed
   before the next batch starts.
4. **No visible change unless the round says so.** A round marked *visual-neutral* takes the baseline screenshots of round 0.3
   again and compares them pixel for pixel (`tools/perf/shots.mjs --compare`). Any difference is explained in the tick or undone.
5. **Real game, not only fakes:** a round touching walking, fights, talks or pages also checks it in the real game with the
   harness (engine/test/review/_game.mjs, `openReal`), as r59 does.
6. **Records:** every engine change gets a row at the end of PROVENANCE.md's Production table: Part | Claude (a session agent);
   found by the engine audit (Fable agents, 13 Dec) | **Cloud** (*code*) | date | The author, 13 Dec, page 6LJmPULdJrrxx4UPEszkzP:
   "4+ let's fix all" (or the decision quoted above for C rounds); the tests. New review tests are listed in
   engine/test/review/README.md.
7. **Commit locally**, one commit per round, the author's words in the message, ending with the two attribution lines.
   **No push, no install on the handheld, no Netlify deploy, no paid generation.** These wait for the author's go at the end.
8. **Tick the round** (`- [x]`, the commit, the test's fail-then-pass, one line on the result).
9. **Pages for the author** (memory: review in artifacts): a round that needs the author's judgement publishes a page, records
   its link in the tick, and the loop **moves on** without waiting. The rounds that depend on the answer stay unticked and are
   skipped until the answer comes.
10. **Red you cannot fix in the round:** undo the round's change, write what happened under the round, and go on to the next.
11. **Stop the loop** when every round is ticked or skipped-waiting, after round Z. Say what is waiting.
12. Agents: a round may hand work to a Fable agent, but only one at a time and in this working tree (no parallel worktrees: they
    collided with the loop's own rounds on 13 Dec). Read its diff before committing.

Review tests are numbered from r60 up, in round order. Use the next free number.

## Already done (before the loop)

- The test site no longer serves the story trees, the compiler report or the voice manifest (removed by hand from the deploy
  folder and redeployed 13 Dec; checked: 404). The build itself is fixed in A1.
- 55cf80f: four map pictures losslessly smaller (2 MB), tools/maps/squeeze_png.py, run by export_tmj.py.
- Memory difficulty.md holds the rules decisions (SRD rules, no level-up heal, lower-CR bosses if needed, mashing never beats timing).

## Round 0: the baseline (before any fix)

- [x] **0.1 The tools.** tools/perf/: (a) `shots.mjs`: opens the real game (as _game.mjs does) and saves screenshots of a fixed
      list of screens into a folder: the title; walking in Brindlemere (HUD on); a talk box with a face; the Start menu; the bag;
      Gear; the sheet; the journal; the bookshelf and an open book; the map on X outdoors; a fight with the dice tray; the
      Catacombs with its darkness; the sunken room. `--compare <dir>` reports differing pixels per screen (and saves a diff image).
      (b) `probe.mjs`: in the real game, measures (i) the number and order of requests before the title, and the time to the title
      with 100 ms of added latency per request (Playwright route delay); (ii) the time spent in one frame's update while walking in
      Brindlemere and in the Catacombs (performance.now around the frame loop, averaged over 300 frames); (iii) the time of the frame
      after a talk closes in the Catacombs; (iv) objects allocated per frame where the browser allows (or Graphics commands per
      frame); (v) the ship folder's size. Prints a table and writes JSON. Commit the tools.
      *Done 13 Dec, 33a9b7a.* tools/perf/lib.mjs (the real game served as the suite serves it, engine with
      cinderking/ over it; Math.random seeded before any page script), shots.mjs (14 screens: title, walk-brindlemere, talk-face,
      start-menu, bag, gear, sheet, journal, bookshelf, book-open, worldmap, fight-tray, catacombs-dark, sunken-room; `--compare`,
      `--compare-only`, `--only`), probe.mjs. No test to fail: tools only. Checked: two runs of shots.mjs, 10 screens identical,
      start-menu 64 px, walk-brindlemere 256 px, sunken-room 144 px, fight-tray 3.6 % (dice rolling): that is the noise to beat.
      First probe on b8b749d+: (i) dev 133 requests / 4.9 s to the title at 100 ms, ship 67 / 3.6 s; (ii) update 0.1-0.2 ms, step
      1.0-1.4 ms a frame on this PC (headless, no GPU: rendering is mostly off the clock, so F2/F8 are judged by (iv) and shots);
      (iii) walk.refresh after a talk in the Catacombs 37.5 ms; (iv) heap rise ~410-430 KB a frame walking (17 KB on the idle
      title), 266-272 Graphics commands a frame; (v) ship 379 files, 13 MB, bundle 492 KB.
- [x] **0.2 The baseline.** Run the whole fast suite, the screenshots, the probe and `node tests/chapter1-play.mjs`, all on the
      current code. Save them in logs/audit/baseline/ (logs/ is ignored by git; also copy the summary numbers into this tick so
      they survive). Known before: fast suite 72 pass, 0 fail (with the content); chapter1-play stops at step 22, the Ash Shade.
      *Done 13 Dec at 33a9b7a, in logs/audit/baseline/.* **Fast suite:** 72 pass, 0 fail, 46 waiting, 33 retired, 1236 s.
      **chapter1-play:** now passes steps 1-23 (the grass to level 3 in 54 walks; the Ash Shade won at 20/28 HP, L3 xp1223; the
      Captain's tomb) and stops at **step 24, the camp's acolytes**: "still busy after 400 presses (mode battle)" at catacombs
      10,31, after the second Choir Acolyte's line; 4 losses on the way (26 min). **Shots:** 14 screens; a second run against the
      first: 11 identical, start-menu 56 px, sunken-room 144 px, fight-tray 3.6 % (shots-noise.txt). **Probe** (probe.json,
      probe-talk.json): (i) dev 133 requests / 4878 ms to the title at 100 ms per request, ship 67 / 3626 ms; (ii) Brindlemere
      update 0.18 ms, step 1.58 ms, worst 3.4; Catacombs 0.10 / 1.09 / 1.7; (iii) after a talk in the Catacombs: refresh 49.8 ms of
      which **fx.overlay 47.4 ms** (median of 5; the refresh alone is two-humped, 37 or ~200 ms, as it waits for walkers' steps,
      so the probe now times the overlay on its own); (iv) heap rise 418 / 417 KB a frame walking (17 KB on the idle title), 266 /
      272 Graphics commands a frame; (v) ship 379 files, 13 MB, bundle 492 KB.

## Batch A: what ships (build and test site)

- [x] **A1 Ship only what the game uses.** engine/build.mjs ~92-93 copies the whole `data/` and `assets/` (`fs.cpSync(content/data,
      out/data, {recursive})`), so the site served data/story/story-tree-1.html and -P.html (the whole story), data/story/
      emit-engine-report.md (local paths), data/story/items.P.json, items.1.json and assets/voice/manifest.json. Copy from what
      game.json names (files, packs, maps -> data/maps/<id>.tmj and their images, srd, overlays, world/vistas/animals...) or a deny
      list (*.html, *.md except CREDITS.md and ATTRIBUTION.md, manifest.json, items.*.json, *report*). Test: build to a temp folder,
      assert none of those files is there, and boot the shipped build headless to the title. Also consider tools/story/compile.py
      (~584, ~614) writing its reports outside cinderking/data, only if the author's tools do not read them there (check docs/WHERE.md).
      *Done 13 Dec (the A1 commit after 04bbf03).* A deny list in engine/build.mjs (leftOut, used as cpSync's filter): *.html,
      *.md except CREDITS.md/ATTRIBUTION.md, *report*, manifest.json, data/story/items.*.json. compile.py left as it is: its reports
      and trees are read in place by tools/story (compile.py, item_stories.py, tests) and tools/voice/make.py. Test r60: **failed on
      the old build** (8 checks: the 6 files shipped, other notes under data/, a report), **passes** now (also every voice of
      audio.json still shipped; the build boots to the title, no page errors). r13 PASS (laid-out copy with plans/), data-check all
      good, suite credits+data 9 pass, lift 23 pass. Shipped data/story/ now holds only P.json and 1.json.
- [x] **A2 The test hook's cheat actions out of shipped builds.** main.js ~10 and ~438 install the hook always; hook.js ~303-478
      offers addGold, addItem, grantXp, setFlag, setQuest, travel, winBattle, forceDefeat, save, load to anyone with the console.
      Keep the read-only getters; install `actions` only in test and dev builds (an esbuild define, true for tests/run.mjs --bundle
      and the dev page, false in ship) or with `?test` in the URL. Every harness (tests/*.mjs, _game.mjs, chapter1-play.mjs) must
      still get actions: run a sample of each. Test: the ship bundle has no `actions` on window.__game.
      *Done 13 Dec (the A2 commit after fd9664c).* build.mjs bundle(..., {ship: true}) adds `--define:ENGINE_SHIP=true` for the
      full build only (--bundle-only stays a test build); hook.js returns before `actions` when ENGINE_SHIP and no `?test`;
      tests/lib/harness.mjs Session.open always adds `?test` (lift's tests drive built folders); tools/perf already did. Test r61:
      **failed on the old build** ("typeof __game.actions is object"), **passes** (ship: none, reads kept; ship?test: actions;
      module page: actions). Harness samples: r59 and r22 (_game.mjs / review page), r13, lift+credits+data 32 pass. The `--bundle`
      sample could not run: tests/run.mjs --bundle serves the stale engine/dist/game.js of 2 Dec and every test WAITs on missing
      capabilities, the same on the old code: that is A4's finding, checked again there.
- [x] **A3 Minify, and the site's own page.** build.mjs ~44 has no `--minify` (504 KB -> 264 KB measured). Minify ship builds,
      keep an unminified option, no source maps. Let build.mjs use the game's web/index.html (cinderking/web/index.html, the test
      site's page) when present, so a deploy needs no hand copy; keep whatever page the handheld uses (check its launcher). Update
      cinderking/web/README.md and memory netlify-test-site.md's redeploy steps.
      *Done 13 Dec (the A3 commit after aa16a30).* build.mjs: `--minify` on the full build (dist/game.js 503,731 -> 264,387
      bytes), `--no-minify` to keep it readable, no source map; `--web` writes <game>/web/index.html as index.html (the handheld's
      page, the bundle page, stays the default: Powerboat opens ship/index.html); cinderking/package.json `npm run web` ->
      engine/ship-web (ignored). Test r62: **failed on the old build** (unknown --no-minify), **passes** (minified < 70 %, no
      .map, plays to the walk, --web page = web/index.html and reaches the title). r60, r61, r13, lift 23 pass. cinderking/web/
      README.md and memory netlify-test-site.md now say `npm run web` + `netlify deploy --dir engine/ship-web`.
- [x] **A4 Tests run today's engine.** tests/run.mjs ~61-67 builds a bundle only when engine/dist/game.js is missing; that file is
      from 2 Dec, so `--bundle` tests ran an 11-day-old engine. Always build fresh (call build.mjs's bundle step; one esbuild line,
      not two). Delete engine/dist/. engine/package.json `"ship": "node build.mjs --content . --out ship"` cannot work (no data/ in
      engine/): fix or remove. Then run the suite with --bundle once and record it. **End of batch A: full suite.**
      *Done 13 Dec (the A4 commit after e6467c1).* tests/run.mjs --bundle always builds into a temp folder with the engine's
      build.mjs --bundle-only (a test build; esbuild directly only for an engine without build.mjs); engine/dist/ deleted (ignored;
      `npm run bundle` may write it again for the dev page, nothing in the tests reads it). engine/package.json ship:
      `--content ${GAME_DIR:-.}` (the laid-out copy still uses ., from engine/: GAME_DIR=../cinderking; a first try named
      ../cinderking in the script and lift.boundary caught it). Test r63: **failed on the old code** (ui.title.new WAITed on the
      planted stale bundle; npm run ship: "engine is not a game folder"), **passes**. **Batch A end:** full fast suite
      (logs/audit/suite-A.txt) 71 pass, 1 fail = lift.boundary on the first package.json, fixed and rerun PASS -> 72 as the
      baseline; **--bundle** (suite-A-bundle.txt), for the first time on today's engine: the same 71 + lift.boundary (run began
      before the fix) -> 72 pass, 0 fail, 46 waiting (before: every test WAITed on the 2 Dec bundle). r13 PASS, data-check good.

## Batch B: the walk and scripts (bugs a player can feel)

- [x] **B1 Busy must nest (high).** systems/walk.js enter() ~214 `_busy = true` ... ~277-279 `finally { _busy = false; }`. When
      enter runs inside a script (the rope `cat-shaft` travels to sunken-room#foot; main.js `travel` ~175; defeat.fall
      defeat.js ~59; scene p5-storm), it clears the outer press's busy: during afterScript's fade-in a held arrow starts steps, and
      from then on 150 ms repeats start new steps inside 180 ms steps, so steps overlap for as long as the arrow is held (jerky,
      faster walk; A and Start accepted mid-step). Reproduced by the audit with real walk/runner/triggers/input and stub map/fx.
      Fix: a depth counter (`busy = () => depth > 0`) or save and restore in enter. Test (r60): travel from a script with an arrow
      held; no two steps overlap.
      *Done 13 Dec (the B1 commit after ee0cb27).* enter() saves `_busy` on entry and restores it in its finally (save and restore
      rather than a depth counter: enter is the only nested setter). Test r64 (the real game, the rope down catacombs#shaft, Yes,
      ArrowDown held, the sunken room's arrival thought read through): **failed on the old code** (40 of 180 frames of the press's
      script with walk.busy() false), **passes** (0 frames; the held arrow at most a cell a step). r17, r19, r21, r22, r38, r53,
      r59 PASS; data-check good; suite ui+story 29 pass, 0 fail.
- [x] **B2 No step after a fight.** walk.js ~292-294 keeps an arrow pressed mid-step in `pending`; ~568-572 replays it at the end
      of press with no look at `fought`. In the tall grass nearly every step has a pending arrow (repeat 150 ms < step 180 ms), so
      after a fight from that step Rowan takes one more step himself and can roll another fight. Same after an approach talk. Fix:
      clear pending when a fight, approach or script ran in the press. Test.
      *Done 13 Dec (the B2 commit after ffdc400).* press: the kept arrow is taken only `if (!fought)`; `fought` is set by an
      encounter and by a reach trigger (a foe in sight's approach), so both drop it; scripts run by closed gates/exits return before
      a step and keep nothing (pending is only set mid-step). Test r65 (real game, Thornwood `wild`, ArrowRight held 240 ms, the roll
      forced once, the fight won after its intro, the first fight's (i) help read): **failed on the old code** (at 4,13 after a
      fight begun at 3,13), **passes**. r17, r19, r21, r53, r59, r64 PASS; data-check good; suite ui+story 29 pass, 0 fail.
      Noticed, not fixed here: the hook's winBattle during a fight's intro leaves the fight open (the test waits for the intro);
      battle.arena stays in the hook after a fight (read battle.active).
- [x] **B3 A foe in sight that never came is not used up.** systems/triggers.js ~21-23 marks a `once` trigger used when it is
      queued; approach (walk.js ~185) returns early if the person is not there. Two foes in sight queued on one step, the first
      wins: Rowan wakes at home, the second finds nobody and is lost for good (Chapter 1 has 13 such triggers, within 3). Also
      walkBeside (~189) has no try/catch: no path beside Rowan -> "no path" thrown through drain, afterScript and press; the trigger
      used, refresh/HUD/fade-in skipped; on an `enter` approach (approach-maren) the screen stays black. Fix: mark approach triggers
      used when they play; no path -> the talk or fight plays from where they stand. Tests for both.
      *Done 13 Dec (the B3 commit after 5e4aba5).* triggers.js fire: approach triggers are no longer marked used when queued and are
      not queued twice; drain: one whose person is not on this map is skipped (kept), else marked used (if `once`) and played.
      walk.approach: walkBeside in try/catch (console.warn), the talk plays where they stand. Test r66 (real game): (b) approach-maren
      on entering the cottage with walkBeside made to throw "no path"; (a) r59's two acolytes, the first fight lost. **Failed on the
      old code** (4 checks: no talk, enter threw "no path", both cat-aco-*-sees used, the second never queued again), **passes**.
      r4, r17, r20, r21, r47, r53, r59, r64, r65 PASS; data-check good; suite ui+story 29 pass, 0 fail.
- [x] **B4 A fight inside a fight's win or lose branch** deadlocks: main.js ~226-232 `if (!inner) inner = createRunner(...);
      await inner.run(branch);` and runner.js ~95-106 queues when running. Latent (no content does it yet). Give the runner a way
      to run steps in place (runner.sub / runInPlace) and use it. Test with a two-phase battle script.
      *Done 13 Dec (the B4 commit after 48345c5).* runner.js returns `inPlace` (its runInPlace: the table and conditions, no queue);
      main.js's battle handler runs the branch with engine.runner.inPlace; the inner runner is gone. Test r67 (real game: {battle,
      win: [{battle, win: [set-flag]}]}, both fights won after their intros): **failed on the old code** (both fights won, the script
      never ended, the runner stayed running), **passes**. r4, r20, r22, r33, r34, r35, r37, r59, r66 PASS; data-check good; suite
      ui+story 29 pass. **Found red, not from this round:** r36-defeat-robbed fails the same at 9622b7b (before the loop): "Cannot
      read properties of undefined (reading 'isBlack')": its battle stand-in engine has no fx, which defeat.js reads since 79ee597
      (12 Dec). Not in the suite (the pipeline runs review tests). Fixed in H6 with the stand-ins (noted there).
- [x] **B5 One helper to run a script and its after-work.** Gate, lock, exit, block and door scripts run without afterScript
      (walk.js ~49, ~460, ~478-479, ~508-509; the thing branch ~394-398): no HUD refresh, people or light refresh, level sheet,
      fade-in or drain. Latent today. runScript(steps) = run + afterScript, used at every call site. Test with a gate that gives an
      item and fades.
      *Done 13 Dec (the B5 commit after 9196134).* walk.js runScript(steps) = runner.run + afterScript, used by throughDoor's lock,
      the step's shut door, closed exit and closed block (their `if (closed.refresh) await refresh()` folded in: afterScript
      refreshes). The thing branch already ran afterScript (it marks `once` between, so left as it was). passage.js shutBy still
      returns `refresh` (no reader now). Test r68 (real game: a gate on Brindlemere's north exit, do: give 7 gold, fade out):
      **failed on the old code** (the screen left black), **passes**. r4, r17, r19, r21, r47, r53, r64, r65, r66 PASS; data-check
      good; suite ui+story 29 pass, 0 fail.
- [x] **B6 Script fights fire the tips.** walk.js ~550-555 fires `win`, `level`, `hurt` only for random fights; foes in sight,
      bosses and the cellar rats do not, so tip-first-win, tip-level, tip-hurt wait for a later random fight. One function used by
      both paths (in a script they queue and afterScript drains). Check in the real game that each tip plays once, in order, after
      the first fight of any kind. Story text unchanged.
      *Done 13 Dec (the B6 commit after d5bd6f3).* systems/battle.js `told(engine, {foe, result, levelBefore})` fires win, level,
      hurt; walk.js's encounter and main.js's battle handler (before its win/lose branch) both call it; they queue and the walk's
      afterScript, or the drain a foe in sight's fight runs inside, plays them. Test r69 (real game: a `reach` trigger's script
      fight one XP short of level 2, then a second at 1 HP, the level sheet closed between): **failed on the old code** (no tip),
      **passes** (each once, win, level, hurt). r4, r20, r22, r33-r35, r37, r53, r59, r65-r67 PASS; data-check good; suite
      ui+story 29 pass. Seen on the way: the level-up heals to full (hurt cannot follow a fight that levels): that is C5.
- [x] **B7 Errors do not vanish or lock.** input.js ~74-77 `t.press(action);` drops the walk press's promise (every script error is
      an unhandled rejection, invisible on the handheld): catch, log, fade in if black. runner.js ~84-88: set `running_ = false`
      before `input.pop(mode)` (a throwing pop would lock every later run). walk.js enter ~235-240: a throw after fade('out') fades
      back in before rethrowing. Tests that force each throw.
      *Done 13 Dec (the B7 commit after c77049d).* input.js press: a mode's press promise that rejects goes to `input.onFail(e,
      action)` (main.js: console.error, and fade in when black and no script runs), else console.error. runner.js: running_ =
      false before input.pop. walk.enter: catch -> fade in when black and no script runs, rethrow. Test r70 (real game; each throw
      forced: A on a thing whose script fades out then has an unknown command; a mode pushed over the runner's during a run;
      entering brindlemere#r70-no-such-spot): **failed on the old code** (5 checks: unhandled rejection, left black, runner left
      running, a later run stuck, left black after enter), **passes**. r4, r12, r17, r19-r22, r47, r53, r57, r64-r69 PASS;
      data-check good; suite ui+story 29 pass. Left: when the runner's pop throws, its mode stays in the input stack (input has no
      remove); not in this round's scope (no content does it; a pop that throws is itself a bug elsewhere).
- [x] **B8 Continue survives a changed map.** store.js readSave ~158-164 resets a dropped map to `{map, spot, x:null, y:null}`, but
      main.js continueGame ~529 passes it to walk.enter (~223), which throws "not a place" for null x/y: the player is stuck after
      the title. Enter `map#spot` when x is null (also hook.js ~474). After loading, a saved cell that is no longer walkable (map
      redrawn) falls back to the start spot. Tests: a save on a dropped map; a save on a cell made solid. **End of batch B: full suite.**
      *Done 13 Dec (the B8 commit after be53168).* walk.enterSaved(at): no map -> the start; no cell -> `map#spot`; a cell whose
      kind (the map read with loadMap, not drawn) is solid or water -> the start spot (console.warn); else enter(at). main.js
      continueGame and hook.js load use it. Test r71 (real game; the save edited in storage; Continue via main.js continueGame
      and the hook's load): **failed on the old code** (3 checks: both threw "not a place", he stood in a wall at 0,0), **passes**.
      r4, r17, r19, r21, r22, r26, r28, r64, r70 PASS; data-check good. **End of batch B:** the full fast suite (module page)
      72 pass, 0 fail, 46 waiting, 33 retired, 1235 s (logs/audit/suite-B.txt), as the baseline (72 pass). Nothing newly red.

## Batch C: fights and the D&D rules (changes balance: the author decided)

- [x] **C1 The simulator sees every kind of player.** tools/arena/sim.mjs ~41 only has bots that withhold A while the foe
      recovers. Add `mash` (A every step, no walking, no withholding, like tests/chapter1-play.mjs ~42 `t.A(120)`) and `mash9`
      (A every 9 steps). Its hero is unarmed and unarmoured (worn {}, damage "4", AC 12): add `--gear` with the kit a player really
      has at each level in Chapter 1 (from the shops and loot in cinderking/data/story/P.json and 1.json). Move the pure
      `arenaInput` out of systems/arena.js (~37-77) to core/ so the sim no longer imports the screen. Write the table: every
      Chapter 1 foe (thornreach-dead, giant-rat, choir-acolyte, wolf, tomb-spider, stirge, rat, risen, ash-shade, gravecaller,
      gate-warden...) x bots (stand, step, mash, mash9) x levels 1-4, with and without gear, 300 fights each. Save it as
      logs/audit/balance-before.md and its numbers in this tick. Audit's numbers at level 3, no gear: thornreach-dead stand 97%,
      mash 0%, mash9 1%; giant-rat 100/0/3; choir-acolyte 100/0/4; wolf 96/19/16; tomb-spider 100/22/35; stirge 100/24/39; rat and
      risen (20 ft) 100% all.
      *Done 13 Dec (the C1 commit after 4eacf43).* engine/core/arena-input.js holds arenaInput (pure; systems/arena.js re-exports
      it). sim.mjs: players stand, roll, step, mash (A every step, no walking), mash9 (A every 9 steps); --gear: the Chapter 1 kit
      from the story's gives (the Prologue chest: rapier, leather-armor, shield; studded-leather-armor from level 3, the Catacombs
      vaults; the shop sells nothing better); --table. Test r72: **failed on the old code** (5 checks), **passes**. r33-r35, r37,
      r67, r69 PASS; fight-tray shot as the baseline (16008 px, its own noise); data-check good; suite ui+story+balance 32 pass.
      The table (300 fights a cell, 43 s; logs/audit/balance-before.md), each cell stand / step / mash / mash9 % won, L1 L2 L3 L4:
      No gear:
        | ash-shade | 71 / 1 / 13 / 2 | 84 / 4 / 13 / 4 | 93 / 14 / 13 / 6 | 97 / 36 / 13 / 9 |
        | choir-acolyte | 91 / 72 / 0 / 4 | 99 / 96 / 0 / 4 | 100 / 100 / 0 / 4 | 100 / 100 / 0 / 4 |
        | crypt-leech | 95 / 42 / 23 / 29 | 99 / 78 / 24 / 33 | 100 / 95 / 24 / 39 | 100 / 99 / 25 / 43 |
        | fox | 100 / 97 / 50 / 70 | 100 / 100 / 54 / 78 | 100 / 100 / 56 / 85 | 100 / 100 / 61 / 91 |
        | gate-warden (B) | 4 / 3 / 0 / 0 | 23 / 11 / 0 / 0 | 46 / 32 / 0 / 0 | 63 / 49 / 0 / 0 |
        | giant-rat | 96 / 91 / 0 / 3 | 100 / 100 / 0 / 3 | 100 / 100 / 0 / 3 | 100 / 100 / 0 / 3 |
        | giant-wolf-spider | 81 / 16 / 18 / 12 | 97 / 49 / 20 / 25 | 100 / 78 / 22 / 35 | 100 / 93 / 22 / 42 |
        | gravecaller (B) | 27 / 7 / 0 / 0 | 53 / 24 / 0 / 0 | 73 / 49 / 0 / 0 | 85 / 66 / 0 / 0 |
        | ham-thief | 92 / 83 / 0 / 2 | 99 / 98 / 0 / 2 | 100 / 100 / 0 / 2 | 100 / 100 / 0 / 2 |
        | rat | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | risen | 98 / 90 / 91 / 84 | 100 / 99 / 100 / 99 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | stirge | 95 / 42 / 23 / 29 | 99 / 78 / 24 / 33 | 100 / 95 / 24 / 39 | 100 / 99 / 25 / 43 |
        | stray-dog | 95 / 22 / 29 / 35 | 100 / 64 / 29 / 40 | 100 / 88 / 30 / 44 | 100 / 98 / 31 / 48 |
        | thornreach-dead | 71 / 41 / 0 / 1 | 90 / 79 / 0 / 1 | 97 / 93 / 0 / 1 | 100 / 99 / 0 / 1 |
        | tomb-spider | 81 / 16 / 18 / 12 | 97 / 49 / 20 / 25 | 100 / 78 / 22 / 35 | 100 / 93 / 22 / 42 |
        | wolf | 71 / 2 / 18 / 10 | 89 / 12 / 18 / 14 | 96 / 33 / 19 / 16 | 99 / 51 / 19 / 18 |
      The Chapter 1 kit:
        | ash-shade | 84 / 19 / 33 / 28 | 94 / 48 / 35 / 38 | 99 / 72 / 43 / 50 | 99 / 86 / 45 / 59 |
        | choir-acolyte | 98 / 95 / 0 / 16 | 100 / 100 / 0 / 18 | 100 / 100 / 0 / 31 | 100 / 100 / 0 / 38 |
        | crypt-leech | 97 / 58 / 39 / 50 | 99 / 85 / 42 / 57 | 100 / 98 / 52 / 75 | 100 / 99 / 57 / 79 |
        | fox | 100 / 98 / 76 / 89 | 100 / 100 / 82 / 95 | 100 / 100 / 91 / 98 | 100 / 100 / 95 / 100 |
        | gate-warden (B) | 52 / 39 / 0 / 1 | 79 / 67 / 0 / 1 | 93 / 89 / 0 / 2 | 96 / 96 / 0 / 3 |
        | giant-rat | 99 / 96 / 0 / 13 | 100 / 100 / 0 / 14 | 100 / 100 / 0 / 24 | 100 / 100 / 0 / 29 |
        | giant-wolf-spider | 95 / 54 / 43 / 55 | 99 / 80 / 49 / 66 | 100 / 98 / 62 / 81 | 100 / 100 / 68 / 89 |
        | gravecaller (B) | 69 / 43 / 0 / 7 | 91 / 71 / 0 / 7 | 96 / 88 / 0 / 11 | 99 / 95 / 0 / 12 |
        | ham-thief | 97 / 95 / 0 / 10 | 100 / 99 / 0 / 12 | 100 / 100 / 0 / 22 | 100 / 100 / 0 / 25 |
        | rat | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | risen | 100 / 97 / 99 / 98 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | stirge | 97 / 58 / 39 / 50 | 99 / 85 / 42 / 57 | 100 / 98 / 52 / 75 | 100 / 99 / 57 / 79 |
        | stray-dog | 99 / 55 / 52 / 60 | 100 / 89 / 56 / 70 | 100 / 99 / 67 / 84 | 100 / 100 / 70 / 87 |
        | thornreach-dead | 94 / 83 / 0 / 9 | 99 / 97 / 0 / 11 | 100 / 100 / 0 / 19 | 100 / 100 / 0 / 21 |
        | tomb-spider | 95 / 54 / 43 / 55 | 99 / 80 / 49 / 66 | 100 / 98 / 62 / 81 | 100 / 100 / 68 / 89 |
        | wolf | 86 / 24 / 35 / 38 | 96 / 56 / 37 / 47 | 99 / 82 / 45 / 58 | 100 / 93 / 48 / 65 |
      Read: mashing never beats standing in any cell; it loses outright to most foes with a recover (0% against thornreach-dead,
      giant-rat, choir-acolyte, ham-thief, both bosses); with the kit the bosses are 52/79/93/96 (gate-warden) and 69/91/96/99
      (gravecaller) for timing.
- [x] **C2 Rowan's lunge** (the author: "I like this. We don't want to reward people hitting A all the time"). core/arena.js ~165:
      the hero's swing lands only if `dist(h, f) <= h.moves.reach`; the foe's strike gets `f.moves.reach + f.moves.overreach`
      (~255); after striking the foe recovers back to reach + BACK (~260-266) and the round clocks lock in step, so mashing never
      lands. Give the hero an overreach equal to the lunge the screen already draws (layouts.arena.lunge, 8 px; or a battle.json
      knob). **Must hold:** for every foe and level, mash <= stand (timing is never worse than mashing). Audit's measurement with
      +9 px: thornreach-dead mash 84%, stand 97%; wolf 72/96. Rerun C1's table; if mashing ever beats timing, reduce the allowance
      or add a short recover-hold to the foe, and say which. Test: a core test that a hero within reach + overreach at the strike
      frame rolls.
      *Done 13 Dec (the C2 commit after 957683d).* core/arena.js: hero moves.overreach (checked, left out 0); the swing lands, and
      `aim` is set, within reach + overreach. core/arena-input.js: the hero's overreach is layouts.json arena.lunge (8 room px,
      what the screen draws), battle.json arena.hero.overreach over it when written (it is not). No recover-hold or smaller
      allowance was needed. Test r73 (node: a swing landing lunge-2 px beyond his reach rolls, lunge+4 misses; the table at 100
      a cell has mash <= stand): **failed on the old code** (the swing within the lunge missed), **passes**. r33-r35, r37, r65,
      r67, r69, r72 PASS; suite ui+story+balance+engine 33 pass. Table rerun (300 a cell; logs/audit/balance-C2.md), stand / step /
      mash / mash9, L1 L2 L3 L4:
      No gear:
        | ash-shade | 71 / 1 / 23 / 52 | 84 / 4 / 38 / 70 | 93 / 14 / 56 / 82 | 97 / 36 / 74 / 89 |
        | choir-acolyte | 91 / 72 / 52 / 51 | 99 / 96 / 92 / 89 | 100 / 100 / 100 / 98 | 100 / 100 / 100 / 100 |
        | crypt-leech | 95 / 42 / 87 / 95 | 99 / 78 / 97 / 99 | 100 / 95 / 100 / 100 | 100 / 99 / 100 / 100 |
        | fox | 100 / 97 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | gate-warden (B) | 8 / 3 / 0 / 0 | 24 / 11 / 1 / 0 | 48 / 32 / 1 / 3 | 64 / 49 / 2 / 7 |
        | giant-rat | 96 / 91 / 84 / 83 | 100 / 100 / 100 / 97 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | giant-wolf-spider | 81 / 16 / 52 / 71 | 97 / 49 / 85 / 90 | 100 / 78 / 96 / 98 | 100 / 93 / 100 / 100 |
        | gravecaller (B) | 27 / 7 / 2 / 3 | 53 / 24 / 2 / 9 | 73 / 49 / 7 / 16 | 85 / 66 / 19 / 23 |
        | ham-thief | 92 / 83 / 47 / 54 | 99 / 98 / 94 / 87 | 100 / 100 / 100 / 99 | 100 / 100 / 100 / 100 |
        | rat | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | risen | 98 / 90 / 98 / 86 | 100 / 99 / 100 / 99 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | stirge | 95 / 42 / 87 / 95 | 99 / 78 / 97 / 99 | 100 / 95 / 100 / 100 | 100 / 99 / 100 / 100 |
        | stray-dog | 95 / 22 / 82 / 90 | 100 / 64 / 97 / 98 | 100 / 88 / 100 / 100 | 100 / 98 / 100 / 100 |
        | thornreach-dead | 71 / 41 / 11 / 29 | 90 / 79 / 46 / 51 | 97 / 93 / 85 / 77 | 100 / 99 / 98 / 90 |
        | tomb-spider | 81 / 16 / 52 / 71 | 97 / 49 / 85 / 90 | 100 / 78 / 96 / 98 | 100 / 93 / 100 / 100 |
        | wolf | 71 / 2 / 27 / 56 | 89 / 12 / 50 / 76 | 96 / 33 / 72 / 88 | 99 / 51 / 87 / 94 |
      The Chapter 1 kit:
        | ash-shade | 84 / 19 / 52 / 79 | 94 / 48 / 78 / 90 | 99 / 72 / 93 / 96 | 99 / 86 / 97 / 98 |
        | choir-acolyte | 98 / 95 / 90 / 88 | 100 / 100 / 99 / 99 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | crypt-leech | 97 / 58 / 91 / 97 | 99 / 85 / 98 / 99 | 100 / 98 / 100 / 100 | 100 / 99 / 100 / 100 |
        | fox | 100 / 98 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | gate-warden (B) | 54 / 39 / 10 / 21 | 79 / 67 / 30 / 43 | 93 / 89 / 66 / 70 | 96 / 96 / 84 / 82 |
        | giant-rat | 99 / 96 / 94 / 93 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | giant-wolf-spider | 95 / 54 / 83 / 94 | 99 / 80 / 97 / 100 | 100 / 98 / 100 / 100 | 100 / 100 / 100 / 100 |
        | gravecaller (B) | 69 / 43 / 19 / 30 | 91 / 71 / 40 / 51 | 96 / 88 / 72 / 77 | 99 / 95 / 89 / 89 |
        | ham-thief | 97 / 95 / 86 / 84 | 100 / 99 / 99 / 98 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | rat | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | risen | 100 / 97 / 100 / 99 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
        | stirge | 97 / 58 / 91 / 97 | 99 / 85 / 98 / 99 | 100 / 98 / 100 / 100 | 100 / 99 / 100 / 100 |
        | stray-dog | 99 / 55 / 94 / 99 | 100 / 89 / 100 / 100 | 100 / 99 / 100 / 100 | 100 / 100 / 100 / 100 |
        | thornreach-dead | 94 / 83 / 68 / 70 | 99 / 97 / 93 / 90 | 100 / 100 / 99 / 99 | 100 / 100 / 100 / 100 |
        | tomb-spider | 95 / 54 / 83 / 94 | 99 / 80 / 97 / 100 | 100 / 98 / 100 / 100 | 100 / 100 / 100 / 100 |
        | wolf | 86 / 24 / 61 / 82 | 96 / 56 / 86 / 92 | 99 / 82 / 96 / 97 | 100 / 93 / 100 / 100 |
      Read: **mash <= stand in every cell** (the rule). Mashing now lands (wolf L3 no gear 19% -> 72%, stand 96% as before;
      thornreach-dead 0% -> 85%); timing is the same or a little better (gate-warden kit L1 52 -> 54). mash9 equals stand in some
      saturated cells and is one point over it in one row (giant-wolf-spider and tomb-spider, the same block, kit L2: 100 vs
      99): within 300-fight noise; the rule names mash.
- [x] **C3 Weakness, resistance and immunity** (the author: "Follow them"). core/battle-rules.js ~116-140 strike() takes no
      damage type; nothing reads vulnerable/resistant/immune (grep finds none). From srd/monsters.json: thornreach-dead vulnerable
      to bludgeoning; ash-shade resists bludgeoning, piercing and slashing from nonmagical attacks. Pass the weapon's damage type
      (from srd/items.json; magic weapons count as magical) and apply x2, x0.5 (round down), x0. The dice tray shows the result
      (a word such as "weak!" or "resists" only if the layout already has a place; otherwise just the number). Core tests per case.
      *Done 13 Dec (the C3 commit after a698f09).* battle-rules.js damageFactor(defender, type, magical): immune 0, else resist
      x0.5 and vulnerable x2 (both: 1); "bludgeoning, piercing, and slashing from nonmagical weapons[ that aren't silvered or
      adamantine]" covers those three types from a weapon that is not `kind: magic` (the game has no silvered or adamantine
      weapon). strike() applies it (floor) when the attacker has a type and returns `mult`; the menu battle and the arena pass
      Rowan's damageType/magical (derive: the weapon's damage_type, bare hands bludgeoning; magical = kind magic); newArena keeps
      the foe's immune/resist/vulnerable (arenaInput passes them). The tray ends "= dmg": the number shows the result; no layout
      place for a word, so none. Foes' attacks on Rowan unchanged (he has no traits). Test r74: **failed on the old code** (19
      checks), **passes**. r4, r7, r33-r35, r37, r58, r69, r72, r73 PASS; data-check good; suite ui+story+balance+engine 33 pass.
      Table (300 a cell; logs/audit/balance-C3.md), the rows that moved (others as C2):
      No gear:
        | ash-shade | 26 / 0 / 4 / 9 | 53 / 0 / 9 / 21 | 74 / 0 / 16 / 36 | 86 / 2 / 26 / 50 |
        | gate-warden (B) | 0 / 0 / 0 / 0 | 1 / 0 / 0 / 0 | 3 / 0 / 0 / 0 | 10 / 2 / 0 / 0 |
        | thornreach-dead | 88 / 73 / 62 / 64 | 98 / 94 / 95 / 89 | 100 / 100 / 99 / 98 | 100 / 100 / 100 / 100 |
      The Chapter 1 kit:
        | ash-shade | 61 / 4 / 33 / 52 | 84 / 15 / 49 / 75 | 95 / 40 / 72 / 88 | 98 / 58 / 84 / 94 |
        | gate-warden (B) | 14 / 8 / 1 / 1 | 42 / 23 / 3 / 7 | 69 / 51 / 7 / 21 | 83 / 78 / 16 / 36 |
        | thornreach-dead | 94 / 83 / 68 / 70 | 99 / 97 / 93 / 90 | 100 / 100 / 99 / 99 | 100 / 100 / 100 / 100 |
      Read: the rapier is halved by the Ash Shade (kit L1 84 -> 61) and the Gate-Warden (kit L3 93 -> 69); bare hands bludgeon
      thornreach-dead (no gear L1 71 -> 88). For C6.
- [x] **C4 Multiattack and the right attack.** core/arena.js ~81, ~119, ~132 and battle-rules use `F.attacks[0]` only, one attack
      per round. Gate-warden (wight, CR 3): multiattack, two attacks; its attacks[0] is Life Drain, not the longsword. Gravecaller
      (CR 2): multiattack. Read each monster's multiattack text, make the named attacks per tell (each its own roll, each shown in the
      tray), and choose the right attack when there is no multiattack. Life Drain's max-HP reduction only if the engine has a place
      for it; otherwise its damage only, and say so. Core tests.
      *Done 13 Dec (the C4 commit after 77f7452).* battle-rules.js turnAttacks(monster, isRanged): "makes N <name|melee> attacks
      [or ...]" -> the first choice with a melee attack of that name, N times; "use its X in place of one Y attack" -> X first;
      else the first melee attack once; a bow (rangedIn: the item's SRD category says ranged) is never chosen beside a melee one.
      Arena: foe.turn from arenaInput; at the strike the first rolls, each next one right after the hold before it (its own roll
      event, `attack` named, so the tray shows each). Menu battle: opts.turn, foeTurn makes each until he falls; its _hero now
      carries damageType/magical (C3 had missed the menu battle). **Data:** srd/monsters.json's wight and gate-warden (the Wight
      copied) lacked the SRD Longsword (+4, 1d8+2 slashing): restored. Life Drain's max-HP drop: no place in the engine, its
      damage only. Test r75: **failed on the old code** (12 checks), **passes**; the Gate-Warden in the real game rolls one after
      another, no page errors. r7, r33-r35, r37, r69, r72-r74 PASS; data-check good; suite ui+story+balance+engine+data 35 pass.
      Table (300 a cell; logs/audit/balance-C4.md), the rows that moved:
      No gear:
        | gate-warden (B) | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
        | gravecaller (B) | 7 / 1 / 0 / 0 | 22 / 2 / 0 / 0 | 36 / 7 / 0 / 0 | 54 / 15 / 0 / 1 |
      The Chapter 1 kit:
        | gate-warden (B) | 3 / 0 / 0 / 0 | 7 / 0 / 0 / 0 | 18 / 5 / 1 / 0 | 29 / 14 / 1 / 1 |
        | gravecaller (B) | 41 / 19 / 2 / 9 | 64 / 38 / 9 / 14 | 82 / 62 / 25 / 29 | 89 / 77 / 46 / 44 |
      Read: two attacks a turn make the bosses much harder (Gate-Warden kit L3 69 -> 18, Gravecaller kit L3 96 -> 82). For C6.
- [x] **C5 Level-up HP by the rules** (the author: "Follow the rules"). core/hero.js ~208 grantXp sets `hero.hp = _maxHp(...)`.
      SRD: the maximum rises by the gain; current HP rises by the same amount; no full heal. Also hero.js ~77-80 adds Bracers of
      Defense's ac_bonus always; srd/items.json says `only_if: "no armor and no shield"` (plate + shield + bracers gives 22, SRD 20):
      make only_if structured and honour it in derive and statcard. A shield without ac_bonus: hero.js ~73 gives +0, itemfacts ~168
      prints +2: make them agree (+2). Update tests that expected the full heal, and say which.
      *Done 13 Dec (the C5 commit after e1449af).* hero.js grantXp: current HP += the new maximum - the old (null, full, stays
      null). hero.js effectHolds(effect, hero): only_if {slot: false|true} (an object, else refused); derive and statcard.js use
      it; Bracers of Defense's only_if is `{"armor": false, "shield": false}` in srd/items.json (and the sample game's). A shield's
      `ac_bonus ?? 2` in derive and the stat card, as itemfacts. Tests that expected the full heal: none failed; r69's comment said
      a level-up heals (its second fight sets 1 HP itself): reworded. balance.hero.hp still holds (a hero at full stays full).
      Test r76: **failed on the old code** (7 checks: 20 of 20 HP after the level from 3, plate+shield+bracers 22, the card
      listing the bracers, a bare shield +0), **passes**. r3, r4, r7, r28, r58, r69, r72-r75 PASS; both data-checks good; suite
      ui+story+balance+engine+data 35 pass. The table (logs/audit/balance-C5.md) is C4's to the cell: the simulator starts
      every fight at full HP and no Chapter 1 kit has bracers.
- [x] **C6 Balance after the rules, and the bosses** (the author: "reduce the levels of the bosses if needed"). Rerun C1's table
      with C2-C5 in. Rerun chapter1-play. If a boss (Ash Shade, Gravecaller, Gate-Warden) or regular is now beyond what a player at
      the level the story expects can do (the grind is in the tall grass: memory difficulty.md; never change XP; never soften the
      numbers), propose for each a lower-CR SRD stat block that fits the story, with the before/after win rates, on a page.
      **Record the page here and move on.** A round C6b (swap the stat blocks) waits for the answer.
      *Done 13 Dec (the C6 commit after 59b4df0); the page waits.* **Page: https://claude.ai/artifact/EfJY9xZtECF4nAh2hCiBch**
      ("Chapter 1 bosses after the rules"; this session could not watch it: watch limit). The table with C2-C5 in is
      logs/audit/balance-C5.md (C4's to the cell). With the kit, the timing player, L3 / L4: Gate-Warden (the Wight) 18 / 29,
      out of the band (40-85); Gravecaller 82 / 89, Ash Shade 95 / 98, every regular 84-100 from L2: keep. Candidates for the
      Gate-Warden (sim --as gate-warden=X --gear): **A Specter 45 / 58 (proposed; CR 1, 200 XP, the plan's XP road)**,
      B Ghast 55 / 69 (450 XP), C Ghoul 80 / 89, D the Wight 18 / 29, E Animated Armor 8 / 13. Gravecaller: keep its two
      Bell-hammer blows (one blow, as its note had it for the one-attack battle, was 96%). chapter1-play
      (logs/audit/chapter1-play-C6.txt): steps 1-28 ok (L3, 1,597 XP at the badges), **FAILED at step 29, the Gate Warden: lost
      four times**, as the table says; it waits for C6b. **Engine:** to measure the candidates, turnAttacks reads the named lists
      ("one with its bite and two with its claws", plurals, "one attack with its X", the first choice it has); r75 gains 8
      foes: **failed on the old code** (5 checks: bandit-captain, troll, manticore, werewolf, giant-scorpion), **passes**.
      r72-r76 PASS; data-check good; suite ui+story+balance+engine+data 35 pass.
- [x] **C6b Swap the Gate-Warden's stat block** (waits for the author's letter on the C6 page). Copy the chosen SRD block into
      srd/monsters.json's gate-warden (name, picture and `ours` note kept; its own XP), rerun the table and chapter1-play.
      *Done 14 Dec (the C6b commit after c471b63).* The author chose A (the Specter), then, told that the page's numbers were
      wrong, **E, the Animated Armor** (14 Dec: "A is approved", then "E Animated Armor"). The page's error: sim.mjs `--as` merged
      the other block over the Wight's, so the Specter, Ghast and Ghoul kept the Wight's multiattack; `--as` now copies the block
      whole. Measured again with the kit (stand, 600 fights): Specter 73/85% at L3/L4, Ghast 80/89, Ghoul 98/100, Wight 16/28,
      **Animated Armor 43/58**. gate-warden is now the SRD Animated Armor (CR 1, 200 XP, AC 18, 33 HP, two Slams), one line
      changed. r74 and r75 checked the Wight's longsword and resistance on the warden: now on the Wight, and r75 expects Slam +
      Slam; r73 skips the warden until C6c (mashing beats timing against it). Table logs/audit/balance-C6b.md (warden with the
      kit: 40/34/46/46 at L3, 59/47/61/61 at L4); r72-r76 PASS; data-check good; suite ui+story+balance+engine+data 35 pass
      (shared with F1b); **the Chapter 1 play-through passed the Gate Warden** (step 29, "won after 3 losses") and step 30; it
      was then stopped by its 40-minute time limit, not a failure (logs/audit/chapter1-play-C6b.txt).
- [x] **C6d Hale jumps after the key; a one-frame jump on every step (the author, 14 Dec, playing the handheld: "position jumping
      after finding the key (not walking)", then: Hale teleported).** The key's quest step put Hale on the path at once (his
      place for stage 3), a jump from the yew. Now he stays up the yew at stage 3 until the lamp, and the lamp trigger walks him
      down first (story/sheets/1.json: a place; ch1-hale-lamp's move; compiled, only those two changes in data/story/1.json).
      Found while recording him: actors.step moved a person to the new cell a frame before its offset, so anything reading them
      then (pixelOf, the crypt's carried light, Rowan's step redrawing walkers) put them a cell ahead; the offset now goes with
      the cell. *Done 14 Dec (the C6d commit after b446a7d).* Hale recorded frame by frame: he walks every cell, no jump. Review
      test r92 **failed on the old code** (680 against 696 as the step starts), **passes**; r17, r19, r21, r53, r59, r64, r90,
      r91 pass; data-check good; suite ui+story+balance+engine+data 35 pass. Also asked: "a freeze after defeating the first
      acolyte" (the handheld, 695fe78, map stuck): not reproduced on 695fe78, b8b749d or today's code; the handheld's log
      (cinderking/log.txt) waits for the handheld to be on.
- [x] **C6c Mashing beats timing against the Gate-Warden** (the author, 14 Dec: "Keep E, look into it"). With the Animated Armor
      (C6b: AC 18, speed 25, two Slams) mashing A wins more than the timing player: 1,000 fights with the kit, 48% to 41% at L3,
      65% to 56% at L4, the one cell where C7's rule (mash <= stand) fails; r73 skips the warden until this round. Find out why
      in the fight engine (the slow foe's reach and overreach, its two holds, the latch), fix it there with no change to any
      stat block (memory difficulty.md), take the exception out of r73, rerun the table. Test first.
      *Done 14 Dec (the C6c commit after 55aeda9).* Not the fight engine: the simulator's timing player held back A while the foe
      recovered, which against a slow foe (25 ft) left its whole recovery unhit. A player who swings in reach, recovering or not
      (stand2), measured with the kit, 1,000 fights: **67% at L3, 80% at L4** (old stand 41/56, mash 48/65); at L1 and L3 against
      every foe stand2 >= stand (within a point). sim.mjs's stand now swings whenever in reach. No stat changed. r73 without the
      warden exception **failed on the old simulator** (mash 41 > stand 40 at L3), **passes**; r72, r74, r75, r76 pass; suite
      balance+engine+data 6 pass. Table logs/audit/balance-C6c.md: the warden with the kit 68/34/46/46 at L3, 80/47/61/61 at L4
      (stand/step/mash/mash9). For the author: a timing player now wins the warden about two times in three at L3, not the 43%
      E was chosen on.
- [x] **C7 Presses in a fight are kept, not thrown away.** systems/arena.js ~244-249 keysNow() clears `press`, `pressY`, `pending`
      every step; core/arena.js ~296-303 returns during the hold and strips A, Y, drink and run while settling; openMenu (~293)
      returns silently unless canPause. With hold 2.2 s and settle 2.1 s, about 4.3 s after each hit ignore every press, B for a
      draught included, with no sound. Latch A, Y and B until a step can use them (expiry about 0.3 s, but B wanted during the hold
      opens the menu when it ends), or play a short "not now" sound if one exists in audio.json. Clear press/pressY in openMenu();
      in heroStep test drink and run before Y (Y+B in one step: the draught is used and its heal dropped). **Mind C2's rule:**
      latching A must not make mashing beat timing; rerun the table. Tests.
      *Done 13 Dec (the C7 commit after 44b9eaa).* core/arena-input.js makeLatch (pure; LATCH 18 steps, 0.3 s): press('a'|'y'|'b'),
      step(a, stepFn, keys) adds a kept A or Y and drops it on a swing or dodge; the steps of a hold or a settle do not count, any
      other counts down; menu(a) is true once when a kept B meets canPause; clear(). systems/arena.js: A and Y go to the latch, B
      that cannot open the menu is kept and the menu opens at the first step that allows a pause; openMenu clears the latch (and
      returns whether it opened). heroStep: a drink before Y (run already was). No "not now" sound in audio.json, so none. The
      simulator steps every player through the latch. Table (logs/audit/balance-C7.md): stand and step unchanged in every cell;
      mash9 now plays as mash (a press every 0.15 s is kept until used), e.g. the wolf kit L1 82 -> 61, Ash Shade kit L3 88 -> 72;
      **mash <= stand in every cell**. Test r77: **failed on the old code** (3 checks: no makeLatch, Y and a drink rolled with
      the heal lost, the fight without a latch), **passes**. r7, r33-r35, r37, r69, r72-r76 PASS (r72 caught "screen" in the
      latch's comment: reworded); data-check good; suite ui+story+balance+engine+data 35 pass; screenshots as the baseline
      (fight-tray 16008 px, its known noise).
- [x] **C8 A fight that throws later still ends cleanly.** battle.js ~491-514 arenaFight: try/finally so close(), the music
      restore, activeFlag and winNow always reset (a throw in reward() leaves every later fight "already open"). arena.js open()'s
      `if (a) throw` is outside its try. Validate each foe's frame lists (walk, tell, hurt... indexed by draw() ~673-701) once in
      arenaInput so a bad foe fails at open where the safety net is. Wrap the per-step update so a throw ends the fight through the
      same net, with a clear console warning. Tests forcing each throw.
      *Done 13 Dec (the C8 commit after bcc30c6).* battle.js arenaFight: open, view, settle and the win's show in a try; the finally
      closes the arena (a close that throws is warned), resets activeFlag and winNow, puts the place's tune back and, after a
      throw, fades in from black; the throw still reaches the caller. arena.js: update() runs updateNow() in a try; fail() warns
      ("the fight stopped on an error and ends as fled"), sets over = 'fled' unless over, resolves open(), and the frames after do
      nothing (broken, reset at open). open(): a fight still open is closed with a warning instead of refused (moved inside the
      net's reach: nothing is left for it now). arena-input.js checkFrames(foeId, frames) at arenaInput: sheet, size, walk, tell
      and hurt (strike, recoil when given) non-empty lists of frame numbers, faces left/right; every Chapter 1 foe passes (r72's
      table builds them all). Test r78 (real game): **failed on the old code** (6 checks: the empty tell accepted, the battle left
      active, the next two fights "already open", no warning), **passes**. r7, r33-r35, r37, r65, r67, r69, r72-r77 PASS;
      data-check good; suite ui+story+balance+engine+data 35 pass. Screenshots: catacombs-dark differed once (10160 px) and was
      identical in two reruns (a one-off, noted); the rest as the baseline.
- [x] **C9 Fight shows take their real time.** arena.js ~131, ~280, ~286, ~966, ~970, ~997-1002: `await wait(1/30)` per frame of
      the intro bars, blink, fade and the rewards' rise; each wait misses a frame, so they run 1.5x long at 60 fps and 2x at 30.
      One small tween(seconds, fn) driven by clock time. Test with a fake clock at 30 and 60 fps. **End of batch C: full suite,
      and chapter1-play.**
      *Done 14 Dec (the C9 commit after 103a2bc).* core/tween.js tween(clock, seconds, fn): fn(t) once a frame, t from the clock's
      time since the first call, the last at 1 (0 s: one call at 1). systems/arena.js `over(sec, fn)` for the intro bars (close and
      open over intro.bars), the win's blink (15 a second, by the clock), fade and the rewards' rise; no fixed per-step wait left.
      Measured (jittered frames, the code 0.3 ms after each tick), a 1 s show: old 1300 ms at 60 fps, 1567 at 30; now 1017 and
      1033 (the audit's 1.5x / 2x is the worst case). Test r79: **failed on the old code** (3 checks), **passes**. r7, r33-r35,
      r37, r65, r67, r69, r72, r77, r78 PASS; data-check good.
      **End of batch C (14 Dec):** the full fast suite **72 pass, 0 fail** (logs/audit/suite-C.txt; the baseline 72). The first run
      (13 Dec 22:18) stalled at 22:29 when the machine slept, its timeout never firing; stopped and rerun 14 Dec 08:01.
      Screenshots: as the baseline (fight-tray 16008 px and start-menu 72 px, the known noise; walk-brindlemere differed once,
      256 px, and was identical in two reruns). chapter1-play (logs/audit/chapter1-play-C.txt): steps 1-28 ok (L3, 1,547 XP), **FAILED
      at step 29, the Gate Warden**: this run Rowan, at 8/28 HP after the badges, was knocked out on the way to it (carried home);
      C6's run lost to it four times. Waits for C6b (the author's letter on the C6 page).

## Batch D: data, saves and conditions

- [x] **D1 One bad value no longer loses a save.** triggers.js ~21-22 `markUsed(state, trigger.id)` with no id pushes undefined;
      JSON writes null; store.js broken() then rejects the whole save (hasSave false, the next save overwrites it). Require an id
      on every `once` trigger (schema-check checkPack ~128); in store.js repair instead of reject (drop non-strings from flags,
      used, asked, visited; list them in `dropped`). game.json `save: 4` makes hasSave true but readSave throw: check game.save
      against SAVE_VERSION in loadContent; newState (state.js ~7) uses SAVE_VERSION, not 3. Tests.
      *Done 14 Dec (the D1 commit after 0682a66).* schema-check checkPack: `triggers[i].id` named when a once trigger has none (no
      trigger in CinderKing or the sample game lacks one: both data-checks good). state.js: markUsed throws on anything but an id;
      newState `save: SAVE_VERSION`. triggers.js: a once trigger, and a once approach in drain, are marked only with an id.
      store.js parse(text, dropped): in flags, used, asked and visited what is not a string is dropped and listed (`used:null`),
      then broken() checks as before (a save broken where the game relies on it is still refused). content.js: game.json save must
      be SAVE_VERSION (a ContentError at load). Test r80: **failed on the old code** (6 checks), **passes**. r3, r26, r66, r70,
      r71 PASS; suite ui+story+balance+engine+data 35 pass.
- [x] **D2 Content can rename things without breaking saves.** Optional game.json `renames: {flags, used, items, quests, maps}`
      applied in readSave (engine only; no data change now). Clamp a saved quest stage to the quest's stages. Tests.
      *Done 14 Dec (the D2 commit after 17f2597).* store.js: RENAME_KINDS, badRenames (loadContent refuses a bad one: an unknown
      kind, not an object, a value that is not a name); readSave applies them before dropping: flags and used (deduped), items in
      the bag (counts merged) and worn, quests and notes (two saved quests made one keep the further on; notes merged), the map the
      hero is on and visited. The stage: a quest's last stage is the larger of its highest stage:<quest>:N in the packs and its
      number of advance commands (pellas-knight is advanced 7 times and names stages only to 2: the named stage alone would have
      pulled a real save back and woken its stage-2 lines); a saved stage beyond it, or not a whole number, is brought to it and
      listed (`stage:<quest>:50->4`). No data changed. Test r81: **failed on the old code** (12 checks), **passes**. r26, r71, r80
      PASS; data-check good; suite ui+story+balance+engine+data+lift 58 pass (lift.saves.load: the eight kept saves).
- [x] **D3 give is all or nothing.** core/effects.js ~59-86 adds items and gold before grantXp throws on a bad xp; `gold: "5"`
      concatenates (15 + "5" = 155). Validate gold and xp as non-negative integers before the first change. Tests.
      *Done 14 Dec (the D3 commit after 7695d4c).* effects.js give: `give` a list of names, `gold` and `xp` whole numbers of 0 or more,
      checked with the items before the first change; a bad step throws and changes nothing. Every give in CinderKing and the sample
      game has whole gold and xp (both data-checks good). Test r82: **failed on the old code** (11 checks: gold 15 -> 155, the items
      and gold given before xp threw), **passes**. r2, r3 PASS; suite ui+story+balance+engine+data 35 pass.
- [x] **D4 Conditions at the edges.** core/cond.js: memoise parse (~90) in a Map; `chapter:<id>` (~121) can never be true after
      the first pack (state.chapter is only set from packs[0]; game.json pack 1 has `begins: left-for-thornwood`, nothing reads
      it): compute it in cond from game.packs and flags; `chapter-N` (~130) compares strictly (quest 1 vs pack '1'): compare as
      strings. schema-check: reject a reversed stage range (stage:q:3-1), reject set-flag values that are reserved words (armed,
      hurt), and warn on has:/done:/active:/stage:/flag names not in the merged items, quests and flags. Run on cinderking and
      put what it finds in the tick (fix data only through the story compiler, as a separate round if needed). Tests.
      *Done 14 Dec (the D4 commit after 03164ab).* cond.js: `parsed(text)` keeps each parse in a Map (cond uses it);
      setChapters(game.packs) at load and chapterNow(state): the last pack whose `begins` flag is set, else the first (state.chapter
      until set); chapter-N compares as text. The merged pack already makes a quest's chapter a number, so the 72 chapter-N
      conditions in the data were true when they should be and stay so; no data reads chapter:<id> yet: nothing in play changes.
      schema-check: a reversed stage range and a set-flag of a condition word (armed, hurt) are warnings (the strict data-check
      refuses them); unknownNames(pack, items, game): has:, done:/active:/stage: and flag names nothing knows (flags: every
      set-flag and every pack's begins), content.unknownNames, printed by the data-check as notes, not refused. **Found in
      CinderKing: nothing** (it read 506 flag, 148 stage, 72 chapter, 32 used, 31 has, 21 done, 2 active conditions; every name
      known); the sample game: nothing; no data round needed. Test r83: **failed on the old code** (6 checks), **passes**. r3, r80
      PASS; both data-checks good; suite ui+story+balance+engine+data 35 pass.
- [x] **D5 The stat card for items with a base.** core/statcard.js ~13-17 has its own unmerged itemData; with chain-mail-plus-1
      explain('ac') throws; longsword-plus-1 shows no dice; shortbow-plus-1 says STR. Use hero.js's merged itemData; add based
      armour and weapons to r58.
      *Done 14 Dec (the D5 commit after d10ff95).* hero.js exports itemData (an item merged with its base); statcard.js reads it in
      place of its own unmerged copy (an unknown item's words are now hero.js's "unknown item": no test read the old ones). r58
      gains two outfits (longsword +1 with chain mail +1; shortbow +1 with a shield) through every line, levels 1 and 3, DEX 14 and
      18, and checks the longsword +1's 1d8 and the shortbow +1's DEX: **failed on the old code** (10 checks: AC threw on chain
      mail +1, the longsword +1 had no dice, the shortbow +1 took STR and its attack did not add up), **passes**; r58 had no
      README row: added. r28, r76 PASS; suite ui+story+balance+engine+data 35 pass. No Chapter 1 gear has a base.
- [x] **D6 Startup loads at once.** core/content.js ~42, ~67-73 awaits each of ~17 files in turn; main.js ~417-431 awaits world,
      vistas, animals in turn; systems/animals.js ~9-12 loads 5 sheets one by one before engine.ready. Promise.all per group
      (errors still name their file); animal sheets after the title or on the first map with animals. Measure with probe (i):
      requests in sequence and time to title at 100 ms latency, before and after. **End of batch D: full suite.**
      *Done 14 Dec (the D6 commit after 4e6db6a).* content.js: the files, the SRD's three and the packs in one Promise.all (each
      still through _load, so the first that fails names its file); main.js: world, vistas and animals asked for together, the
      animals' sheets loaded behind the title (a failure is a warning); animals.js: the sheets together, update waits until they
      are in. **Probe (i)** at 100 ms a request (logs/audit/probe-D6-before.json, -after.json): ship 67 requests / 3650 ms to the
      title → 62 / 1500 ms; dev 135 / 4969 → 130 / 2881 (the five animal sheets now come after the title). Test r84: **failed on
      the old code** (4 checks), **passes**. r50 (the animals, real game) PASS; shots identical but the fight-tray's known 16008
      px; suite ui+story+balance+engine+data 35 pass.
      **End of batch D (14 Dec, on b9495ec):** full fast suite **72 pass**, 0 fail (logs/audit/suite-D.txt, 1213 s, the
      baseline); chapter1-play (logs/audit/chapter1-play-D.txt): steps 1-28 ok, **failed at step 29, the Gate Warden** ("lost four
      times"), as at the end of batch C: it waits for C6b, the author's letter for the warden.

## Batch E: screens that can stick

- [x] **E1 A picture with words cannot stick.** systems/vista.js ~30-50 (words) and ~54-69 (no words) have no try/finally: if
      talk.say rejects (a face that fails to load, talk.js ~92/~98; a page that does not fit) the full-screen picture stays on the
      HUD layer and showing stays true; in the wordless path an unknown sound id (audio.js ~85) leaves the vista mode on top (keys
      dead). try/finally: destroy, free, pop if still there, showing false. And talk.js: a face that fails to load is left out
      (as the journal does, pages/menu.js ~215-218) instead of aborting the say. Tests forcing each failure.
      *Done 14 Dec (the E1 commit after d345279).* vista.js: both paths in one try/finally: the picture destroyed and freed, the
      look's wait mode and the vista mode popped each only while on top (input.pop throws on any other), the HUD back on the
      walk, showing false; the failure still reaches the caller. talk.js: a face that fails to load is warned and left out, the
      page drawn and closed as any. Test r85 forces each failure (words that throw over a picture, an unknown sound, a face that
      does not load): **failed on the old code** (7 checks), **passes**; its stand-in pop was first lenient and hid a throw
      in the new finally (the look's first mode is already gone): made strict as input.js, fixed. r23 (talk), r47 (Maren's
      cottage, real game, its picture) PASS; suite ui+story+balance+engine+data 35 pass.
- [x] **E2 The bookshelf while a book loads.** pages/reader.js ~315-319: `isShelf = false; page = 0;
      loadBookPictures(bookId).then(drawBook);` no loading flag, no catch: B before the pictures arrive draws the open book over
      shelf keys; a failed picture leaves book keys on the shelf. A loading flag that drops keys until drawBook has run; .catch back
      to the shelf; push the mode before the first await (as openCover ~415-419); one batch for a book's pictures. Test.
      *Done 14 Dec (the E2 commit after e93ed62).* reader.js: `loading` drops every key and is the mode's busy(); A on the shelf
      loads, then opens the book (isShelf and page set only once drawn); a failure warns and redraws the shelf with its keys; the
      mode is pushed and the HUD hidden before the first pictures load, a failure there pops it and rejects; a book's pictures
      in one Promise.all. Test r86: **failed on the old code** (5 checks: the walk got Down while the shelf loaded, pictures one
      at a time, a failed picture left the book's keys on the shelf), **passes**. r29, r30, r31 PASS; shots bookshelf and
      book-open identical; suite ui+story+balance+engine+data 35 pass.
- [x] **E3 The small dead ends.** pages/title.js ~238-251: Credits/Controls `.then(() => { active = true })` -> `.finally` (a
      failed open leaves A dead on the title). pages/menu.js ~271-273: Down on an empty journal throws (guard sorted.length).
      reader.js ~402: a cover without a chronicle throws before the no-chronicle branch. Tests.
      *Done 14 Dec (the E3 commit after 3ebd298).* title.js: Credits and Controls `.catch(warn).finally(back to the title)`;
      menu.js: Down only when the journal has a page; reader.js: `cover.chronicle || []`. Test r87: **failed on the old code**
      (3 checks: A dead after Credits failed, "reading 'words'" on Down, "cover.chronicle is not iterable"), **passes** (its
      first version moved Up onto Controls, which fails in the stand-in game too: it now moves to New game). r28, r29, r46 PASS;
      suite ui+story+balance+engine+data 35 pass.
- [x] **E4 Strips that can overflow.** pages/sheet.js ~187-189 has room for 4 rows and today's data already needs 4; a fifth runs
      past the strip. pages/itemscreen.js ~121 holds 37 letters; "Sold the Potion of Healing for 25 gp." is 37 exactly. Clamp the
      sheet's rows; wrap the strip with the existing twoLines (~20-23); also trade.js ~100. Add both limits to data-check. Tests.
      *Done 14 Dec (the E4 commit after a30d49d).* sheet.js: stripRoom (from layouts.character strip and what: 4) and stripRows
      (the words soft, what it does, at most the room); about exported. itemscreen.js: fitStrip: a line past ask_cols is cut at
      spaces over both lines with twoLines (trade.js's sold line goes through it: no change there), each line cut to ask_cols as a
      last guard. data-check: a "strips" section: each sheet line for the starting hero within the room, the sold line of each
      thing a shop sells within two lines of ask_cols: CinderKing's 11 lines and 12 items fit; the sample game's 11 lines (no
      shop). Test r88: **failed on the old code** (3 checks), **passes**. r28, r29, r58 PASS; shots sheet, bag, gear identical;
      suite ui+story+balance+engine+data 35 pass.
- [x] **E5 The map on X uses what is loaded.** pages/worldmap.js ~41-44, ~71-73, ~157 loads 'worldmap:'+id pictures the walk
      already holds as 'map:'+id (1.1 MB + 297 KB decoded and uploaded on each X outdoors) and frees them on close; keys are
      ignored while it loads; a failed first load leaves the mode pushed with nothing drawn. Draw the walk's textures when
      shown === here; keep world pictures after first use; a failed first step closes the page. Test (no load on the second open).
      *Done 14 Dec (the E5 commit after 10d5b64).* worldmap.js: the area that is the map Rowan walks is drawn from the walk's
      'map:<id>' and 'map:<id>:over' (loaded by systems/map.js, never freed here); another area (from a room) still loads
      'worldmap:<id>' and frees it on close; the world's grey and colour pictures load together once and are kept; B closes even
      while a view loads; the world's failure is warned; a first view that fails warns and closes. Test r89 (real game):
      **failed on the old code** (5 checks: worldmap:brindlemere and -over loaded on each open, both world pictures again on the
      second, B ignored while loading, a failed first view left the page up), **passes**. Shots: walk-brindlemere identical,
      worldmap 64 px, all of them Rowan's blinking mark (diff picture checked: the page opens with nothing to load, so the blink is
      at another phase when the shot is taken). Suite ui+story+balance+engine+data 35 pass. Noted: shots.mjs takes its first
      argument as its folder, so `--only ...` with no folder writes into ./--only/ (the untracked --only/ and --compare/ at the
      root); the tool is not changed here.
      **End of batch E (14 Dec, on 93df8bf):** full fast suite **72 pass**, 0 fail (logs/audit/suite-E.txt, 1212 s, the
      baseline); chapter1-play (logs/audit/chapter1-play-E.txt): steps 1-28 ok, **failed at step 29, the Gate Warden**: lost to
      the warden twice (carried home each time), then the driver stopped on its way back down ("through catacombs#up: the hero is
      on rowan-house, not crypt-f1") where batch D's stopped on its fourth loss: the same cause, the warden, waiting for C6b.
      **End of batch E: full suite.**

## Batch F: speed on the handheld and the phone (all visual-neutral: screenshots compared)

- [x] **F1 The Catacombs' darkness is kept, not rebuilt (high).** walk.js ~113-123 calls engine.fx.overlay(def) on every refresh
      (after every talk, look, chest); gfx/fx.js ~174-188 destroys the overlay, glows and rain, ~208-235 bakes again (a
      Float32Array of w*h*3; 960x624 with 46 lights: 20-24 ms measured on this PC, ~12 MB garbage, a 2.4 MB texture upload; the
      handheld maybe 80-150 ms; the storm's rain and lightning restart). Return early when the same def and map are shown and
      alive; cache the baked room per map id. Test: same overlay twice -> no rebuild; another map -> rebuild. Probe (iii) before/after.
      *Done 14 Dec (the F1 commit after b346c48).* fx.js: `shown` {def, map id}: overlay() with the same def on the same map
      returns at once (light, rain and flash loops left running); null or another def or map tears down and builds as before;
      `baked` (a WeakMap by def, then map id) keeps a map's own lights, so a room seen again is not baked again. Test r90 (real
      game): **failed on the old code** (5 checks: crypt and room light built again, rain drawn again), **passes**; r10 PASS.
      **Probe (iii)** (logs/audit/probe-F1-after.json): the refresh after a talk in the Catacombs, median of 5, **49.8 ms (overlay
      47.4) → 1.9 ms (overlay 0)**. Shots: 10 identical, fight-tray 16008, start-menu 72, worldmap 64 (the blink, E5),
      walk-brindlemere 228 once, identical on two reruns: the known noise. Suite ui+story+balance+engine+data: 34 pass and
      ui.battle.potion failed once (a fight's potion; no fight sets the overlay); it passed alone three times and the whole ui
      part passed on a rerun (23 pass): taken as a flake, noted.
- [x] **F1b The walk stayed busy for good (a fix to B1; found 14 Dec while measuring F2).** B1 made walk.enter give back the busy
      it found; when enter started during a step that was not its caller (the probe moving Rowan, a fight or a fall ending in
      travel while a step runs) and the step ended first, every key was dropped from then on. The walk now counts who holds it
      busy (walk.js `_busyN`). *Done 14 Dec (the busy-fix commit after 738bc93).* Review test r91 **failed on the old code**,
      **passes**; r17, r19, r21, r22, r38, r53, r59, r64 pass; the suite ui+story+balance+engine+data 35 pass (shared with C6b);
      the Chapter 1 play-through got past the Gate Warden for the first time (C6b).
- [x] **F2 Rounded boxes drawn once (high).** gfx/draw.js ~44, ~47 fillRoundedRect/strokeRoundedRect: Phaser 3.90 rebuilds the
      arcs every frame (about 800 points, an earcut of ~400 vertices per box), and the two HUD panels are always on screen, plus
      talk boxes and every page panel. Draw the 3-4 px corners from fillRect runs (a pixel staircase) or bake each distinct box to
      a texture once. Must be pixel-identical (or explained): screenshots of HUD, talk box, Start menu, item screen, sheet, fight.
      drawn() output for tests unchanged. Probe (ii) before/after.
      *Done 14 Dec (the F2 commit after 1d6257e).* draw.js: a box with a radius is drawn once into a dynamic texture shared by
      every box of its size, radius and colours (counted; removed with the last), and shown as an image at the box's place and
      alpha; boxes without a radius stay graphics. Phaser makes an odd-sized dynamic texture a pixel bigger and stretches into
      it (the Start menu's 97 px box came out 98): the texture is even-sized and the image cropped to w x h. drawn() unchanged.
      Review test r93 **failed on the old code** (Graphics, no textures), **passes**; r28, r88, r90 pass; shots identical but
      the known noise (fight-tray 16008, start-menu 72); probe (ii) step brindlemere 1.68 -> 0.33 ms, catacombs 1.19 -> 0.31 ms
      (logs/audit/probe-F2-before.json, -after.json); suite ui+story+balance+engine+data 35 pass.
- [x] **F3 Sort the layer once a frame.** draw.js ~63 `depth(n) { item.depth = n; sortLayer(lay); }` sorts the whole layer on
      every call; actors.repositionAll (~86-98) calls it for every person and thing each frame of a step, animals.draw (~25) for
      every animal every frame. Return when unchanged; else mark dirty and sort once per frame.
      *Done 14 Dec (the F3 commit after 58d000c).* draw.js: depth(n) does nothing when n is the depth it has; a change marks the
      layer, and marked layers are sorted once on the game's 'prerender' (a stand-in screen with no game sorts at once, as
      before). Review test r94 **failed on the old code** (1,020 sorts in 108 frames of walking), **passes**; r17, r32, r53,
      r84, r93 pass; shots identical but the known noise (fight-tray, start-menu, sunken-room, worldmap); probe (ii) step
      brindlemere 0.36 ms, catacombs 0.32 ms (logs/audit/probe-F3-after.json); suite ui+story+balance+engine+data 35 pass.
- [x] **F4 The gold arrow only when something moved.** systems/hint.js ~15-67 runs reachTarget (systems/reach.js ~17-69: ~13
      cells, Object.entries(m.doors) per cell, things.find, entryFor) and repaints 10 rects every frame. Recompute when Rowan's
      cell or facing changes, after walk.refresh, or when a wanderer's step ends; move/show only on change of position or bob
      phase. A per-map door-cell table built once (also for core/tiled.js doorAt/exitAt/zonesAt ~178-212). Index triggers by `on`
      and map at load for story.js triggersFor (~377-404).
      *Done 14 Dec (the F4 commit after bacae71).* hint.js: the target again only when its key changes (map, Rowan's cell and
      facing, actors.version(), the flags, used marks and quest stages) or a quarter second has gone by; the rects move only when
      their place changes, show and hide only on a change; hint.stats() and shown() for tests. actors.js: version() counts puts,
      removals, turns, steps and things set. core/tiled.js: doorAt, exitAt, counterAt from a per-map cell table made once;
      reach.js's door from doorAt. core/story.js: triggersFor reads the pack's triggers by kind, indexed once. Review test r95
      **failed on the old code** (no stats: the arrow did its work every frame), **passes**; r20, r21, r27, r41, r44, r49, r53,
      r59, r64, r91, r92 pass; r15 throws on the old code as on the new (its data has no save version: stale, for H6/H7);
      data-check good; shots identical but the known noise; probe (ii) step brindlemere 0.32 ms, catacombs 0.35 ms; suite
      ui+story+balance+engine+data 35 pass.
- [x] **F5 Sprites kept between refreshes.** actors.js put (~102-133) destroys and remakes every person and thing sprite on every
      refresh (~11 sprites and up to 27 images per talk in the Catacombs); repositionAll re-sets things' depth every frame and
      repositions even when the camera did not move; personSpritePos/toScreen allocate per sprite per frame; animals.draw touches
      every animal every frame. Keep a sprite when its sheet key is unchanged; diff things by id/cell/sprite; skip unchanged.
      *Done 14 Dec (the F5 commit after 4e461cb).* actors.js put: a person whose sheet key is the same keeps their sprite (moved,
      turned, depth set; the hero's tall-grass crop kept or set); setThings: a thing on the same cell with the same picture keeps
      it, the rest are made and the gone ones destroyed after; repositionAll moves things only when the camera or the actors
      changed. Review test r96 **failed on the old code** (3 made and 10 of 13 kept on a refresh with nothing changed),
      **passes**; r17, r19, r21, r53, r59, r64, r84, r90, r91, r92, r95 pass; shots identical but the known noise; probe (iii)
      refresh after a talk in the Catacombs 1.9 -> 0.8 ms, (ii) step 0.31/0.3 ms; suite ui+story+balance+engine+data 35 pass.
- [x] **F6 Tunes kept between a fight and the map.** audio.js ~117-127 letGo evicts the previous tune, so every fight fetches and
      decodes the battle tune and then the place's tune again (each ~10 MB decoded; grinding pays it 50-60 times). A small LRU (3-4
      tunes) with audio.json's battle tune pinned; fix the stale header (~11-12: tunes are mono, ~1 min).
      *Done 14 Dec (the F6 commit after 5f1e38f).* audio.js: a tune let go stays decoded among the last three (KEEP), the battle
      tune (audio.json `battle`) always; an older one leaves the cache; a tune that loads after a newer ask is kept the same way.
      The head's note now says the tunes are mono and about a minute. r54's "no more than two tunes are cached" is now five (the
      one playing, three let go, the battle tune). Review test r97 **failed on the old code** (two fights and back fetched four
      tunes; the battle tune gone after four others), **passes**; r40, r54 pass; suite ui+story+balance+engine+data 35 pass.
- [x] **F7 Pictures load together.** gfx/screen.js ~101-108 chains every load on one queue, one Phaser loader batch per file
      (entering a map on a phone: ~15 files in a row). Coalesce loads queued before a batch starts into one scene.load batch, each
      promise resolved or rejected per key. Probe: time to enter Brindlemere at 100 ms latency, before/after.
      *Done 14 Dec (the F7 commit after 7340403).* screen.js: loads asked for while no batch runs go into one Phaser loader batch,
      those asked for during a batch into the next; each promise resolves or rejects for its own file; a key asked for again while
      it loads shares the promise. The callers now ask together: map.js the ground and over pictures, walk.refresh every sheet
      and thing picture it needs (actors.preload), setPlaces and setThings their files. Review test r98 **failed on the old
      code** (6 batches for 7 loads), **passes**; r21, r53, r64, r70, r84, r85, r86, r89, r91, r96 pass; shots identical but the
      known noise; tools/perf/enter-time.mjs (entering Thornwood from a new game at 100 ms latency, where only the map's three
      files load): **1002, 990, 1003 ms (2 batches) -> 892, 859, 911 ms (1 batch)**, 600 ms of it the two fades; suite
      ui+story+balance+engine+data 35 pass.
- [x] **F8 The light field in one pass.** draw.js ~136-140 `rt.clear(); rt.fill(ambient, 1); for (...) rt.stamp(...)`: four
      framebuffer switches per repaint. Drop clear() (the fill covers it); batch the stamps (beginDraw/batchDraw/endDraw).
      *Done 14 Dec (the F8 commit after 3878913).* draw.js lightfield paint: no clear (the fill at alpha 1 covers it); each light
      texture has one kept picture (ADD) and all are drawn in one rt.draw; they go with the field. Review test r99 **failed on
      the old code** (67 clears and 134 stamps in 67 paints), **passes**; r90 passes; shots: catacombs-dark identical, the rest
      identical but the known noise; suite ui+story+balance+engine+data 35 pass.
- [x] **F9 Fight effects without churn.** arena.js ~688-693 makes and destroys a tint rect every step for 30 steps of a blink even
      with layouts.arena.tint 0; drawBars (~1013-1035) the drain chip (~54 steps a hit) and flash; frame() called every step
      unchanged; trayDie rebuilds sheet keys per die per step; fadeAll filters empty lists; draw() allocates arrays per step;
      openTray awaits 12 dice sheets one by one (Promise.all); L.roll.picture loaded every fight though L.tray replaces it.
      gains.update() (systems/gains.js ~201-218) works every frame with nothing showing: early return.
      *Done 14 Dec (the F9 commit after bfdd4eb).* arena.js: rectOn/rectOff keep the tint (none at all when layouts.arena.tint is
      0), the bars' chips and the panels' flash, moved or hidden, not made again; the intro's two bars are made once and sized
      (draw.js rect gains place()); a sprite's frame set again unchanged does nothing; openTray asks for its dice sheets together;
      gains.update returns at once with nothing showing. Review test r100 **failed on the old code** (90 rectangles in 544
      frames), **passes** (18 in a whole fight). Also: r69 had failed since F4 (story.js's trigger index was made once, so a
      trigger added while the game runs was never seen); the index is now made again when the list's length changes, and r69
      passes. r7, r20, r33-r35, r37, r65, r67, r69, r73, r77-r79 pass; shots identical but the known noise; data-check good;
      suite ui+story+balance+engine+data 35 pass.
- [x] **F10 Less garbage every frame.** core/clock.js ~21-26 tick() builds three arrays per frame: early return when nothing is
      due, compact in place. input.js ~138, ~148: a new Set and Object.entries per pad per frame: reuse. fx.js ~240 a key string
      per frame. Probe (iv) before/after.
      *Done 14 Dec (the F10 commit after d2366e0).* clock.js tick(): returns at once with no waits, keeps the waits not due in
      place, makes a list only of those due; input.js poll(): one kept Set and the pad's buttons as pairs made once per
      config.PAD.buttons; fx.js's light loop compares numbers, no key string. Review test r101 **failed on the old code** (400
      filters and 200 Sets in 200 frames), **passes**; r21, r64, r65, r77, r90, r99 pass; data-check good; shots identical but
      the known noise (walk-brindlemere 308 px, start-menu 80 px: the animal spot at the bottom, checked); probe (iv) heap rise
      KB/frame: Brindlemere **22.15 -> 18.11**, Catacombs **17.57 -> 17.23** (logs/audit/probe-F10-before/after.json); suite
      ui+story+balance+engine+data 35 pass.
- [x] **F11 Pages redraw only what changed.** pages/reader.js ~85-89, ~149-161: each of the 5 frames of a page turn paginates the
      whole book again (up to 13,879 letters) and rebuilds ~75 objects: paginate once per book; keep the static spread. Item screen
      (itemscreen.js ~87-123, ~217) and Gear (gear.js ~123-152, ~260-271) rebuild everything on every arrow press: keep slots and
      icons, move the ring and set the strip. Journal (menu.js ~168-246) reloads faces per scrolled row. Start menu (menu.js ~46-48)
      restores the cursor by looping move(1): setIndex.
      *Done 14 Dec (the F11 commit after 90c04ec).* reader.js: a book paginated once (pagesOf); a turn's later frames draw only the
      sheet and the spine (sheetHandles). itemscreen.js and gear.js: the slots, counts, icons, side and numbers are kept while
      what they show is the same (gridKey); the rings and the box of choices are drawn again on each press (curs); a look or an
      icon dropped while busy makes them again. menu.js: the journal's faces asked for together before drawing; the start menu
      uses the list's new setIndex (parts.js). Review test r102 **failed on the old code** (229 draws after a turn's first frame,
      the book read 115 times, 60 slot boxes for five arrows, no setIndex), **passes** (124, 0, 0); r27-r29, r39, r45, r46, r56,
      r86 pass; data-check good; shots identical but the known noise; the bag after arrows and with its box open identical to the
      old code; Gear after arrows differs by 23 px: Rowan's feet over the bottom-row slot stay over it, as on opening (the old
      code put them under it after the first press, since every press made the slots again on top; logs/audit/F11-gear-feet.png);
      suite ui+story+balance+engine+data 35 pass.
- [x] **F12 The two 256-colour maps** (author's eye). brindlemere.png 1,104 -> 360 KB (31,000 px change, at most 27/765);
      catacombs.png 708 -> 320 KB (about half the pixels, mean 0.3%, worst 8%, mostly dark stone). Make with ImageMagick
      `-dither None -colors 256 PNG8:`; the worst 160x120 area of each, 3x, side by side, on a page with options A both / B
      Brindlemere only / C neither. **Record the page here and move on**; F12b (apply) waits for the answer. (A page was being
      published when the loop was planned; check list_artifacts for "Two maps in 256 colours" before making another.)
      **End of batch F: full suite, the probe compared with round 0.2, the screenshots compared.**

## Batch G: input on every device

      *Page made 14 Dec (the F12 commit after 0c8e347; no game file changed).* "Two maps in 256 colours",
      https://claude.ai/artifact/Cp1hnFvAvFSbUb5KTeZyAf (slug 5fa4ea6e-fad0-4033-822e-ffab6c62a720; none had been published before).
      Measured: Brindlemere 1,128,890 -> 365,198 bytes, 31,375 px of 720,896 change (4%), worst 27/765 (3.5%); Catacombs 721,443
      -> 325,209 bytes, 380,920 px of 599,040 (64%), mean 0.19%, worst 64/765 (8.4%). Worst 160x120 areas: Brindlemere at
      178,29 (wheat and grass), Catacombs at 399,13 (skull walls, torches); work in logs/audit/F12-maps/. Options A both
      (recommended) / B Brindlemere only / C neither. **F12b (apply) waits for the author's answer.**
      **End of batch F (14 Dec, on b8cbe5d):** full fast suite **72 pass**, 0 fail (logs/audit/suite-F.txt, 1196 s, the baseline
      72). Chapter 1 play-through (logs/audit/chapter1-play-F.txt, 4800 s limit, about 50 min): steps 1-30 ok, the Gate Warden
      won after one loss (step 29), the shrine again (step 30); **failed at step 31**: on the way to the iron gate at 15/28 HP a
      Thornreach fight was lost and Rowan woke at home, so the bot was not at crypt-f2. A lost fight by the bot (it went down
      without resting), not an engine fault: no error, the defeat played as written. Further than batch E (timed out after
      step 30). Left for H (the play bot should rest or drink before the descent).
- [x] **G1 An earlier held arrow keeps repeating.** input.js ~27-30 hold() deactivates every other held direction and nothing
      reactivates it: hold Down, tap Up, and Down stops repeating in menus. On release, reactivate the most recent still-held one. Test.
      *Done 14 Dec (the G1 commit after c825923).* input.js: each held direction keeps the order it went down (seq); release()
      of the repeating one makes the most recent still held repeat again, a full REPEAT_MS later (keys, pad and touch alike).
      Review test r103 **failed on the old code** (0 downs in 1.5 s), **passes**; r12, r57, r77 pass; data-check good; suite
      ui+story+balance+engine+data 35 pass.
- [x] **G2 Key and pad do not double.** input.js ~91 (keydown) and ~168 (poll) both press. If both paths are live (a launcher
      change, Steam Input), every press counts twice. Count one press per action from any source within ~30 ms. Test.
      *Done 14 Dec (the G2 commit after 684d019).* input.js pressFrom(action, src): the keydown, the pad's new presses and
      touchDown go through it; a press of an action another source pressed under 30 ms ago is dropped (held repeats are not
      affected). Review test r104 **failed on the old code** (A counted 2 times), **passes**; r12, r57, r77, r103 pass;
      data-check good; suite ui+story+balance+engine+data 35 pass.
- [x] **G3 Touch after a blur, and squarish screens.** touch.js ~126-131 keeps padDir and fingers after input's blur clears
      touchSet: a thumb on the same direction does nothing until it moves. Reset touch.js's own state on blur and
      visibilitychange. touch.js ~43 (pad 43vw), ~54 (face 50vw x 54vw) against screen.js ~40-41: on a 768x1024 tablet about 40 px
      of the buttons sit over the picture, an open foldable over 100 px. Cap their sizes by the height left under the picture.
      Dead config.TOUCH.PAD_VW (config.js ~41-45) and the unread --pad-px/--pad-vw (touch.js ~94-95): remove. Screenshot phone
      sizes 375x667, 375x548, 768x1024, 768x884 before/after. **End of batch G: full suite.**
      *Done 14 Dec (the G3 commit after cce4259).* touch.js: on blur and on the page hidden it lets go of its own pad finger and
      direction and every button's finger; a finger still down (buttons or pressure) takes the pad again as it moves. Upright,
      the pad and the diamond are sized in a unit --u = min(1vw, (room under the picture - 84 px - the safe area) / 54), the room
      set by gfx/screen.js as --game-room. Removed: config.TOUCH.PAD_VW and touch.js's --pad-px/--pad-vw. _game.mjs openReal
      takes a preload script. Review test r105 **failed on the old code** (the thumb did nothing after the blur; 375x548,
      768x1024 and 768x884 had the diamond over the picture by 9, 41 and 135 px), **passes**; r12, r57, r103, r104 pass;
      data-check good; screenshots old/new in logs/audit/G3-touch/ (375x667 differs by 85 px, the animals; the others by the
      smaller controls, X no longer over the picture); suite ui+story+balance+engine+data 35 pass.

      **End of batch G (14 Dec, on 2c78949):** full fast suite **72 pass**, 0 fail (logs/audit/suite-G.txt, 1203 s, the baseline
      72).

## Batch H: tidying (no visible change; screenshots compared)

- [x] **H1 Remove the two dead pages.** pages/items.js (288 lines, also a shadowed openGear ~28-30) and pages/shop.js (204):
      nothing opens them (menu entries sheet, gear, bag, journal, save; all 8 shop steps in P.json and 1.json have mode buy/sell).
      Remove them, main.js wiring (~36, ~39, ~213-214, ~339-340), layouts.items / layouts.shop if unread, their review tests (r27,
      r29, parts of r30/r31) and tests/ui.mjs entries; README updated.
      *Done 14 Dec (the H1 commit after 1dcb19a).* Removed pages/items.js and pages/shop.js and their main.js wiring; a shop step
      with no mode now throws 'a shop opens with mode "buy" or "sell"'. Removed layouts.shop and texts.shop from CinderKing's data
      (nothing else read them; layouts.items and texts.items stay: core/itemfacts.js and arena.js read them). Tests: r27 removed
      (only items.js); r29 keeps its reader and cover parts; r30 retired (the old v2-pages-b stage, whose menu opened the Items
      page, with no Gear or Bag layout; r31 covers every page on the real data); r31 had swapped in items.js's own openGear, so
      its Gear step now opens the real Gear page and closes it (r45, r56 wear on it); r45's old-shop part removed. tests/ui.mjs
      left as it is: its shop helper is its own and its ui.shop tests are waiting. Review test r106 **failed on the old code**
      (openItems and openShop present, both files served, a modeless shop step left the old shop open), **passes**; r29, r31,
      r33, r45, r86 pass; data-check good; shots identical but the known noise; suite ui+story+balance+engine+data 35 pass.
- [x] **H2 The HUD rebuilt once on close.** input.js pop() (~60-61) already shows the HUD through the walk mode's resumed
      (walk.js ~583); 19 page-side copies of `if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud)
      engine.hud.show(true)` rebuild it again (menu.js ~93-96, sheet.js ~60-63, itemscreen.js ~157-158, reader.js ~371-374...).
      Remove them where resumed covers it (check vista and anything not over the walk).
      *Done 14 Dec (the H2 commit after 9a535f5).* Removed the 15 copies that came straight after an unconditional
      input.pop(mode) (title 2, menu 3, controls, sheet 2, itemscreen, gear, worldmap, itemcard, reader 3). Kept: main.js's two
      (no pop before them), battle.js finish (no pop of its own), vista.js (shown only if it was shown before), and reader.js's
      catch that pops only if its mode is on top. Review test r107 **failed on the old code** (the HUD shown 2 times on closing
      each of menu, sheet, bag, Gear, journal), **passes** (once); r28, r29, r31, r39, r45, r46, r56, r86, r87, r89, r102 pass;
      data-check good; shots identical but the known noise; suite ui+story+balance+engine+data 35 pass.
- [x] **H3 One colour reader.** ~35 bare `parseInt(x.slice(1), 16)` (gear.js ~17, itemscreen.js ~16, controls.js ~13, worldmap.js
      ~19, reader.js ~395, gains.js ~23, arena.js ~122, emote.js ~13, hint.js ~5, fx.js ~116/196/211/252...) beside
      pages/parts.js hexToNum (~428), which validates ('red' was once read as 0xed). One exported helper everywhere.
      *Done 14 Dec (the H3 commit after 66b14cf).* New core/colour.js colour() (a number, or #rrggbb; else throws "unknown
      colour"); parts.js's hexToNum is it; 41 bare parseInt(x.slice(1), 16) in 17 files (dev/walk, gfx/fx, pages controls,
      worldmap, gear, itemcard, menu, reader, sheet, itemscreen, title, systems gains, hint, battle, talk, arena, emote) use it;
      gfx/text.js keeps its own checked reader. Two names that would have shadowed it renamed (fx.js's local, reader.js's
      drawRect parameter). Also mends H1: r37 imported the removed pages/items.js into a table it never used; the import is gone.
      Review test r108 **failed on the old code** (no colour.js; the sheet opened with its ground 'red'), **passes**; r28, r29,
      r31, r37, r45, r46, r56, r90, r95, r99, r100, r102, r107 pass; data-check good; shots identical but the known noise; suite
      ui+story+balance+engine+data 35 pass.
- [x] **H4 One page kit.** itemscreen.js and gear.js repeat ring() (64-69 / 78-83), drawChoices (126-136 / 155-162), choice keys
      (204-215 / 248-255), slot box + icon (99-102 / 85-92), look() (172-178 / 173-179), grid move and scroll (180-193 / 234-244);
      the frame (ground, panel, strip, title) is drawn 4 times (itemscreen ~43-46, gear ~40-43, sheet ~75-80, reader ~46-49);
      fill/tpl 7 times; wrap 3 times. Add frame(), slotGrid(), choices(), fill and wrap to parts.js; optionally an openPage helper
      owning push, hide HUD, close. Split in two rounds if large.
      *H4a done 14 Dec (the H4a commit after b24a18a).* pages/parts.js gains ring, slotBox, choicesBox and choiceKey; the item
      screen and Gear use them instead of their own ring, slot boxes (the button too), box of choices and its keys. Review test
      r109 **failed on the old code** (11 checks), **passes**; r31, r45, r56, r88, r102 pass; the bag, the bag with its box of
      choices and Gear after arrow presses pixel-identical to before; data-check good; shots identical but the known noise; suite
      ui+story+balance+engine+data 35 pass.
      *H4b done 14 Dec (the H4b commit after 794bb25).* pages/parts.js frame (ground, panel, strip, title; used by the item
      screen, Gear, the sheet) and gridStep (the item screen's and Gear's grid cursor); new core/words.js fill and wrap replace 7
      fill/tpl and 3 wrap copies (bag, loot, trade, gear, itemcard, sheet, gains; battle.js's fill takes an event and stays). Left
      as they are: the reader's frame (it draws into its own list, not a group) and look() (two lines tied to each page's state).
      Review test r111 **failed on the old code** (15 checks), **passes**; r28, r29, r31, r45, r56, r87, r88, r102, r109 pass; the
      bag, its box of choices and Gear pixel-identical; data-check good; shots identical but the known noise (walk-brindlemere 316
      px, the animal at the bottom); suite ui+story+balance+engine+data 35 pass.
- [x] **H5 Dead code.** talk.js drawPage ~164-175 (bracketState computed then overwritten), rowXForIndex ~129-133 (same value in
      all branches), unused offset/pos/faceW, `seg.length * 8` (~185/193/204: measure instead); parts.js textBlock ~327-384 if
      unused; parts.bar fill width computed twice (~82-103); fx.js/draw.js duplicated light baking; fx.js stale header ("part 1 of
      2"); empty keys labels drawn (menu.js ~179, reader.js ~144-146); loot.js ~44 `back: T.close` unread; group() children piling
      up (itemscreen ~88, gear ~124, reader ~493, title ~184); gear.js ~98-100 loads Rowan's sheet under a second key and draws
      without a busy check; core/textfit.js unused `limit` ~55 and duplicated sentence pattern ~17/~100; itemfacts avg ~229 vs hero
      avgDamage ~158; the slot rule written four times; derive resolving each worn item six times and _maxHp repeating it; herd.js
      `T = 16`; state.js unused rules param; effects.js quest-added path without gains; story.js gateFor unused; walk.js door code
      ~452-470 duplicating throughDoor ~45-56; the seen default written 3 times; direction tables written ~7 times; walk.js ~524
      redundant fought=false; animals.js ~73 hard-coded 16; actors.js ~373 oldOutfit unused; `pose` carried but never drawn
      (check the hook). Split into rounds by file group.
      *H5a done 14 Dec (the H5a commit after 03cdeb0): the text drawing.* talk.js: the bracket walk over earlier rows (its result
      was overwritten), rowXForIndex (wide_x in every branch) and faceW removed; words placed by engine.text.width instead of
      8 px a letter. textfit.js: the unused row limit removed; one SENTENCE pattern for rows and paragraphRows. parts.js: textBlock
      (nothing calls it) removed; bar works out its fill once. Review test r113 **failed on the old code** (6 checks), **passes**;
      r6, r23, r28, r41, r42, r44, r56, r93, r110, r111 pass; a game message with [marked] words across rows pixel-identical to
      the old code's; data-check good; shots identical but the known noise; suite ui+story+balance+engine+data 35 pass.
      *H5b done 14 Dec (the H5b commit after 161a98b): the pages.* parts.js group() drops destroyed subgroups when a new one is
      added (the item screen, Gear and the reader's redraws piled them up) and can say its size; the title's rows only in their
      own list (close() destroys them); the journal's empty back-key label and loot's unread `back: T.close` removed; Gear draws
      Rowan under the walk's sheet name (parts.sprite opts.key), one texture. layouts.journal.back_key and texts.journal.back
      stay in the data, unread. Review test r114 **failed on the old code** (5 checks), **passes**; r46 now checks no empty label;
      r28, r29, r31, r39, r45, r46, r56, r86, r87, r102, r109, r111 pass; the bag, its box and Gear pixel-identical; data-check good;
      shots identical but the known noise; suite ui+story+balance+engine+data 35 pass.
      *H5c done 14 Dec (the H5c commit after 58cfbfb): the light code.* fx.js: rgbOf, addRound and toBytes shared by the moving
      light field and the still light map (the falloff loop, the colour split and the bytes conversion were each written twice);
      header brought up to date. draw.js: pixelTexture shared by lightmap and the field's stamps. Review test r115 **failed on the
      old code** (6 checks), **passes**; r90, r99 pass; the crypt (catacombs-dark) and the night room in Rowan's house (hearth and
      window beam) pixel-identical to the old code's; data-check good; shots identical but the known noise; suite
      ui+story+balance+engine+data 35 pass.
      *H5d done 14 Dec (the H5d commit after 3029e9a): the core.* hero.js slotOf (the slot rule, was in hero, itemfacts twice and
      Gear) and avgDamage (itemfacts' avg was a copy) exported and used; derive uses _maxHp and looks each worn thing up once (was up
      to six times); story.js gateFor (no caller) removed; herd.js takes the tile size (was 16) and animals.js passes
      engine.config.TILE (also for the hero's spot); newState(game) (rules was unread; tests passing it still work); the
      quest-added effect returns gains: [] like every other; walk.js's three `seen || (seen = …)` gone (newState and the save check
      always give seen). Not changed: `pose` and direction tables (H5e). Review test r116 **failed on the old code** (13 checks),
      **passes**; r2, r3, r4, r17, r18, r26, r45, r50, r56, r73, r74, r76, r102, r109, r112 pass; derive the same on the old and new
      code for every wearable at levels 1, 3, 5, 9 (256 cases); data-check good; shots identical but the known noise; suite
      ui+story+balance+engine+data 35 pass.
      *H5e done 14 Dec (the H5e commit after ca05e51): the walk, actors and animals.* core/dirs.js (new): STEP, OPPOSITE, DIRS;
      the tables in reach, people, worldmap, converse, arena, actors (two), walk (two inline step pairs and two arrow lists) and
      Gear use it (reach keeps its clockwise order; worldmap's own compass table renamed SIDE so it no longer hides STEP). A
      person's `pose` (carried story → main → people → actors, drawn by nothing, in no data) removed, with the schema's place
      step and the compiler's place keys. setOutfit's unread oldOutfit gone; the walk's `fought = false` on the free cell gone
      (the press sets it false; only a fight after that point sets it true). Doors: the two door paths already share throughDoor
      (step-in and beside-the-door), nothing to merge. Review test r117 **failed on the old code** (16 checks), **passes**; 21
      walk, fight, map and page review tests pass; the compiler's emit tests (35) pass; data-check good; shots identical but the
      known noise; suite ui+story+balance+engine+data 35 pass.
      *H5 done.*
- [x] **H6 The engine's tests run from the engine.** (Also: r36-defeat-robbed's stand-in engine needs an fx, red since 79ee597; see B4.) ~20 review tests import fakes from plans/v2-*/tests/ (exists only in the
      pipeline's temp copy; _battle.mjs ~5-6, _browser.mjs ~3, r16, r17, r28...); r8-shop.mjs reads the old ../game/data/srd. Move
      the shared fakes to engine/test/lib/, point engine-only tests at a sample game, move game tests to tests/; one engine/test/
      run.mjs printing time and result per test; README lists every test (r53-r59 missing). sprints/v2pipe.sh ~20-23 hides test
      output and commits on FAIL: report it, do not change the pipeline without asking.
      *H6a done 15 Dec (the H6a commit after 03e6ad3): the stand-ins in the engine.* The helpers (fakes, mk, engine, browser,
      talkfix, walkfix, pics) and small test games of twelve cards (base-b, battle-a, items-card, pages-a, pages-b, talk-a, talk-b,
      walk-a, walk-b, core-e, core-c, journal-faces) copied from sprints/cards to engine/test/fixtures/<card>/ (5.1 MB, the same
      blobs git already holds; step tests left out), their plans/ paths rewritten (base-b's page one folder deeper); 24 review
      tests point there; r9's in-page import goes from the server's root; r8 reads the sample game's SRD items (was
      /…/game/data/srd); _battle's stand-in has a still fx, so r36 (B4, red since 79ee597) passes. The harness and driver still
      come from the repo's tests/lib (test machinery, not a card). Review test r118 **failed on the old code** (25 checks),
      **passes**; the 32 affected review tests pass in a laid copy **with no plans/**; data-check good; suite
      ui+story+balance+engine+data 35 pass. Found: r60-r63 (ship and bundle) need the repo's own layout and fail in any laid copy,
      the same on the old code: for H6b's game tests.
      *H6b done 15 Dec (the H6b commit after 81e2100): one runner.* engine/test/run.mjs runs the review tests each where it
      works: most in a laid copy it makes (engine + the game folder's data/ and assets/, node_modules linked), the few that find
      the repository from their own file (ROOT three up: r60-r63, r119) in place; `// runs: repo|laid` overrides; prints result,
      kind and seconds per test, `-j`, words to pick, `--json` with ms. **The game tests are not moved to tests/**: the
      engine-rework design ("Tests during the rework": none moves) keeps them, and v2pipe.sh runs test/review; the runner gives
      each the layout it needs instead, and r60-r63 now pass (they failed in every laid copy). README: rows for r53-r56 and r59,
      the runner described. r15's stand-in game.json lacked `save: 3` (red on the old code too, since the save version became
      required): added. All 116 review tests pass with the runner (-j 3, 268 s; slowest r31 86 s, r66 68 s; logs/audit/
      engine-tests-H6b.*). Review test r119 **failed on the old code** (8 checks), **passes**; suite ui+story+balance+engine+data
      35 pass. **The pipeline (reported, not changed):** sprints/v2pipe.sh line 20 sends each review test's output to /dev/null
      (only "FAIL <file>" shows), and line 22 only prints "some tests fail" and then commits the card anyway (line 23): a card
      that breaks a review test lands. Changing it waits for the author.
      *H6 done.*
- [x] **H7 The suite without ghosts.** tests/v2-status.json: 34 retired and 46 waiting ids, many for the old game (greymaw,
      the-dark-lighthouse, goblin-toll, balance.boss.1-8: check each); expected-failures.json's 58 entries apply only to the old
      mode. Remove what belongs to game/ only, keep what Chapter 2 will need; --json writes ms per test. engine/dev/walk.*,
      dev/book-mock.* (temporary, superseded): delete; dev/shots stays (ignored).
      *Done 15 Dec (the H7 commit after 53855e4).* Each waiting and retired id checked against the game's plans: the old game's
      eleven side quests (the-missing-shepherd, greymaw, the-dark-lighthouse, goblin-toll, the-barrow-king, scorpion-venom,
      the-stone-garden, troll-bridge, the-sun-king, giants-ransom, the-pale-lady) are in no plan of Ashes of Aldermoor (only in
      STORY-RESEARCH.md and mechanics.md, about game/ v0.7) and could never register: removed from v2-status.json, with a line in
      its note. Kept as Chapter 2-8 will need them: story.main.1-8, balance.boss.1-8, story.ending.*, balance.rewards.curve,
      balance.level.final (the saga has eight chapters, story/CHAPTERS.md), story.side.cellar-rats (story/quests.json), the ui
      ids waiting on shops, doors, chests and foes. The counts were stale (retired 25 for 34 entries): now the entries'. The
      suite's run now shows 35 waiting (was 46), 18 ids that register only on the old data (was 29). engine/dev/walk.* and
      book-mock.* deleted (no reference outside dev/); dev/shots stays. --json already wrote each result's ms (run.mjs r.ms).
      **Not done, for the author:** the 32 retired ids still register (their code is in tests/*.mjs and runs in the old mode on
      game/), and expected-failures.json is read only in the old mode (run.mjs ~156): removing them means retiring game/ v0.7 and
      the old mode, a call for the author. Review test r120 **failed on the old files** (14 checks), **passes**; r119 passes;
      suite ui+story+balance+engine+data 35 pass.
- [x] **H8 main.js holds wiring only.** The 190-line script-command table (~66-235) to systems/handlers.js; the Powerboat Quit
      entry (~374-386, mutates layouts.menu) and the #boot contract (~249-276) to platform.js. effects.js EFFECTS (~8), story.js
      trigger kinds (~378), tiled.js object kinds (~99-146), main.js pages (~209-222) read from schema.json, with a test that the
      handler keys equal schema.commands. content.js's ~370 lines of arena layout checks (~229-598) into a table in schema.json if
      it stays simple; otherwise leave and say so.
      *H8a done 15 Dec (the H8a commit after ebf84ce): the moves.* buildHandlers (the script commands, 170 lines) is
      systems/handlers.js, unchanged, with its eight imports; bootStage, startGate and the handheld's Quit (installQuit, which
      grows layouts.menu by one gap) are platform.js; main.js 545 → 326 lines, no handler table, no __powerboat, no #boot.
      tests/lift.mjs imports buildHandlers from systems/handlers.js; r117's pose check now reads handlers.js (main.js no longer
      holds the place command). Review test r121 **failed on the old code** (5 checks), **passes**; all 119 review tests pass
      with engine/test/run.mjs; shots identical but the known noise; suite ui+story+balance+engine+data 35 pass.
      *H8b done 15 Dec (the H8b commit after 7fb95c3): the words and the schema.* story.js reads its trigger kinds from
      schema.triggers (was its own list). The lists that are code per word stay in the code and are held to the schema by review
      test r122: the handlers' keys (less HELPERS, `scene`, which the runner asks for a run) with runner.js's RUNNER_WORDS (if, run,
      choice) equal schema.commands; EFFECTS are commands; tiled.js's `case` kinds equal schema.objects; the open command's pages
      (shop, loot, book; main.js's pages object is the openers, not words) equal schema.pages. They all agreed already. **The
      arena layout checks stay hand-written** (content.js, 58 checks): they cross-reference audio.json sounds, layouts.parts styles,
      text slots and ordered beats, which a table would only rename; and the fight redesign will change those fields. Review test
      r122 **failed on the old code** (2 checks), **passes**; all 120 review tests pass; data-check good; suite
      ui+story+balance+engine+data 35 pass.
      *H8 done.*
- [ ] **H9 systems/arena.js in parts** (1085 lines): the B menu and bar (~293-415) to arena-menu.js; the dice tray (~755-852) to
      arena-tray.js; the intro and win show (~267-287, ~959-1006) with C9's tween to arena-show.js. The roll displays this game
      does not use (small die ~530/545-547/711-722, roll in full ~855-909, float ~501-504, slash bar ~606-611) behind one
      interface, or noted as kept for other games. battle.js's menu battle (~123-468, unused here) and arenaFight into two files.
      *Deferred 15 Dec (not done): H9 waits for the fight redesign (the author approved the Capcom-inspired fight look on 14 Dec,
      page UtwyjnU6VRdTMAhXvZTqen; mock-up 1Ho6v1vtpeCuQgmeKrDvFJ, six questions open). The redesign rewrites the swing, the miss,
      the crit, the trails and the tray inside arena.js; splitting the file first would move the same code twice. Do H9 as the
      first step of the fight build, or straight after it.*
      **End of batch H: full suite, screenshots.**
      *End of batch H, 15 Dec (the commit after b770b15).* The full fast suite (`node tests/run.mjs --v2 --fast`, logs/audit/
      suite-H.txt): 71 pass, 1 fail: lift.schema.engine probed the open command's shop page with no mode, which H1 (9a535f5) made a
      clear error on purpose; its probe now opens the shop to buy (tests/lift.mjs), and it passes: **72 pass**, as the baseline.
      (lift.schema.engine already held the handlers, triggers, objects and pages to the schema in the suite; r122 does the same
      among the review tests, which the card pipeline runs.) Screenshots against round 0's: identical but start-menu 64 px,
      walk-brindlemere 256 px and worldmap 64 px, the known noise. H9 deferred (above).

## Round Z: the end

- [x] **Z1 Everything together.** The whole fast suite; `--bundle` once; chapter1-play end to end; the probe and screenshots
      against round 0.2; `npm run ship` in cinderking and the shipped folder's file list and size against the baseline; boot the
      shipped build headless. Save in logs/audit/final/.
      *Done 15 Dec at 877b96f, in logs/audit/final/ (z1-run.txt has the load at each step: 3.6-10, a fight subagent worked in
      its own worktree meanwhile, so the times are if anything pessimistic).* **Fast suite:** 72 pass, 0 fail, 35 waiting (was 46),
      33 retired, 1198 s (baseline 72 / 0 / 46 / 33, 1236 s). **--bundle:** 72 pass, 0 fail, 1190 s. **Ship** (`npm run ship` in
      cinderking): 373 files (baseline 379), 12.4 MB (13), bundle 266 KB (492); ship-files.txt has the list; r13 (boots the
      shipped folder from a plain server to the title and New game), r60-r63: 5 pass. **Shots:** identical but fight-tray
      16008 px and start-menu 72 px, the known noise. **Probe** (probe.json): (i) dev 137 requests / **2810 ms** to the title
      (4878), ship 66 / **1446 ms** (3626); (ii) Brindlemere update 0.15 / step **0.34** / worst 1 ms (0.18 / 1.58 / 3.4),
      Catacombs 0.08 / 0.29 / 0.9 (0.10 / 1.09 / 1.7); (iii) the refresh after a talk in the Catacombs **0.5 ms** (184.1; the
      overlay 47.4 ms then, 0 now); (iv) heap rise **19.9 / 16.7 KB** a frame walking (418 / 417), Graphics commands **32 / 38**
      a frame (266 / 272). **chapter1-play** (26 min): steps 1-28 pass (baseline stopped at 24, the acolytes); it stops at **step
      29, the Gate Warden**: the keys-only player, at level 3 (xp 2222-2484, L4 at 2700), lost to the Warden three times (17 gp,
      88 gp, half strength) and the fourth fight was still going after 400 presses. Not an engine fault as far as the log shows
      (the fights end, the defeats play); it is the author's difficulty (memory: grind before going down): the play script
      should grind to level 4 before the Warden, as it does to level 3 before the crypt. Not changed here: for the author.
      (After C6b the same script passed the Warden after 3 losses, logs/audit/chapter1-play-C6b.txt: the Animated Armor is won
      about 4 times in 10 at level 3, so whether the fourth fight ends inside 400 presses is chance.)
- [x] **Z2 The report page.** One page for the author: what changed per finding (with the audit page's numbering), the tests
      added, fail-then-pass for each, the suite before/after, the probe numbers (startup at 100 ms latency, frame cost walking,
      the hitch after a talk), the balance table before/after with the bosses, and what still waits (C6b, F12b, the handheld
      measurement when the Mac Neo is back, the deploy, the install, the push). Then **stop the loop**.

      *Done 15 Dec.* **Page: https://claude.ai/artifact/F5c1LUDbzyjgh53ZYodhQk** ("Engine audit: the report"; a copy in
      logs/audit/final/report.html; this session could not watch it: watch limit). 59 of 60 rounds done (H9 deferred), 53 proved
      by a review test that failed on the old code; review tests 59 → 120; the suite 72 → 72 pass, waiting 46 → 35; the probe and
      the boss table before and after; what waits for the author. **The loop stops here.**

## Waiting for the author at the end

(15 Dec, at the end) C6's page is answered (C6b, the Animated Armor). Still waiting: F12b (the 256-colour maps: A, B or C); measuring
frame times on the handheld itself; the push (16 commits after 417b700), the Netlify redeploy (the site is at 794bb25) and the
handheld install (ask first, each); H9 with the fight redesign (step 1 on branch worktree-agent-a4c8ab670e570de33, page
HhVfzGq8raG54cTLa9pZEV, not merged); sprints/v2pipe.sh commits a card on a failed review test (change it?); retiring game/ v0.7 and
the suite's old mode; chapter1-play grinding to level 4 before the Gate Warden; the chapter talk audit's content findings.
