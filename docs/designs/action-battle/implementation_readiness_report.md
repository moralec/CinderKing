# Goldfish Review Report: Stage 9, Implementation Readiness Test

**Target:** `/home/moralec/Work/CinderKing/docs/designs/action-battle/design_draft.md` (DetailedRange, lines 244-269)
**Reviewers:** `egm-implementation-readiness` (implementation-readiness-standard), `egm-codebase-details` (implementation-readiness-standard), `egm-style` (one instance each)
**Result after merging duplicates within this stage:** 7 Blocker, 19 Major, 7 Nit
**Raw counts:** readiness 4 Blocker / 13 Major / 3 Nit; codebase 2 / 12 / 6; style 1 / 12 / 5
**Verdict:** The table fails the Zero-Decision Rule. C0 is ready, apart from the Nits below. C1 to C4 leave interfaces, rule details, data shapes and the order data is loaded to the local model.

**Claims the codebase reviewer confirmed:**
- the `fight()` signature and its three results (battle.js:80, main.js:209, walk.js:512, hook.js:385);
- the `checkHit`, `damageWithCrit` and `spoils` exports;
- `makeRng` and its `int` method;
- the backdrop names forest, crypt, cellar, town and graveyard;
- the SRD ids wolf, risen and gate-warden;
- step numbering continues at 949 (v2-people ends at 948);
- v2pipe.sh routes `data/` and `assets/` to cinderking/.

**Checked by the synthesizer:**
- `engine/test/data-check.mjs` exists, and `tests/data-check.mjs` does not.
- tests/balance.mjs is a browser suite with its own `async function simulate(t, n)` (line 65). It does not import `simulate()` from battle-rules.js.

## Prioritized Findings (Blockers -> Major -> Nits)

### R9-1 / K9-4 / K9-18 C2 has no frame hook, no frame time, no test clock and no render-to-texture - Severity: Blocker
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** Line 258 (C2, steps 957 and 959); lines 46, 182-183
* **Discrepancy Description**: Five gaps:
  - Per-frame work registers only through the unexported `everyFrame` array in main.js (lines 52-56, 324-341), and main.js is in no card.
  - `onFrame()` drops Phaser's `(time, delta)` (main.js:49; screen.js:59-60).
  - clock.js has only `now()`, `after()` and `tick()`. `clock = makeClock()` is fixed at main.js:237, and nothing in the hook or the tests replaces it, so "the engine clock, which a test replaces" is not true.
  - gfx/screen.js and gfx/draw.js have no render-to-texture, so "floor drawn once to a texture" needs a gfx change no card lists.
  - "core/clock.js if needed" leaves the decision to the model.
* **Rationale & Recommendation**: Decide each of these and write it down:
  - (a) how the arena ticks: a named one-line main.js change, or a loop on `clock.after(0)`;
  - (b) where frame time comes from;
  - (c) how a test injects time;
  - (d) the texture API (a named function in a named gfx file, added to C2), or a single floor picture drawn with `engine.draw.image`.
  
  Remove "if needed".

### R9-2 / K9-6 / Y9-7 / Y9-8 C2 and C3 depend on data loading (C4) and the switch (C3) that come later - Severity: Blocker
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`, `style`
* **Affected Scope:** Lines 258-260, 266
* **Discrepancy Description**:
  - Step 957 opens the arena "from arenas.json" and 958 reads foes.json frames, but the loader arrives at 964 and the game files are written "after C4 lands". v2pipe.sh runs card tests with CinderKing's data laid over the engine.
  - C2's test ends a fight `'won'`, but `fight()` reaches the arena only at 962 and `arenaStep` arrives at 963.
  - "Headless page on the card's stage" is undefined.
  - "Same steps" could mean the same number of `step()` calls or the same event list.
  
  Each phase does not leave a stable, testable state.
* **Rationale & Recommendation**: Move data loading and the switch ahead of C2, or give C2 and C3 their own fixture data (C0's `assets/game/` pattern) and drive `systems/arena.js` directly. Rewrite C2's test with defined terms: the same number of steps and the same events at 30 and 60 fps, with scripted keys.

### R9-3 The pure arena's interface is undefined - Severity: Blocker
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** Line 257 (all of C1); line 259 (961-963)
* **Discrepancy Description**: These have no definition:
  - the shapes of `spec`, `hero`, `foe` and `behaviour`;
  - `keys` in `step()`: held or edge, and whether one A press is used once across up to 4 steps a frame;
  - the event fields;
  - the drink and Run calls;
  - the public API of systems/arena.js;
  - the fields of `view().arena`;
  - the `keys` of `arenaStep`.
* **Rationale & Recommendation**: Add an interface block with JSDoc-level signatures and one example object for each.

### R9-4 / K9-9 Rules the C1 tests check are missing, starting with the hero's numbers - Severity: Blocker
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** Line 257; lines 157-178, 263, 266-268
* **Discrepancy Description**: None of these is decided:
  - where the hero's reach, speed, swing length and round come from (game.json `start.hero.speed` is 30, in D&D feet; the mock-up uses 62 px/s and a 19 px box);
  - how reach is measured;
  - whether the hero must face the foe;
  - whether the bodies collide;
  - whether a short swing uses the round;
  - which timers run during the hold and `enter`;
  - the order of the two sides within a step;
  - what happens to rolls on the same step;
  - whether a dead side's committed strike still rolls;
  - whether HP changes at the roll or at the end of the hold.
  
  Also, srd/monsters.json already has `speed.walk` (risen 20, wolf 40), and the design does not relate foes.json `speed` to it.
* **Rationale & Recommendation**: State each rule. Name the data home for the hero's numbers. Say whether foes.json `speed` overrides or derives from SRD `speed.walk`.

### R9-13 / Y9-4 Tests are given per card, not per step - Severity: Blocker
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** Lines 257-260
* **Discrepancy Description**: The format (line 247, and C0) needs one Node test per step that fails before that step and passes after it. C1 gives six checks for five steps and does not map them to steps. "Each rule of the Technical Plan in turn" is a pointer, not a pass condition. Step 954 alone holds commit, tell, strike, hold and the round clock.
* **Rationale & Recommendation**: Give a pass condition per step (the style reviewer drafted one for 952-956). Consider splitting 954. Remove "each rule of the Technical Plan in turn".

### K9-1 / R9-15 / Y9-11 tests/balance.mjs neither runs in Node nor uses `simulate()`, and balance has no threshold - Severity: Blocker
* **Reviewer Lens:** `codebase-details`, `implementation-readiness`, `style`
* **Affected Scope:** Line 261 (C5); lines 49-50, 214-215
* **Discrepancy Description**: balance.mjs is a browser suite that drives `window.__game.actions`, runs 400 fights per boss, and has its own `simulate` (line 65). "Runs the pure arena in node and compares with `simulate()`" is a rewrite, not an edit. No seed count, policy or tolerance is given.
* **Rationale & Recommendation**: State the current shape. Choose between a new Node balance test (name the file) next to the browser band check, or a rewrite. Give the policy, N seeds and the tolerance (balance.mjs:144 uses 5 points).

### R9-9 / K9-2 / Y9-13 Wrong paths: the pipeline would put the files in the wrong place - Severity: Blocker
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`, `style`
* **Affected Scope:** Lines 255-264, especially 260 and 264
* **Discrepancy Description**: `tests/data-check.mjs` does not exist. The checker is `engine/test/data-check.mjs`, and further v2 data checks live in tests/v2.mjs and tests/lib/v2data.mjs. v2pipe.sh:10-11 sends any path not under data/ or assets/ into engine/, so the card would create `engine/tests/data-check.mjs`. C8's `game.json` would land at `engine/game.json`. The table mixes engine-relative and repo-relative paths.
* **Rationale & Recommendation**: Use `test/data-check.mjs`, or move repo-level test edits to the Claude side. Move C8's game.json change to the Claude side. Add one sentence before the table: "paths in Qwen rows are relative to `engine/`; Claude-side rows give repo paths."

### R9-5 Knockback and lunge: does the position move? - Severity: Major
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** Lines 166, 175; step 955
* **Discrepancy Description**: If core/arena.js really moves the hero 8 px, the next commit check sees a different distance.
* **Rationale & Recommendation**: Say that both are drawn offsets only (or the opposite, with the reason).

### R9-6 Data shapes and units are missing - Severity: Major
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** Lines 200-205, 260, 266-268
* **Discrepancy Description**: These are not given:
  - for arenas.json: the floor format, how walls are given, how start spots are written;
  - for foes.json: units, the meaning of `strike`, the `frames` layout, and whether `default` is merged field by field or replaces the entry;
  - where the paths go in game.json;
  - what `"arena"` does when the files are missing.
* **Rationale & Recommendation**: Write each schema in full: field, type, unit, required or optional, default.

### R9-8 / K9-3 / Y9-10 core/schema.json cannot describe data files, and content.js makes every file mandatory - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`, `style`
* **Affected Scope:** Lines 207, 260 (step 964)
* **Discrepancy Description**: schema.json covers story commands only, and schema-check.js checks packs only. content.js:25/53 throws when any FILES entry is missing, which conflicts with "loads with and without". The optional-file pattern lives in main.js:333-336 (vistas, animals). "A bad file" is not defined.
* **Rationale & Recommendation**: Choose hand-written content.js checks with optional files, the main.js optional pattern, or a designed schema extension. Use `files.arenas` and `files.foes`. List the bad cases the test uses.

### R9-7 / Y9-18 Layout and text keys are not named - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** Lines 189, 207, 258-259, 268
* **Discrepancy Description**: The menu battle takes every position from `layouts.battle.*` and every word from `texts.battle.*`. The design names no keys for Hit!, Miss!, Critical!, the B menu or the popup, and no layouts.json entries for the HP bars, the die, the word or the panel. Step 961 could hard-code "Item" and "Run".
* **Rationale & Recommendation**: List the exact keys. Add "(labels from texts.json, no strings in code)" to 958 and 961.

### K9-10 `{"new": ...}` in texts.json would break the screen - Severity: Major
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** Line 268
* **Discrepancy Description**: The engine calls `.replace` on texts.battle.* strings (battle.js:184, 190, 203, 238, 389). The `{"new"}` unwrap exists only for door lines in core/story.js:232-241.
* **Rationale & Recommendation**: Write plain strings and mark them for review elsewhere, or add an unwrap step to a named card.

### R9-10 / K9-7 The hook drops `view().arena`, and `win()` and the HP write-back have no arena path - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** Line 259 (962-963); line 47
* **Discrepancy Description**: The `battle` getter (hook.js:128-133) copies only active, log, lastRoll and result. `win()` and `actions.winBattle` have no arena implementation. It is not said when the arena writes `state.hero.hp`. CUJ 5 writes `arenaStep(n)`, while the table writes `arenaStep(n, keys)`.
* **Rationale & Recommendation**: In 962 and 963: forward `arena` in the getter, give the arena its own `winNow`, say when HP is written back, and give one `arenaStep` signature.

### R9-11 Repeatability between `arenaStep` and real frames is not defined - Severity: Major
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** Lines 181-183, 258-259
* **Discrepancy Description**: The frame loop keeps stepping while `arenaStep` also steps. Keys read once per frame break "same at 30 and 60 fps". The draft does not say what happens to time beyond the 4-step cap, or how seconds become steps (0.32 s is 19.2 steps).
* **Rationale & Recommendation**: `arenaStep` runs only while frame stepping is paused. Test keys are given per step. Excess time is dropped. Steps are `Math.round(sec*60)`.

### K9-5 Other code draws from the world's dice during a fight - Severity: Major
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** Lines 255-256; lines 52-53, 115-118
* **Discrepancy Description**: fx gets `engine.rng.next()` (main.js:251) and draws it on a wall-clock loop for overlay flashes (fx.js:141-146; the storm in overlays.json). A storm-room fight moves the world's dice by an amount tied to how long it lasts. gains.js draws once per speck. The C0 test passes only because its stand-in engine has no fx or gains.
* **Rationale & Recommendation**: Nothing draws from `engine.rng` while a fight is open. Pause overlay flashes, or give fx and gains their own source. Add a test with fx and gains present.

### R9-12 / K9-8 / K9-15 B-menu details are left open - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** Lines 257 (955), 259 (961); lines 173-178, 188
* **Discrepancy Description**:
  - `drinkable()` is module-private (battle.js:36-38). `openPotions()` is a closure that draws into the log panel (304-324).
  - The heal is rolled by the screen. The maxHp cap sits in private `doItem`.
  - The draft does not say who rolls the heal, or where it falls in the draw order.
  - A failed Run's cost is not given, and the flee chance is a hard-coded 0.6 in `newFight` (battle-rules.js:102).
  - Today a boss Run gives `boss_flee`; the arena removes Run for bosses.
  - It is not said whether the pause is an arena state.
* **Rationale & Recommendation**: Name what is extracted and where (export `drinkable`, a potion-list builder and a pure `drink(hp, maxHp, heal)`). Say who rolls the heal and in what order, the Run cost, and the flee source. Say that removing Run for bosses applies to the arena only.

### R9-14 / Y9-14 C8 will break earlier landed tests, and the tests to retire are not listed - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** Line 264
* **Discrepancy Description**: Removing the menu battle breaks every landed step test that drives it, including C0's step-951. "All suites" is not a list. The fate of `game.battle` in the schema, of `view().log` and of battle.json `lines` is not given.
* **Rationale & Recommendation**: List the step tests to retire and the edits to v2-superseded.txt and tests/RETIRED-PINS.md. Name the suites that must pass.

### R9-16 / Y9-12 C6 cannot be built but already holds step numbers - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** Line 262; line 76
* **Discrepancy Description**: The C6 test cell is a process note, not a pass condition. Approving the table would approve a card that cannot be built.
* **Rationale & Recommendation**: Mark C6 as outside this approval and leave 966-968 provisional, or give the shapes now.

### R9-17 The hero's looks and the "missing frames" set are underspecified - Severity: Major
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** Lines 160-162, 191, 207, 263
* **Discrepancy Description**: The hero has no swing frames (cast.json has stand and walk only), and the sheet is chosen per outfit (battle.js:167-168). "Foes with no frames" does not say which foes are covered.
* **Rationale & Recommendation**: Name the hero's frames and how the slash is drawn. Define the foe set the data check covers.

### R9-18 / K9-13 / K9-17 / Y9-1 / Y9-2 / Y9-3 The C0 rows do not match the written card - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`, `style`
* **Affected Scope:** Lines 148-150, 255-256
* **Discrepancy Description**:
  - The C0 row says steps 949-950, and 951 sits in a row with no card name; the card says 949-951.
  - The "10 000 seeds" odds test is not in step-949.mjs, which uses scripted dice and 200 golden fights (`assets/golden-act.json`).
  - The card routes `doAttack` and `foeAnswer` through `strike()`.
  - `strike()` uses `damageOnce` for a plain hit and has a floor of 1.
  - "Of any length" cannot be tested; the card lists won, fled, lost at 1 HP, and a potion fight.
  - The after-landing duties are missing (step-671 goes into v2-superseded.txt; seeded play-throughs change).
* **Rationale & Recommendation**: Make the rows match the card word for word. Add the after-landing duties.

### K9-11 The input mode name and held arrows are unspecified - Severity: Major
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** Lines 258 (960), 259 (961)
* **Discrepancy Description**: Play-throughs detect a fight by the mode name 'battle' (chapter1-play.mjs:33). `poll()` re-sends `press(dir)` for held arrows (input.js:176-183), while `down(action)` exists (197-203).
* **Rationale & Recommendation**: Name the mode. Move from `input.down()` on every step, and use `press` for A and B only. Say whether diagonals are allowed.

### K9-12 Gains cannot float over the hero inside the arena - Severity: Major
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** Lines 258-259; lines 88-89, 189-190
* **Discrepancy Description**: gains.js anchors on the hero's map cell (25-29) and returns early when it has no anchor (91-92). Today gains show after `close()` (battle.js:421).
* **Rationale & Recommendation**: Keep today's order and fix CUJ 1, or specify an anchor override in a named card.

### K9-19 The one-time (i) popup has no engine owner - Severity: Major
* **Reviewer Lens:** `codebase-details`, `style` (Y9-18 part)
* **Affected Scope:** Line 269; lines 59-60
* **Discrepancy Description**: The only (i) mechanism is the help tab on talk lines (talk.js:57, 241-242). `state.seen.ids` is the existing once-only record. No card covers the popup.
* **Rationale & Recommendation**: Name the card, the mechanism (for example `talk.say` with `help`, guarded by a seen id) and the trigger.

### Y9-5 "Blow", "4 s" and "a drink costs one round" each read two ways - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 257, 259
* **Discrepancy Description**: "Blow" is undefined and could mean hits only. "4 s" is a default, not a rule. "A drink costs one round" could mean the hero cannot act for a round, or that his round timer resets.
* **Rationale & Recommendation**: Write "after the foe's `bold` time with no settled attack by either side". Write "drink state for one round: no moving or swinging; heal at the start".

### Y9-6 "Word" means three different things - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 258, 259, 266-269
* **Discrepancy Description**: "Word" names the result label, the `'won'`/`'lost'`/`'fled'` return values, and the texts.json strings.
* **Rationale & Recommendation**: Use "result label", "return value" and "battle words (texts.json)".

### Y9-9 Undefined terms in C3 - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** Line 259
* **Discrepancy Description**: "The switch runs each battle" and "Run is a roll" can each be read more than one way.
* **Rationale & Recommendation**: "`\"menu\"` or missing runs the menu battle; `\"arena\"` runs the arena. Run rolls today's flee chance on the fight dice and is not offered for a boss."

### K9-14 The wander.js analogy is loose - Severity: Nit
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** Line 255; lines 152-153
* **Discrepancy Description**: `seedFor` is an FNV-1a hash and never draws from the world (wander.js:17-25).
* **Rationale & Recommendation**: Write "own dice, as wander.js; seeded by one world draw".

### K9-16 The C0 reference diff for 951 has a garbled comment - Severity: Nit
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** Line 256; chunk-951.md:41-42
* **Discrepancy Description**: The `winNow` comment ends up on the `dice` line. Qwen copies reference diffs closely.
* **Rationale & Recommendation**: Fix the diff before queueing.

### R9-19 Floating-point results across browsers - Severity: Nit
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** Lines 52, 157-159
* **Discrepancy Description**: `Math.hypot` and trig can differ between JS engines. Plain arithmetic and `Math.sqrt` give the same result everywhere.
* **Rationale & Recommendation**: Require squared-distance comparisons, and no hypot, sin or cos in state decisions.

### R9-20 / K9-20 A "battle" key at two levels of game.json - Severity: Nit
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** Lines 200, 266
* **Discrepancy Description**: `files.battle` loads into `content.battle`, while the new switch would sit at `content.game.battle`.
* **Rationale & Recommendation**: Use `"battle_mode"` (or similar), and use `files.arenas` and `files.foes` for the paths.

### Y9-15 "($)" and the missing arena check in C7 - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Line 263
* **Discrepancy Description**: "($)" is shorthand the reader must guess. Arena art has no pass condition.
* **Rationale & Recommendation**: Write "(Claude side, paid)", and add "no backdrop without an arena" to the test cell.

### Y9-16 Process terms in the opening paragraph are not defined - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 246-251
* **Discrepancy Description**: "Chunk", "landed", "the queue" and "Claude side" are undefined. "Continue numbering from 949" is ambiguous. The branch is not named.
* **Rationale & Recommendation**: Define each term, write "the first new step is 949", and name the branch.

### Y9-17 The closing paragraph packs six items into one sentence, with no units - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 266-269
* **Discrepancy Description**: "Speed 20, reach 26" has no units. "Two paths" is not named. The popup has no file.
* **Rationale & Recommendation**: Use one bullet per file, give units (px/s, px, s), and name the paths.
