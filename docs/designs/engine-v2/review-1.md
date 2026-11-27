# Engine v2, draft 1: review 1

A review of `DESIGN.md` and its appendices A, B and C, 27 Nov 2026, by a reader who was not in the sessions that produced them.
Every claim below was checked against the files named (CinderKing repo, the CK148C build, `~/Work/powerboat-test/`), all read-only.
"DESIGN 5.2" means DESIGN.md section 5.2; "B WP-17" means Appendix B, package WP-17. Each finding gives where, why it matters, and a fix.

**The five that matter most:** 1 (Powerboat cannot load ES modules; the source already shows it), 2 (the suite cannot even load a v2
build: `loadData` and 35 of 45 `ui` tests read `data/world.json`), 3 (the map machine already makes the interiors), 13 (the journal
cannot show what the script asks for in Scene 2), 33 (the spike does not test the risks that matter and is not one day of work).

---

## A. Wrong or out-of-date facts

1. **ES modules on Powerboat are already settled: they do not work.** DESIGN 7.2 ("Not yet known"), DESIGN 0 spike item 6, B CHK-A.
   `~/Work/powerboat-test/powerboat/powerboat/js/80_construct.js` lines 101-140: `type="module"` is handled only when
   `POWERBOAT_CONSTRUCT=1`, only side-effect `import "x";` lines are followed, and the comment says "real ES module loading is not
   wired up". A Phaser game with `import {a} from` will fail. *Why:* the spike spends time on a known answer, and "no build step"
   is false for the handheld. *Fix:* decide now: source in modules, a bundle (esbuild, one file) for Powerboat, produced by the
   packaging script; run the suite against the bundle before each handheld release (already the fallback in 7.2). Make the
   bundle part of T-00 so every milestone build can go on the PC harness.

2. **The suite cannot load a v2 build.** DESIGN 8.1 ("the runner, the browser driver and the key helpers stay as they are"; `ui.mjs`
   "kept as the contract", "a handful" rewritten). `tests/lib/harness.mjs` `loadData()` (line 260) hard-reads `data/world.json`,
   `data/srd/monsters.json`, `items.json`, `rules.json`; 35 of the 45 `ui` tests read `D.world` (`W.meta.start.zone`, `W.zones`,
   `W.npcs`, `W.sites`, `world.zones` on the hook). The harness also names game internals: `window.game.scene/scale` (lines 47, 63,
   67, 234), the global `SCREEN` (67), the scene key `'UI'` (64, 69), and `Tales`, `Closed`, `G.quest` (126-129). None of these
   exist in a module build with the draft's layout. *Why:* "the suite is the contract" is the rewrite's main safety net, and as
   written it fails at load. *Fix:* add a package before WP-02 (call it T-01, "suite on v2"): `loadData` reads `game.json` and its
   files; the hook publishes `screen {w,h}`, `scale`, `start` and `places` so the harness never touches `window.game`; list each `ui`
   test as kept, rewritten (with the new data question it asks) or waiting. Count honestly: it is about 35 tests, not a handful.

3. **The map machine already makes interiors.** DESIGN 6.2 ("does not make interiors yet"), DESIGN 11 q9, A2 ("made by hand"), B T-10
   ("Tiled maps by hand for the four rooms"). `art/machine/out/` has runs `rowan-house/r01-r03` (region `interior-house`, 14x11),
   `brass-kettle/r01-r02`, `fenn-store/r01-r02` (16x12), all 25 Nov; `build.py` has stage 2b `room_fill` for interiors. Only
   `docs/designs/map-machine/DESIGN.md` "Not decided here" is out of date. *Why:* T-10 plans hand work that exists, and A2's
   Rowan's house example (16x10) has the wrong size. *Fix:* the `.tmj` exporter covers interior runs too; T-10 installs the latest
   room runs; open question 9 becomes "which run of each room"; only the cellar is left to make.

4. **Patch count.** DESIGN 1 item 5, 3 table, design record: "194 `wrap` calls". 194 matches of `wrap(` include the three
   definitions (`db.js`, `platino.js`, `sprites.js`); calls are **191, in 95 files**. *Fix:* say 191.

5. **Data files.** DESIGN 3 table: "plus 12 smaller files". `data/` of CK148C has 13 other JSON files plus `srd/` and `WORLD.md`.
   *Fix:* "13 smaller JSON files and the SRD folder".

6. **Golden pages path.** B WP-10: `tools/story/tests/data/golden_pages.json`. The file is `tools/story/tests/golden_pages.json`.

7. **Where the map machine's hand-over files are written.** DESIGN 6.2: "the Assemble stage of `build.py` writes one more file".
   Assemble is stage 6 (`compose`); hand-over files are stage 8 (`write`, line 688). *Fix:* "stage 8, the hand-over files".

8. **The design record already exists.** DESIGN header: "to be opened by the game agent". `docs/design-records/engine-v2.md` is open
   (status in-review). *Fix:* point to it.

9. **Two "current builds".** DESIGN 2 defines the current build as CK148C (151 js files); `game/` in the repo is v0.7 (73 js files,
   3,655 lines). DESIGN 8 says "freeze the current build" and that `game/` holds v0.7; B T-30 takes golden numbers "from the
   current build". Phase A passed on build **CK96A** (board card CK-160), not CK148C. *Why:* a new reader cannot tell which build
   is frozen, which the suite runs by default, and which one Phase A proved. *Fix:* one sentence naming all three and their roles.

10. **"The two tests of the local-model benchmark retire"** (DESIGN 1 item 6) vs "`engine.mjs` 3, retired" (8.1). `engine.mjs` has
    `engine.replay.*` (generated), `engine.drawn`, `engine.zones`, `engine.r4`. Only replay and r4 are the benchmark's;
    `engine.drawn` ("the map is not blank") is a game test worth keeping. Also the new `engine.screen`, `engine.input` ... ids of
    Appendix B reuse the retired part's prefix, so `--only engine` would mean two things. *Fix:* keep `engine.drawn`; name the new
    ones `v2.*` or `sys.*`.

11. **Rowan's outfits.** DESIGN 6.3 says one sheet per outfit (card CK-157); A3 shows `plain` and `geared`. The CK148C build has
    eight (`rowan-0` to `rowan-7` from `Outfit.frame()`: no/light/medium/heavy armour, +4 with a shield, `data/people.json` note).
    *Fix:* A3 carries the outfit rule (armour weight x shield -> sheet) as data.

12. **The current build's screen.** DESIGN 3 bullet 3 ("moving to 320x240 needed 23 steps") reads as done; CK148C has no
    `SCREEN`/`screen.js` and still draws at 256x192 (`prologue.js` 256x192, harness `VIEW`). *Fix:* "would need".

## B. The event-script language, conditions and story data against the Prologue

13. **The journal cannot show Scene 2.** A4.5, WP-14: "the journal page shows the first entry that is true". The script (Scene 2) and
    the sheet (`steps.1-3.journal`: "I found the shield." / "the draught." / "the key.") need lines that **accumulate in the order
    found**. One-entry-wins cannot show "shield, then key" without 15 combination entries, and A4.5's example quietly drops these
    lines. *Fix:* journal entries are a log: a `journal` step (or `quest ... "note"`) appends a line to the quest's page; the
    current-entry rule stays for the top line.

14. **No condition on gold.** DESIGN 5.1. The inn (`ui.rest.inn`, WP-24) costs gold, and the shop's confirm needs it; nothing can
    say "Rowan has 5 gp". *Fix:* add `gold:<n>` (at least n), or make rest a page command with a price like the shop.

15. **Doors with nowhere to go.** A2 (`door` needs `to`), DESIGN 6.4 ("every door leads somewhere"), B WP-07. r04 has **11 doors**
    (`layers.json` `doors`: barn, maren, beekeeper, orwyn, chapel, kettle, fenn, rowan, hollis, watermill, waystation); the Prologue
    has rooms for three. The checker as written fails on r04. *Fix:* a door with no `to` must have a lock-like `line` ("It's
    locked." or per house), checked like an exit with no `to`.

16. **The physical gate on the east road is not modelled.** DESIGN 4.3/A4.6 gates live on the exit (cell 63,3). The map machine drew a
    gate at cells (57,11),(58,11) (`layers.json` checks: "with the gate shut, the east exit is cut off"); in the rows those cells
    are walkable. *Why:* Rowan walks through a drawn shut gate and is stopped at the edge; when Chapter 1 opens the road, nothing
    changes on screen. *Fix:* gates may sit on any object (`exit` or a `block` rectangle), and a thing with `sprite` + `show` draws
    the open or shut gate; or the walk layer gets a conditional `block` object.

17. **Stairs entered by a direction.** Script, "Also from the author": the cellar stairs are "entered pressing up; arriving back up puts
    Rowan below them". Doors fire on stepping onto the cell (WP-07). *Fix:* door property `dir` (the key that enters it).

18. **Trigger timing on `enter` is undefined.** DESIGN 4.3 `p5-storm`: Orwyn must be at the gate and the storm on **before** the
    screen fades in, then Rowan "steps out and stops". If the trigger runs after the fade, Orwyn pops in. *Fix:* state the order:
    map loaded -> `places` -> `enter` triggers' leading `place`/`overlay` steps run under the black -> fade in -> rest of the script.
    Simplest rule: `enter` triggers run before the fade-in and the script itself contains `{"fade":"in"}` if it wants a later one.

19. **Who owns the light.** Map property `light` (A2), the `overlay` step, and `light` in the save (A7) all set it. After
    `p5-storm` travels Rowan indoors, does `rowan-house`'s `light: indoor` replace the storm (the script wants "rain on the roof, a
    flash at the window")? In the morning, what makes Brindlemere `morning` and not `day`? Save rule 1 ("only what happened is
    saved") is broken by saving `light`. *Fix:* light is derived data: `lights: [{"map": "*", "when": ["storm-night","not:morning"],
    "overlay": "storm"}, {"map": "rowan-house", "when": ..., "overlay": "storm-indoor"}, ...]`, first true wins; drop `light` from
    the save and `overlay` becomes a scene-only override.

20. **Triggers fired inside a script.** A4.4 "one fires at a time", WP-11 "one script at a time". Maren's hand-over talk runs `give`,
    `quest start`; the `quest` trigger then wants to run `{"cover": "ch1"}` while the talk's script is still running; the `wear`
    trigger fires while the Gear page is the top mode, but `hint` is "a line over the map". *Fix:* triggers are queued and run when
    the mode stack is back to `map`. Better still, see 29: put `run`/`cover` in the talk's own `do` and drop the `quest` trigger.

21. **`once` on triggers is not saved.** A4.4 (`"once": true` on the wear trigger), A7 has `used` for objects only. After a reload
    "It fits. Almost." shows again. *Fix:* triggers get ids and `once` writes `used:<trigger id>`, like objects.

22. **The `wear` trigger's filter.** Script: "the first time Rowan wears the rapier, the jerkin or the shield". A4.4 has `"slot":
    "any"`. *Fix:* `"items": [...]` (or `"slot"`), defined in A4.4's trigger table, which today has no field list for triggers.

23. **`travel` to a door name.** DESIGN 4.3 `{"travel": "rowan-house#door"}`; A2 says places are `map#spot`, doors have an `out`
    cell. *Fix:* one rule: `map#<door>` means the door's `out` cell, facing away from it.

24. **The storm's "walks back in" is a teleport.** `p5-storm` uses `face` + `travel`; the script says "Rowan turns and walks back in
    by himself; the door shuts". *Fix:* `{"move": "rowan", "path": ["up"]}` before `travel` in the example (the vocabulary has it).

25. **`pose` has no vocabulary.** `place ... "pose": "sit"` (Scene 6); A3's frame order has no sit frame and no `poses` field.
    *Fix:* A3 `poses: {"sit": "assets/people/rowan-sit.png"}`; the checker rejects an unknown pose.

26. **Quest stage numbering conflicts with the compiler.** DESIGN 5.1: "stage starts at 1 when the quest starts". `tools/story/
    conds.py` `states()` models a quest as `off`, stages `0..n-1`, `done`; the old build's main quest is `quest.stage 0 -> 1` on the
    giver talk; the sheet's `the-restless-crypt` steps start at `"0"`. The shared `cond-vectors.json` will disagree on day one.
    *Fix:* pick one numbering, write it in the vectors first (WP-01), and list the sheet keys that move.

27. **System strings are story text in code.** Rule 4.1.1 forbids story text in code, but the engine must write "Rowan received ...",
    "quest added", level-up, "0 gp" suppression, the inn's price line. *Fix:* `data/texts.json` with templates, listed in A1.

28. **Shop wares, inn price, battle backdrops have no format.** `open shop with {...}` (5.2, A4.4) has no schema; CK148C keeps wares in
    `world.json` `npcs`, backdrops in `backdrops.json` (not in A1's manifest). *Fix:* add `shops` and `backdrops` to A1/A5.

Vocabulary verdict: for Scenes 0-7 as written, the 26 steps are enough except for the journal log (13), stairs (17) and the gold
condition (14); Old Hollis's tale ("B leaves at any page") would also need a `say` that B can leave, but it is deferred (CK-68).
Conditions: add `gold:`; everything else in the sheet and script maps to the ten forms.

## C. Under-specified for a builder

29. **The page-layout language is unwritten.** A6 positions use `"auto"`, `"top+6"`, `"text"`, `"replies"`, `"right"`; there is no
    grammar, no rule for what `auto` measures, and the `if` key on a part. This is the riskiest data language in the design and
    it gets one example. *Fix:* a short grammar (number | `right`/`bottom` | `<anchor>+<n>`), the anchors per page, and the
    measuring rule; or keep layouts as code with `SCREEN`-relative constants (see 42).

30. **Rule 6 is broken by the plan itself.** DESIGN 4.3 says Phaser loads the Tiled map itself, and content loading is a service; rule
    6 says only `gfx/`, `audio.js`, `input.js` touch Phaser; WP-04 wants Node tests of `content.js`. Phaser's Tiled parser also
    does not draw `imagelayer`s for you and wants the `walk.png` tileset image loaded. *Fix:* parse the `.tmj` in `core/` (the 60
    lines DESIGN 0 mentions), Node-tested; `gfx/` only receives two image keys and a grid. Pin the Tiled version and write the
    `version`/`tiledversion` keys in the examples (A conventions say maps carry them; the examples do not).

31. **`story.play` cannot reach the states it must test.** DESIGN 6.1, C4: it plays `expect.json` "with the keys", "every reply at every
    stage". Getting to Pella at `stage:lost-things:2` by keys alone needs route-finding across maps; using `actions.setQuest` makes
    the hook the thing under test, against `tests/README.md`. *Fix:* say which: one full key-only run in a fixed order (C4's list),
    plus per-state checks that set up with the hook and then talk with keys. Specify how the test walks (a path helper on the
    walk grid, in the harness).

32. **Mock-ups to compare are not named.** DESIGN 4.3, 9.2, B WP-09/10/20/23/30: "the approved pictures in `board/designs/screen-320/`".
    The folder holds A, B, B2, C and p1-p3 variants (about 60 PNGs); CK-161 says layout B with later changes (place name above gold,
    heart icon). *Fix:* a table: screen -> exact file, plus the changes approved after that file.

## D. The spike and the packages

33. **The spike is not one day and settles the wrong risks.** DESIGN 0. It needs a Tiled export of r04 (T-10's work), a bitmap font
    that does not exist yet (6.3 "made once"), portraits in a box, a script runner and two runtimes. It "settles" modules (already
    known, 1), frame time (on the PC harness, which runs Mesa llvmpipe software GL: `phase-a/run.sh`, so numbers mean nothing for the
    H700), and DeepSeek's quality (the spike is "by Claude with the coding agent", and thrown away). It does **not** touch the biggest
    risk, the suite driving a v2 build (2). *Fix:* a spike of four checks, each pass/fail: (a) the harness drives a module build
    through `ready`/`idle`/`drawn()` with one `ui` test; (b) the esbuild bundle runs on the Phase A harness; (c) r04 loads from a
    hand-converted `.tmj`, Rowan walks, one door; (d) one `place`/`say`/`set-flag` script runs from JSON with Phaser's own text (font
    later). Time-box at one day; the line count and DeepSeek measures come from CHK-B, as planned.

34. **Packages depend on later packages.** B: WP-08 (M1) needs a Prologue pack, but the emitter is T-20 (M2); WP-09's HUD needs
    `hero.hp/xp/level` from WP-19 (M3); WP-11's `give`/`take` need the bag of WP-16; WP-17's check `ui.title.continue` needs the title
    (WP-25, M3); WP-18's `ui.items.drink` needs HP rules (WP-19); WP-20 implements the `wear` trigger before triggers exist (WP-27,
    M4); WP-26's acceptance ("Rowan walks back in by himself", `story.play` Scene 5) needs triggers (WP-27) and the storm (WP-28).
    *Fix:* a hand-written fixture pack in T-00 for M1; move the bag into WP-11 or before it; hero numbers (WP-19) before the HUD
    (it is pure and parallel with WP-01); `wear` trigger to WP-27; WP-26's acceptance to Node tests with a fake clock only;
    `ui.title.continue` to WP-25.

35. **Packages over the size rule.** B frame: "one to four files". WP-02 touches six (`index.html`, `config.js`, `screen.js`,
    `text.js`, `box.js`, `hook.js`); WP-20 four files over two systems plus a trigger. *Fix:* split WP-02 into screen+scaling and
    text+box+`drawn()`; move the `wear` trigger out of WP-20.

36. **Kept `ui` tests with no package.** B assigns 34 of the 45 `ui` ids. Not assigned and not listed as waiting: `ui.status.nobuttons`,
    `ui.status.maponly`, `ui.flee.boss`, `ui.battle.names`, `ui.battle.nobox`, `ui.battle.controls`, `ui.battle.portrait`,
    `ui.battle.backdrop`, `ui.title.animated`, `ui.map.foes`, `ui.layout.quest`. *Fix:* assign each (most to WP-09, WP-23, WP-25) or
    list it in the waiting file with its milestone.

37. **"The lint fails a package that rewrites a function it was not given"** (B, last paragraph) is not something a lint can check
    reliably. *Fix:* the review checks it; `check.sh` only diffs the list of exported names against the spec.

38. **Rats in the Kettle has no package.** Script Scene 7 ("kept as today"), C1 mentions it, A1 lists `kettle-cellar`; no package,
    no data job, no milestone covers the quest, the cellar map or the rat fight, and C4's done-test skips it. *Fix:* either cut it
    from the Prologue's done-line (author's call) or add it to T-40/M4 with the cellar map and a `battle` step.

## E. Leaner

39. **Cut what the Prologue does not use** (rule 8.3, "a feature no Prologue scene needs is not built"): the `music` step (music is
    out of scope, DESIGN 12); the `flag`, `zone` and `quest` triggers (none used once 20 is fixed: Maren's talk can `run` the
    cover itself); SELECT (no Prologue use); tall-grass tile 5 (r04's rows have only `.`, `T`, `W`, `D`; encounters already come
    from zones, and "tall grass always fights" contradicts "no fights unarmed"). That leaves 25 steps and 2 trigger words.

40. **Merge near-duplicates.** `lines` into `talks` (a talk with only `greet`, cycling); `narrate` into `say` with no speaker; `show`/
    `hide` into `place` (`at: null` hides); quest `reward` into the `give` step of the hand-over (two ways to pay out today, A4.5).
    Each removes a branch in the runner and in the compiler.

41. **One validator, not two.** DESIGN 4.2 (the loader "checks every file against its schema") and 6.4 (`tools/data/check.py` checks
    every file against its schema). *Fix:* schemas are checked once, in Python, in every `check.sh` and install; the loader checks
    only versions and that referenced ids exist, which it needs anyway.

42. **Pages as data may cost more than they save.** 500 lines for a layout engine with nine parts and named commands, when the shop,
    battle, items and gear pages each still need their own rule code. *Option to put to the author:* the HUD, talk box and simple
    lists as data; shop/battle/sheet as small code modules reading `SCREEN` and a layout file of numbers only.

## F. Context a new reader cannot follow

43. **Terms used without definition:** "Fable" (who wrote it; DESIGN header and 1.7 say Claude), "the brief" ("by the brief the suite
    has about 125 tests", 8.1), "Phase A / Phase B" (7.1), "round 4a/4c", "the card machine" and "step pages" (9.4), "the trial
    (D9b)", "sheet 2/3", "r04", "size rule v2", "the house rule for pipelines" (6), "the author's rule of 26 Nov" (9.3), "the SRD",
    "the Exiled Kingdoms way" (A4.5), "Retro Diffusion", "My work / Built" (9.4), `gptokeyb`, PortMaster, D2-D4 of another design,
    and some 20 card ids (CK-13 ... CK-161) whose content is never summarised. *Fix:* extend section 2 with one line each, and
    for each card cited, the decision it holds in five words.

44. **The 30 fps / 300 MB gate has no basis written down.** 7.1/11 q12. RESEARCH.md gives other games ~30 fps and V8 heaps of 163-205 MB
    plus a 32-256 MB texture pool on a 1 GB device. *Fix:* cite those numbers next to the gate, and say what is measured (RSS from
    `log.txt`?).

45. **Covers at 256x192 on a 320x240 screen** (6.3, WP-30): centred with a border, scaled, or redrawn? The CK-161 mock-ups include a
    `cover.png`; say which.

Total: 45 findings.
