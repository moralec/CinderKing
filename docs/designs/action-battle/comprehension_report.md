# Goldfish Review Report: Stage 6, Comprehension Test

**Target:** `/home/moralec/Work/CinderKing/docs/designs/action-battle/design_draft.md` (FeatureRange 1-243, DetailedRange 244-269)
**Reviewers:** `egm-comprehension` (one instance)
**Standard:** `resources/document_standards/re-implementation-standard.md`
**Result:** 4 Blocker, 12 Major, 3 Nit

The reviewer found that the draft carries out the brief's 11 decisions faithfully at the level of intent. It is not yet a source from which cards C1-C4 can be written without guessing. Four things are missing: the hero's own numbers, how the round clock works, the order of events within one step, and the shapes of the interfaces between the pieces. Some paths and the card order in the table also do not match the repository.

## Prioritized Findings (Blockers -> Major -> Nits)

### C6-1 The hero's arena numbers and the reach rule are never given - Severity: Blocker
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 157-166, 200-205, 266-268
* **Discrepancy Description**: Nothing says where the hero's walking speed, reach, swing length and round come from, or what their values are. The 0.25 s swing appears only in prose. The mock-up hard-codes 62 px/s, and game.json `start.hero.speed: 30` is in D&D feet. "In reach" is not defined: which points are measured, which distance formula, whether facing counts, and whether the limit is inclusive. The mock-up checks a box in front of the hero but a straight-line distance for the foe.
* **Rationale & Recommendation**: Give the hero's numbers and where they live. Define reach exactly: the points measured, the formula, facing, and `<=` or `<`.

### C6-3 How the round clock works is unclear - Severity: Blocker
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 49, 161-168, 173-174
* **Discrepancy Description**: These cases are not covered:
  - whether each round is ready when the fight opens or after `enter`;
  - whether the timer runs from the commit or from the roll;
  - whether a short swing uses up the round;
  - what an A press before the round is ready does;
  - whether holding A repeats;
  - whether drinking resets the round.
* **Rationale & Recommendation**: Write a small state table for each side: the starting value, the event that resets it, the actions that use it, and how A is read.

### C6-4 The order within one step, the hold, and kills on both sides are not specified - Severity: Blocker
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 157-178, 257
* **Discrepancy Description**: "Same seed and keys give the same events" needs a fixed order. These are not given:
  - which side is updated first;
  - which `strike()` draws first when both rolls fall on one step;
  - what happens to a second roll during a hold;
  - which timers the hold freezes;
  - whether HP and `over` change at the roll or at the end of the hold;
  - whether a committed strike still rolls after its owner reaches 0 HP.
* **Rationale & Recommendation**: Write the exact order inside `step()`: hold countdown, input, hero, foe, rolls in a fixed order, end checks. List the frozen timers and the rule for a committed strike whose owner has died.

### C6-5 The interfaces between the pieces have no shapes - Severity: Blocker
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 157-159, 173, 183, 195-196, 259
* **Discrepancy Description**: These have no fields or signatures:
  - the `hero` and `behaviour` arguments of `newArena`, including whether `behaviour` is merged with `default`;
  - `keys` in `step`;
  - the event payloads;
  - the drink and Run calls (the heal roll and its place in the draw order; today battle.js rolls `effect.heal` on the fight dice before `act`);
  - `view().arena`;
  - `arenaStep(n, keys)`, including whether keys are held for all n steps and what it returns.
* **Rationale & Recommendation**: Give a signature and an object shape for each.

### C6-2 The foes.json fields have no units, no meaning and no defaults - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 203-205, 267-268
* **Discrepancy Description**: None of the fields has a unit. Risen speed 20 matches the SRD zombie's 20 ft, which invites confusion with feet. `strike` could be the lunge's duration or its speed. The values in `default` and the merge rule are not given. The mock-up wolf circles at about 52 px, and nothing in the data or the text keeps or drops that.
* **Rationale & Recommendation**: Write a field table: name, unit, meaning, default, merge rule. Add a movement-style field, or say plainly that circling is dropped.

### C6-6 Card order: C2 uses things that exist only after C3 and C4 - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 257-260, 269
* **Discrepancy Description**: C2 reads arenas.json and foes.json, but they are loaded only in C4 (964). C2's test ends a fight `'won'`, but `fight()` switches to the arena only at 962 and `arenaStep` arrives at 963. The (i) popup has no card and no engine mechanism.
* **Rationale & Recommendation**: Move loading before C2, or have C2 take its spec as arguments built by its test. Say how C2's test starts and drives a fight. Give the popup an owner.

### C6-7 C4 and C8 name paths the pipeline would put in the wrong place - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 260, 264
* **Discrepancy Description**: The data check is `engine/test/data-check.mjs`. The table says `tests/data-check.mjs`, and v2pipe.sh would create a new `engine/tests/data-check.mjs`. C8's `game.json` would be copied to `engine/game.json`.
* **Rationale & Recommendation**: Write `test/data-check.mjs`. Move C8's game.json edit to the Claude side, or write it as `data/game.json`.

### C6-9 The fixed-step loop and the frame-rate claim are not settled - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 52, 113-118, 181-183, 258
* **Discrepancy Description**: core/clock.js has only `now()`, `after()` and `tick()`, and no frame time. The frame hook (`everyFrame` or `onFrame(time, delta)`) is not named. The rule for leftover time after the 4-step cap and the rule for spreading keys across a frame's steps are missing. With real key presses, "same steps at 30 and 60 fps" holds only for scripted input.
* **Rationale & Recommendation**: Name the hook and the source of the frame time. State the rules for leftover time and for keys. Make the C2 and CUJ 5 claims exact.

### C6-10 Movement, collision, lunge and knockback geometry are missing - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 159, 164-166, 175-176, 201-202
* **Discrepancy Description**: These are not given:
  - the arena size relative to the 256x192 screen;
  - the wall shape, and whether data can place obstacles (the mock-up has gravestones);
  - where the approach stops, and whether the two bodies block each other;
  - whether the lunge or the knockback moves the pure position or is only drawn.
* **Rationale & Recommendation**: State the coordinate frame and the wall shape, the stopping and collision rules, and whether the lunge and knockback are state or drawing.

### C6-11 The bold rule is incomplete - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 102-104, 171-172, 257
* **Discrepancy Description**: The draft does not say:
  - when the timer starts;
  - whether it runs during the hold, the B pause or a drink;
  - whether a bold tell still needs the round to be ready;
  - whether the hero's reach also changes;
  - when the `bold` event fires.
  It also does not state that short swings do not reset the timer.
* **Rationale & Recommendation**: Write bold as a timer rule: when it starts, pauses, resets and fires, and what changes while it is set.

### C6-12 The edges of the B menu and Run are not defined - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 95-97, 173, 178, 187-188, 259
* **Discrepancy Description**: The draft does not say:
  - whether B works during the lunge, the hold, a swing or a drink;
  - what a failed Run costs (today it gives the foe a free answer);
  - whether the flee chance stays the hard-coded 0.6 in `newFight` or moves to data;
  - how the Run draw is made;
  - what happens with no potions, or when the menu closes without a choice.
* **Rationale & Recommendation**: Add a table of B-menu states and costs. Give the flee number and the draw.

### C6-13 The end-of-fight duties and the log in arena mode are not listed - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 21-22, 177-178, 193-196, 259
* **Discrepancy Description**: Today's battle.js does all of these:
  - writes `state.hero.hp` after every turn;
  - marks `fight:<id>` as seen;
  - shows the won, fled and level-up lines;
  - calls `defeat.fall()`;
  - supports `win()` through `winNow`;
  - fills `view().log` and `lastRoll`.
  "Shared" does not say which of these the arena does, or in what form.
* **Rationale & Recommendation**: List every duty and mark each as shared, arena-specific (with its form) or dropped.

### C6-14 Data shapes and precedence are unclear - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 198-208, 260, 266
* **Discrepancy Description**: These are not settled:
  - `files.battle` already exists, and the new `"battle"` key collides with it in name;
  - where the new paths go; content.js treats `FILES` entries as required, yet C4 must load "with and without";
  - the result of `"arena"` with the files missing;
  - the precedence between the `bosses` table, `opts.boss` and `opts.backdrop`;
  - the shapes of `frames` and the start spots;
  - the HUD layout values, which belong in layouts.json.
* **Rationale & Recommendation**: Give a JSON example for each file, which keys are required and which optional, the fallback order, and the layouts.json entries.

### C6-15 Timings of states and looks are missing - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 84-89, 160-166, 175, 184-191
* **Discrepancy Description**: The state timings are Major:
  - `enter` and `dead` have no length or exit rule;
  - it is not said whether `over` fires on the killing roll or after a death look;
  - it is not said whether the hero's `hurt` state blocks input;
  - the foe has no `hurt` state, yet `frames` includes hurt frames.

  The looks are Nit: the d20 face shown when the die lands (decision 9) is not stated, nor are the fade and floating-damage lengths or the bob's period.
* **Rationale & Recommendation**: Give every state a length and an exit rule, and say which states block input. List the visual timings, or say they are the screen's free choice.

### C6-16 The balance claim has no pass criteria - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 49-50, 214-215, 261
* **Discrepancy Description**: The claim gives no seed count, no autofight policy numbers and no tolerance. The arena differs from `simulate()` by design (drinking costs a round, strikes land from out of reach).
* **Rationale & Recommendation**: State the policy, the number of seeds, and the allowed difference per foe.

### C6-17 The handheld goal has no test and no owner - Severity: Major
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 54, 224-227
* **Discrepancy Description**: The draft does not say how 60 fps is measured, what passes, or which card owns the check.
* **Rationale & Recommendation**: Define the measurement and the threshold, and attach the check to C2 or C6 as a named manual check.

### C6-8 The C0 row does not describe the card that is already written - Severity: Nit
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 148-150, 255-256
* **Discrepancy Description**: The written 949 test uses scripted dice and 200 golden fights, not a 10 000-seed odds check. The 951 test also covers a potion fight and a loss at 1 HP. `strike()` also uses `damageOnce`, puts a floor of 1 on hit damage, and never calls `dice.next`.
* **Rationale & Recommendation**: Copy the card's test descriptions and `strike()` rules into the table and the plan.

### C6-18 Some terms are undefined - Severity: Nit
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 150, 249-251, 258, 261-263, 268-269
* **Discrepancy Description**: These terms are used without a definition: "golden tests", "the card's stage", "Claude side", "the queue", `{"new": ...}` "for review", "beat sheets", "bosses-by-flag", "the replay helper", "(i) popup".
* **Rationale & Recommendation**: Define each in one line, or link to its definition.

### C6-19 C6's step numbers are fixed before its content is known - Severity: Nit
* **Reviewer Lens:** `comprehension`
* **Affected Scope:** Lines 262, 264
* **Discrepancy Description**: Steps 966-968 are assigned while C6's content is still open, and C8 is numbered after them.
* **Rationale & Recommendation**: Mark the C6 and C8 step numbers as provisional.
