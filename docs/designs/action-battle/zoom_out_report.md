# Goldfish Review Report: Stage 5, Initial Zoom Out

**Target:** `/home/moralec/Work/CinderKing/docs/designs/action-battle/design_draft.md` (lines 1-269, full file)
**Reviewers:** `egm-zoom-out` (one instance)
**Standard:** `resources/document_standards/zoom-out-standard.md`
**Result:** 0 Blocker, 9 Major, 8 Nit

The reviewer found that the document gives enough context. The objective, the reasons and the outside contract are clear. The overall shape fits the problem: a pure arena behind the existing `fight()`, a fight's own dice, a switch until the arena passes, and a round clock. The findings below are about how the draft carries out the author's settled decisions.

## Prioritized Findings (Blockers -> Major -> Nits)

### Z5-1 A failed Run costs nothing, so Run always works in the end - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 16, 177-178, 187-188, 259 (C3)
* **Discrepancy Description**: Today a failed Run gives the foe a free attack (battle-rules.js `doRun` then `foeAnswer`). In the arena, B pauses the fight and a failed Run has no stated cost. The player can pick Run over and over, with the arena frozen, until the roll succeeds. The brief found this hole for healing (decision 3). The draft closes it for drinking but not for Run.
* **Rationale & Recommendation**: Give a failed Run the same cost as a drink: Rowan stands still for one round and a committed strike rolls. Another option is that a failed Run locks the B menu until the next round. Add a unit test in C1 or C3.

### Z5-2 A round per foe breaks the reason the round clock exists - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 49-50, 74-75, 167-168, 203
* **Discrepancy Description**: The Goals and the Open Question describe one hidden round clock that keeps `simulate()` true. foes.json has a `round` per foe, and line 167 gives each side its own round timer. A wolf with a shorter round attacks more often than Rowan, so `simulate()` (one exchange per round) no longer describes that fight.
* **Rationale & Recommendation**: Keep one game-wide `round` value in data and remove `round` from foes.json. Foes can still differ in speed, reach and tell.

### Z5-3 Tests may not repeat: frames and the hook can both advance the arena - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 52-53, 113-118 (CUJ 5), 181-183, 212-213, 258 (C2 "core/clock.js if needed"), 259 (963)
* **Discrepancy Description**: The Phaser frame loop and `actions.arenaStep(n, keys)` can both step the arena, and the draft does not say they exclude each other. In a headless browser the frame loop keeps running (main.js `onFrame`; `clock = makeClock()` is fixed at main.js:237). The autofight helper presses keys in real time. "The engine clock, which a test replaces" is not true of `makeClock`, which takes its time source once. "core/clock.js if needed" leaves the decision to the local model.
* **Rationale & Recommendation**: State one rule. While a test holds the arena, the frame loop draws but does not step, and every step and key comes from `arenaStep`. Autofight (C5) drives fights only through `arenaStep`. Decide whether core/clock.js changes, and remove "if needed".

### Z5-4 The world's dice move by more than one: on-screen effects draw from them too - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 52-53, 117-118, 152-155, 185-186, 189-190
* **Discrepancy Description**: fx gets `random: () => engine.rng.next()` (main.js:251), and gains.js:31-33 draws `engine.rng.next()` for its floating specks. Crit sparks or a shake that go through fx would tie world draws to what happens on screen, or to frame timing. CUJ 5's "(one)" is wrong as written. The C0 test for 951 does not catch this.
* **Rationale & Recommendation**: The arena's random looks use the fight dice or a separate stream, never `engine.rng`. Reword the rule as "the battle draws once from the world's dice". Either accept the gains specks as a fixed further draw, or move fx and gains to their own stream.

### Z5-5 C3 breaks "no caller changes (hook.js)", and the hook hides the arena from tests - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 21-22, 46-47, 193-196, 259 (C3)
* **Discrepancy Description**: Line 47 promises no hook.js change, but step 963 adds `arenaStep` there. The `window.__game.battle` getter (hook.js:128-134) copies only `active`, `log`, `lastRoll` and `result`, so `view().arena` never reaches browser tests. The draft does not say what the arena writes to `log` and `lastRoll`, which tests/lib/replay-rpg.mjs:62-69 relies on.
* **Rationale & Recommendation**: Reword the Goal: "no change to how fights are started or to their results; hook.js gains `arenaStep` and exposes `view().arena`." Define the arena's `log` and `lastRoll`. Add the getter change to C3.

### Z5-6 Rowan's arena numbers have no home in the data - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 101-104, 157-161, 198-208, 266-268
* **Discrepancy Description**: The hero's arena speed in pixels, his reach, his swing time (0.25 s) and his round are in no listed file. game.json `start.hero.speed` is 30, in D&D feet. Left unstated, the local model will hard-code them.
* **Rationale & Recommendation**: Add a hero block to the arena data with speed, reach, swing time and the shared round. Add it to the C4 schema and the game-folder list.

### Z5-7 The two new data files repeat tables the game already has - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 198-208, 260 (C4), 266-268
* **Discrepancy Description**: backdrops.json is already keyed by place kind plus `default`. battle.json `portraits.monsters[id]` is already keyed by monster id. arenas.json and foes.json repeat both sets of keys. After C8, parts of backdrops.json and battle.json `lines` go unused. The foe `frames` shape also re-invents animals.json's `sheet, w, h, feet, frames[facing][pose]`, which systems/animals.js reads.
* **Rationale & Recommendation**: Put the arena fields into each backdrops.json entry, and foe behaviour and frames into each battle.json monster entry. Use animals.json's frame shape. List the fields that become unused and remove them.

### Z5-8 The one-time (i) popup is a Goal that no engine card owns - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 59-60, 269
* **Discrepancy Description**: The engine has no popup that is shown once and remembered. The draft lists the popup only as Claude-side game-folder work, but showing it, saving that it was seen and blocking input while it is open are engine work.
* **Rationale & Recommendation**: Reuse something that exists (a narration step, or pages/controls.js shown once behind a `seen` id), or add a small engine step that shows a texts.json entry once and records it in `state.seen.ids`, as battle.js `markSeen` does. Name the choice in the design.

### Z5-9 Sharing code between the menu battle and the arena needs a battle.js refactor the plan does not show - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 188, 193-196, 259 (962), 264 (C8)
* **Discrepancy Description**: `openPotions`, `drinkable`, `resultLines` and `close` live inside the `fight()` closure, so systems/arena.js cannot call them, and C8 deletes the menu battle they live in. Step 962 bundles this work with the switch and `view().arena`.
* **Rationale & Recommendation**: Add a step before the arena needs these parts. It pulls the open, close and potion-list code out of `fight()` without changing what the menu battle does. Then split step 962 and say which module owns each part after C8.

### Z5-10 The engine already has a pure-core and thin-screen pattern; name it - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 122-126, 157-191
* **Discrepancy Description**: core/herd.js (a pure pixel state machine with its own `makeRng`) and systems/animals.js (the Phaser layer) already split the work this way.
* **Rationale & Recommendation**: Cite them as the template in "The pieces" and in the C1 and C2 cards.

### Z5-11 Look timings are fixed numbers in the text, not data - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 161, 169-170, 175-176, 185-186, 191
* **Discrepancy Description**: The swing (0.25 s), the hold (0.32 s), the push, the blink, the 16 particles and the 2 px bob are written as constants. emote, gains and hint keep their looks in `layouts` with defaults in code.
* **Rationale & Recommendation**: Read them from a `layouts.arena` block with defaults in code.

### Z5-12 The C4 schema covers boss fields that are not designed yet - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 76-77, 203-205, 260, 262
* **Discrepancy Description**: The shape of `ranged` and `phases` is an open question until C6.
* **Rationale & Recommendation**: Leave them out of C4. C6 adds them.

### Z5-13 The wander.js seeding is described wrongly - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 152-153 (also C0 00-OVERVIEW.md line 13)
* **Discrepancy Description**: `seedFor` hashes `mapId#who` with FNV-1a and never draws from the world's dice.
* **Rationale & Recommendation**: Write "own dice, as wanderers have (core/wander.js), seeded here by one draw from the world".

### Z5-14 "Rowan" appears in descriptions of engine pieces - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 157-177
* **Discrepancy Description**: The engine holds no game names, and engine code calls him the hero (`cast.hero`).
* **Rationale & Recommendation**: Write "the hero" in the Technical Plan and the cards. Keep "Rowan" in the CUJs and the data.

### Z5-15 Where and when gains show is inconsistent - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 88-89, 189-190
* **Discrepancy Description**: CUJ 1 shows gains in the arena before it fades. "As today" means after `close()`, and gains.js anchors on the hero's spot on the map.
* **Rationale & Recommendation**: Pick one. Either show gains after the arena closes, or give gains.js an anchor in the arena. Make the CUJ match.

### Z5-16 After C8, `act()` keeps item and Run branches nothing uses - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Line 264
* **Discrepancy Description**: Only `simulate()` uses `act()` after C8, and only its attack path.
* **Rationale & Recommendation**: Rebuild `simulate()` on `strike()`, or cut `act()` down to the attack path.

### Z5-17 Smaller points in the C0 row and its card - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 255-256; sprints/cards/v2-fight-dice/chunk-951.md lines 40-42
* **Discrepancy Description**: In chunk 951's reference diff, the `winNow` comment ends up on the new `dice` line. The design also does not say that C0 changes today's seeded play-through outcomes or that step-671 is superseded. The card overview says both.
* **Rationale & Recommendation**: Fix the diff. Add one line under the table about the changed seeds, `sprints/v2-superseded.txt`, and checking the play-through seeds again.
