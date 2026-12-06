# Consolidated Review Report: Action battles (EGM Uninterrupted Full Flow)

**Target:** `/home/moralec/Work/CinderKing/docs/designs/action-battle/design_draft.md`
**Ranges:** FeatureRange 1-243; DetailedRange 244-269 (card table). The document was not edited during the review.
**Date:** 2026-12-06

**Stage reports:**
- `zoom_out_report.md` (Stage 5)
- `comprehension_report.md` (Stage 6)
- `critic_report.md` (Stage 7)
- `intermediate_zoom_out_report.md` (Stage 8)
- `implementation_readiness_report.md` (Stage 9)

**Raw findings:** 149, from 9 reviewer runs across the five stages.

**Consolidated:** 5 Blocker, 21 Major, 19 Nit. Three raw findings were declined (see the end of this report).

## Verdict

The design is not ready to approve as a whole. Every reviewer accepts its shape: a pure arena core behind an unchanged `fight()`, the fight's own dice, a switch until the arena passes, and a fixed step. The author's 11 decisions are carried out in intent.

Five things block approval:
- one hole that lets speed decide the outcome; fixing it needs the author;
- core rules the cards cannot be written without;
- a card order that cannot be built step by step;
- a fixed-step and repeatability plan that does not match the engine;
- a balance goal aimed at a test that does not work the way the draft says.

Card C0 is written and correct apart from small mismatches in its table rows (M17, N3). The author could approve it on its own now (N19).

**Severity calls by the synthesizer.** Stage 8 argued that interface shapes and step-level detail belong in the cards, not the design (Z8-3). This report follows that argument:
- Rules that change play or balance are a Blocker (B2).
- Interface shapes and per-step tests are Major (M7, M8). They must exist in the cards before a card is queued.
- The wrong paths (M9) are Major, because each fix is one line.
- The balance-goal finding (B5) stays a Blocker, against Z8-1's Major. A stated Goal and the C5 row both rest on a false description of tests/balance.mjs.

---

## Action items

### Blockers

**B1. Hit-and-step-back beats the anti-kiting rule; the author must choose the fix**
- **Scope:** lines 99-104, 159-162, 167-172, 203.
- **Problem:** The hero's own settled blows reset the bold timer. In the mock-up numbers the hero reaches about 34 px, against the Risen's 26. He can swing from outside the Risen's reach and step back. The Risen never starts a tell and never turns bold. Speed decides the outcome, against the author's core rule. Brief point 4 named this case, and decision 2 does not cover it. Every fix changes a settled decision.
- **Action:** Put one choice to the author:
  - (a) Mutual reach: one reach per fight, the larger of the two sides', used for both sides' commit checks.
  - (b) Bold resets only on the foe's own settled strike.
  - (c) The hero is slowed after a swing.
  
  Write the choice into the design. Add a C1 test in which a scripted poke-and-retreat policy must face a foe strike within N seconds.

**B2. The arena's core rules are not decided; add one short rules table to the Technical Plan**
- **Scope:** lines 49, 157-178, 187, 203.
- **Problem:** These rules are undecided, and the C1 tests depend on all of them:
  - The hero's arena numbers (speed in px/s, reach, swing length, round) and where they live. game.json `start.hero.speed` is 30, in feet.
  - How reach is measured: which points, which formula, `<=` or `<`, and whether facing counts.
  - Whether rounds are per side or shared. A per-foe `round` lets a foe attack more often than the hero, which breaks decision 4's purpose.
  - Whether the round counts from the commit or from the roll, and whether rounds are ready when `enter` ends.
  - Whether a short swing uses the round or resets bold.
  - Whether a drink resets the round.
  - The order of rolls due on the same step, and whether the second waits for its own hold.
  - Whether a side at 0 HP still rolls a committed strike.
  - Which timers the hold and the B pause freeze.
  - Whether HP changes at the roll or at the end of the hold.
  - Whether the lunge and the knockback move the pure position, or are drawn only.
  - Whether the bodies collide.
  - The bold timer's start, pause, reset and event, and whether a bold tell still needs a ready round.
  - The length and exit rule of `enter` and `dead`, and whether `hurt` blocks input.
- **Action:** Add a rules table of about 8-12 rows. It doubles as the glossary (see M19). Stage 8's proposed rows:
  - a commit uses the side's round, and the round counts from the commit;
  - both rounds are ready when `enter` ends;
  - a short swing is not committed, uses no round and does not reset bold;
  - a drink and a failed Run each cost one round;
  - the hold and the pause freeze every timer;
  - rolls on the same step go hero first, the second after the first's hold;
  - a side at 0 HP does not roll;
  - the lunge and the knockback are drawn only;
  - the bold rule from B1;
  - A and B are edge presses, ignored until `enter` ends.
  
  Use one shared `round`, not a per-foe one. Name the data home for the hero's numbers (see M3).

**B3. The card order cannot be built step by step**
- **Scope:** lines 155, 253-264, 266.
- **Problem:**
  - C2 opens the arena from arenas.json and foes.json, which load only in C4 (964) and are written only after C4 lands.
  - C2's test ends a fight `'won'`, but `fight()` reaches the arena only at 962, and `arenaStep` arrives at 963.
  - The battle.js refactor that both battles need has no step. `openPotions`, `drinkable`, `resultLines` and `close` are private to the `fight()` closure, and C8 deletes them.
  - The end-of-fight duties are bundled into 962.
  - "Headless page on the card's stage" and "same steps" are undefined.
  - The order differs from the brief's, and the draft does not say why.
- **Action:** Reorder once:
  - C0 as written;
  - pure core (spec as arguments);
  - data and schema;
  - a battle.js refactor that pulls out open, close, potions and the end duties with no change to behaviour;
  - screen;
  - B menu, switch and hook;
  - a tuning gate (M11);
  - tests, art, removal.
  
  Or give C2 and C3 their own fixture data (C0's `assets/game/` pattern) and drive `systems/arena.js` directly. Add one sentence on why the order differs from the brief's.

**B4. The fixed-step loop, test clock and repeatability rule do not match the engine**
- **Scope:** lines 52-53, 113-118, 181-186, 212-213, 258-259.
- **Problem:**
  - Per-frame work can only be registered through main.js's unexported `everyFrame`, and main.js is in no card.
  - `onFrame()` drops Phaser's `delta`.
  - clock.js has no frame time, and `clock = makeClock()` (main.js:237) is never replaced by tests, so "the engine clock, which a test replaces" is untrue.
  - gfx/draw.js has no render-to-texture.
  - The frame loop and `arenaStep` can both step the arena.
  - Keys read once per frame put presses on different steps at 30 and 60 fps.
  - Time beyond the 4-step cap and the conversion from seconds to steps (0.32 s is 19.2 steps) are unstated.
  - CUJ 5's "slower frame rate" tests nothing if play-throughs suspend frames.
- **Action:** State one rule:
  - `arenaStep` runs only while frame stepping is suspended, and play-throughs, autofight and balance use only `arenaStep`, with keys given per step;
  - an edge press goes to the first step of its frame;
  - excess time is dropped, and durations are `Math.round(sec*60)` steps.
  
  Name the frame hook and the source of frame time. Replace "core/clock.js if needed" with a yes or no and the exact change. Draw the floor as one pre-painted picture through `engine.draw.image`, or name a new gfx API in C2. Split CUJ 5 into a core claim (same seed and per-step keys give the same events) and a screen claim (scripted keys give the same steps at 30 and 60 fps).

**B5. The balance goal describes tests/balance.mjs wrongly**
- **Scope:** lines 48-50, 214-215, 261, 264.
- **Problem:** tests/balance.mjs is a browser suite (verified). It walks the story up to each boss through the hook, fights 400 times by pressing A, and checks a 40-85% band (`BAND`, line 16). It has its own `simulate` (line 65) and never calls core `simulate()`. "`simulate()` and tests/balance.mjs still describe the arena's odds" and "runs the pure arena in node ... compares with `simulate()`" are false premises. Even as intended, "compares" has no tolerance, and the arena's pace differs from strict alternation: the Risen's cycle is 1.84 s, against a 1.2 s round.
- **Action:** Rewrite the Goal and C5. balance.mjs fights each chapter boss in the arena through autofight and `arenaStep`, and the existing 40-85% band holds. Say that `arenaStep` must run many steps per call. After C8, update engine/test/review/r7-battle.mjs and decide the fate of `simulate()` and `act()` (see M18). Note in one line that the arena's pace is not strict alternation.

### Major

**M1. A failed Run costs nothing, and the B menu's edges are open**
- **Scope:** lines 16, 94-97, 173-178, 187-188, 257, 259.
- **Problem:**
  - B pauses the fight, so a failed Run can be retried at once until it succeeds. Today a failed Run gives the foe a free answer, so decision 10's "as today" is broken.
  - It is not said whether B works during the lunge, the hold, a swing, a drink or `enter`.
  - The flee chance is a hard-coded 0.6 in `newFight`.
  - The heal is rolled by the screen, and the maxHp cap is in private `doItem`. Who rolls the heal, and where it falls in the draw order, is not said.
  - The no-potions case and closing the menu without a choice are undefined.
- **Action:** A failed Run costs the hero one round, as a drink does. Add a table of B-menu states. Name what is extracted (export `drinkable`, a potion-list builder and a pure `drink(hp, maxHp, heal)`). Say who rolls the heal, from the fight dice, and in what order. Name the flee source. Say that removing Run for bosses applies to the arena only.

**M2. Other systems draw from the world's dice during a fight**
- **Scope:** lines 52-53, 115-118, 152-155, 185, 255-256.
- **Problem:** fx gets `engine.rng.next()` (main.js:251) and draws it on a wall-clock loop for overlay flashes (fx.js:141-146; the storm). A storm-room fight therefore moves the world's dice by an amount tied to its length. gains.js draws once per speck. The C0 test passes only because its stand-in engine has neither.
- **Action:** Make it a rule that nothing draws from `engine.rng` while a fight is open. Pause overlays, or give fx and gains their own stream. Arena looks never use the fight dice or the world dice. Write the claim as "the battle draws once from the world's dice". Add a test with fx and gains present.

**M3. Choose one home for the new data, then write one field table**
- **Scope:** lines 198-208, 260, 266-268.
- **Problem:**
  - The reviewers propose conflicting homes: new arenas.json and foes.json under `files.*`, or fields in the existing backdrops.json entries and battle.json `monsters` entries (already keyed by backdrop name and monster id).
  - The draft does not say what becomes of backdrops.json, battle.json `lines` and `portraits`.
  - The fields have no units, `strike` has no meaning, and the `default` merge rule and `frames` layout are missing (animals.json already has a frames shape).
  - content.js makes every FILES entry mandatory, while C4 wants "with and without"; the optional pattern is in main.js:333-336.
  - core/schema.json describes story commands only.
  - "A bad file" is undefined.
  - Boss fields are in C4 before they are designed.
  - Look timings are constants, not `layouts`.
  - foes.json `speed` is not related to SRD `speed.walk`.
  - "srd/monsters.json stays as the SRD gives it" is untrue: `risen` is not from the SRD.
- **Action:** Decide the home first. Stage 8 proposes:
  - foe behaviour and frames in battle.json `monsters`;
  - floor and walls in backdrops.json;
  - an `arena` rules block in battle.json;
  - looks in `layouts.arena` with defaults in code.
  
  Then write one field table: type, unit, required or optional, default, merge rule. Choose the validation route (hand-written content.js checks with optional files, or a designed schema extension) and list the bad cases. Leave boss fields to C6. Keep the switch named `"battle"` (decision 5).

**M4. The hook and end-of-fight contract is not kept or specified**
- **Scope:** lines 21-22, 46-47, 87-89, 177-178, 193-196, 239, 259.
- **Problem:**
  - "No caller changes (hook.js)" is broken by step 963.
  - The hook's `battle` getter (hook.js:128-133) drops `view().arena`.
  - `win()` and `winBattle` have no arena path, though most suites use them.
  - It is not said when `state.hero.hp` is written back.
  - What `log` and `lastRoll` hold is not said; tests/lib/replay-rpg.mjs:62-69 relies on them.
  - The level-up, won and fled lines have nowhere to go.
  - CUJ 5 writes `arenaStep(n)`, while the table writes `arenaStep(n, keys)`.
- **Action:** Reword the Goal: "no change to how fights start or end; hook.js gains `arenaStep` and forwards `view().arena`." List every duty of today's `fight()` and mark each as shared, arena form, or dropped. Give the arena a `winNow`, an HP write-back rule, and its `log` and `lastRoll`. Use one `arenaStep` signature.

**M5. Where and when gains show is contradictory**
- **Scope:** lines 88-89, 189-190, 258-259.
- **Problem:** CUJ 1 floats the gains in the arena before the fade. "As today" means after `close()`. gains.js anchors on the hero's map cell and returns early when it has none.
- **Action:** Keep today's order and fix CUJ 1, or add a gains.js anchor override to a named card.

**M6. The one-time (i) controls popup has no engine owner**
- **Scope:** lines 59-60, 269.
- **Problem:** The only (i) mechanism is the talk help tab (talk.js). No card shows the popup, records that it was seen, or blocks input while it is open.
- **Action:** Name the mechanism (for example `talk.say` with `help`, guarded by a `state.seen.ids` entry, as `markSeen` does), the trigger (the first arena fight), and the card.

**M7. The interface shapes must be fixed in the cards before queueing**
- **Scope:** lines 157-159, 173, 183, 195-196, 257-259.
- **Problem:** These have no shapes:
  - `newArena` (`spec`, `hero`, `foe`, `behaviour`);
  - `step` keys (held or edge; a press used once per frame);
  - the event payloads;
  - the drink and Run calls;
  - the public API of systems/arena.js;
  - `view().arena`;
  - `arenaStep` keys and its return value;
  - the exact order inside `step()`, the coordinate frame and the look timings.
- **Action:** Per Z8-3, keep these out of the design body. State in the Detailed Implementation that each card's reference diff must fix them. Add a short interface list (signatures only) under "The pieces".

**M8. Pass conditions are given per card, not per step**
- **Scope:** lines 247-248, 257-260.
- **Problem:** The format needs one Node test per step that fails before and passes after. C1 gives six checks for five steps, and "each rule of the Technical Plan in turn" is not a condition. Step 954 holds five ideas.
- **Action:** Give one pass condition per step (Y9-4 drafted 952-956). Consider splitting 954.

**M9. Wrong paths: the pipeline would put files in the wrong place**
- **Scope:** lines 58, 207, 255-264.
- **Problem:** `tests/data-check.mjs` does not exist (verified). The checker is `engine/test/data-check.mjs`, with more v2 checks in tests/v2.mjs and tests/lib/v2data.mjs. v2pipe.sh sends non-data paths to engine/, so the card would create `engine/tests/data-check.mjs`. C8's `game.json` would land at `engine/game.json`. The table mixes path roots.
- **Action:** Write `test/data-check.mjs`. Move repo-level test edits and C8's game.json change to the Claude side. Add a sentence on path roots before the table.

**M10. Add a short Risks & Mitigations section**
- **Scope:** whole FeatureRange; lines 224-227.
- **Problem:** The feature-spec standard requires this section, and it is missing.
- **Action:** Add at most five rows, each with an owner card. Fold "The handheld" in.
  - Qwen writing a real-time state machine: pure core, Node tests, one rule per step, core/herd.js as the template.
  - Play-throughs failing under autofight.
  - Device frame time.
  - Art over $6.
  - Tuning churn (M11).

**M11. Settle the tuning numbers before the tests move to the arena**
- **Scope:** lines 74-75, 261, 267-268.
- **Problem:** Round, reach, speed, tell and bold change every seeded play-through and the boss band. Only the Risen and the wolf have numbers. Tuning after C5 breaks chapter1-play, play, story and balance on every change.
- **Action:** Add a gate after the screen card: play on the device, fix the round and every Prologue and Chapter 1 foe's numbers, then migrate the tests. Note this under Open Questions and Risks.

**M12. Make C6 (bosses) a gated addendum, not a card row**
- **Scope:** lines 55-56, 76-77, 262, 264.
- **Problem:** C6 is in scope by the author's decision, but its "test" is a process note and its step numbers are fixed before its content exists.
- **Action:** Replace the row with "design addendum (ranged attacks and phases, from the beat sheets), approved before its card is written; steps given then". Keep the boss-arena lookup in the data card, because CUJ 4 needs it. Mark the C8 step numbers as provisional.

**M13. The handheld check has no pass mark, owner or right timing**
- **Scope:** lines 54, 224-227.
- **Problem:** The draft gives no measure and no owner. The "heaviest arena" exists only after C6 and C7. Canvas is the fallback renderer on the device (gfx/text.js).
- **Action:** Right after the screen card, run a synthetic worst case on the device: 16 particles, two animated sprites, die, word, bars. Pass at a 95th-percentile frame time of 16.7 ms or less over a scripted 60 s fight, on the device's renderer. Re-check after C6 and C7. Make it a named Claude-side row.

**M14. The hero's arena looks have no art source**
- **Scope:** lines 57-58, 160-162, 173-175, 191, 207, 263.
- **Problem:** The hero needs swing, short-swing slash, hurt, blink and drink looks. cast.json has stand and walk frames only, one sheet per outfit. C7 buys foe art only. "Foes with no frames" does not say which foes are covered.
- **Action:** State that the hero uses his walk frames plus a drawn slash arc and a tint (no new art), or budget frames for every outfit. Define the foe set the data check covers.

**M15. Text and layout keys are not named, and `{"new": ...}` would crash the screen**
- **Scope:** lines 189, 207, 258-259, 268.
- **Problem:** No texts.json keys are named for Hit!, Miss!, Critical!, the B menu or the popup, and no layouts.json entries for the bars, die, word or panel. The engine calls `.replace` on texts.battle.* strings. The `{"new"}` unwrap exists only for door lines (story.js:232-241).
- **Action:** List the exact keys. Add "(labels from texts.json, no strings in code)" to 958 and 961. Write plain strings and mark them for review elsewhere.

**M16. Input handling is not specified**
- **Scope:** lines 187, 258-259.
- **Problem:**
  - Play-throughs detect a fight by the mode name 'battle'.
  - `poll()` re-sends `press(dir)` for held arrows, while `down()` exists.
  - It is not said whether diagonals are allowed.
  - Keys held when the fight opens (an arrow, or B from running) could act at once.
- **Action:** Name the mode. Move from `input.down()` on every step. Use `press` for A and B only, as edge presses. Ignore input until `enter` ends. State the rule on diagonals.

**M17. The C0 rows and the Technical Plan's `strike()` text do not match the written card**
- **Scope:** lines 48-49, 148-153, 255-256.
- **Problem:**
  - The table gives steps 949-950, and 951 sits in a row with no card name.
  - The "10 000 seeds" odds test is not in step-949.mjs, which uses scripted dice and 200 golden fights (`assets/golden-act.json`).
  - "Of any length" cannot be tested; the card lists won, fled, lost at 1 HP and a potion fight.
  - The card routes `doAttack` and `foeAnswer` through `strike()`, and `strike()` uses `damageOnce` on a plain hit with a floor of 1.
  - wander.js `seedFor` hashes; it does not draw from the world.
  - The after-landing duties are missing (step-671 into v2-superseded.txt; seeded play-throughs change).
- **Action:** Copy the card's wording into the rows and into piece 1. Write "own dice, as wanderers have, seeded by one world draw". Add the after-landing duties.

**M18. C8 does not list the tests it breaks or the leftovers it removes**
- **Scope:** line 264.
- **Problem:** Removing the menu battle breaks landed step tests, including step-951. "All suites" is not a list. The fate of `game.battle`, `view().log`, battle.json `lines`, and `act()` with its item and Run branches is open.
- **Action:** List the step tests to retire and the edits to v2-superseded.txt and RETIRED-PINS.md. Name the suites that must pass. Rebuild or delete `simulate()` and `act()` (see B5).

**M19. Words that a code-writing model can read two ways**
- **Scope:** lines 33, 49-51, 84-87, 96, 103, 139, 161-176, 203, 257-259.
- **Problem:**
  - "Reach" is both a distance and "the strike counts".
  - "Settled", "committed", "rolls", "lands" and "blow" are undefined.
  - "Starts from twice its reach" has two readings.
  - "Word" names a result label, a return value and a texts.json string.
  - "The switch runs each battle" and "Run is a roll" are ambiguous.
  - `strike`, `tell` and `round` each name a function or state, an event and a field.
- **Action:** Use "reach" only as a noun and "counts" for the outcome. Define committed, rolls and settled in the B2 table. Use "result label", "return value" and "battle words". Rename the `strike` state to `lunge`. Apply the line rewrites in Y7-1, Y7-3, Y9-6 and Y9-9.

**M20. Decisions 9 and 11 are only partly carried**
- **Scope:** lines 57-59, 87, 184-186, 263.
- **Problem:** Decision 9 says the die face is shown and AC is not; neither is stated. Decision 11's "money spent only after approval" is absent.
- **Action:** Add the die face and "AC is not shown" to the Drawing bullet. Add the approval gate to C7. A full decisions table is not needed (Z8-11).

**M21. Alternatives miss the options behind the new mechanisms**
- **Scope:** lines 229-242.
- **Problem:** The other remedies for hit-and-step-back and the alternatives to the fixed step are not recorded. Line 237 gives only "the author's choice" as its reason.
- **Action:** Add two rows: the B1 remedies not chosen, and record and replay or a dt-scaled step against the fixed step. Link the brief for the rest. Give line 237 a player-facing reason.

### Nit

- **N1.** Name core/herd.js and systems/animals.js as the engine's existing pure-core and thin-screen template (lines 122-126, 157-191).
- **N2.** Write "the hero", not "Rowan", in the descriptions of engine pieces (lines 157-177).
- **N3.** Fix the garbled `winNow`/`dice` comment in chunk-951.md:41-42 before queueing.
- **N4.** Require squared-distance comparisons, and no `Math.hypot`, sin or cos in state decisions, so results match across browsers.
- **N5.** Fix the diagram (lines 128-144): tag the fence `text`, add the menu-to-`strike()` edge, and move the fight-dice label to systems/battle.js.
- **N6.** Align the header status with the design record. Write the mock-up link as Markdown link text (lines 3-7, 18).
- **N7.** Use one `fight(foeId, {boss, as, backdrop, id})` form on lines 21 and 46.
- **N8.** Add Run (success and the failed-Run cost) to CUJ 2 and the short swing to CUJ 1. No new CUJs.
- **N9.** "A attacks" reads as the article "a"; write "the A button" (lines 16, 161, 187).
- **N10.** Use two names only for the dice: "world dice (`engine.rng`)" and "fight dice".
- **N11.** State the problem as fact (line 27). Paraphrase "Omg this is so much fun".
- **N12.** Write "a running total ... keeping the remainder" for "a store" (line 181).
- **N13.** Remove the hedges: "about 12 to 14" (line 57) and "about 4 seconds" (line 102).
- **N14.** Write "`fight()` keeps its arguments and return values" (line 126).
- **N15.** CUJ 2: Rowan heals at once, then stands drinking for one round (it matches line 174).
- **N16.** Define or link these terms: "golden tests", "the queue", "landed", "Claude side", "beat sheets", "bosses-by-flag", "option 3", "(i) popup", "draught" and "potion" (pick one), and the branch name.
- **N17.** C7: write "(Claude side, paid)", and add "no backdrop without an arena" to its test cell.
- **N18.** Closing paragraph (lines 266-269): one bullet per file; give units (px/s, px, s); name the two paths and the popup's file.
- **N19.** Offer the author approval of C0 on its own, with the step-671 supersede and the seed re-check from its overview.

### Declined

- **R9-20, K9-20, and the rename part of C6-14 and S7-2:** rename the `"battle"` switch. Declined: decision 5 fixes `"battle": "menu"|"arena"` (concepts_brief.md line 79), and it does not clash with `files.battle`.
- **S7-6:** move Open Questions. Declined: the house format (systems-before-ch1) puts them before the Technical Plan (Z8-11).
- **Risks for reduced motion and quitting mid-fight (from D7-9):** not carried. The engine has no reduced-motion setting, and quitting mid-fight behaves as it does in today's menu battle (Z8-4).

---

## Suggested order of work

1. Put B1 to the author.
2. Settle the data home (M3), the rules table (B2) and the card order (B3). These three decisions unlock most other items.
3. Rewrite the repeatability and fixed-step paragraph (B4, M2) and the balance goal (B5).
4. Fix the contract items: M1, M4, M5, M6, M15, M16.
5. Rewrite the table: M8, M9, M12, M17, M18, plus the tuning gate (M11) and the device check (M13).
6. Add the Risks section (M10), then the wording fixes (M19 and the Nits).

---

## Traceability matrix

Raw ID prefixes:
- Z5 = Stage 5 zoom-out
- C6 = Stage 6 comprehension
- D7 = Stage 7 design
- S7 = Stage 7 structural
- Y7 = Stage 7 style
- Z8 = Stage 8 zoom-out
- R9 = Stage 9 readiness
- K9 = Stage 9 codebase-details
- Y9 = Stage 9 style

The raw severity is the reviewer's own.

| Raw | Raw sev | Item | | Raw | Raw sev | Item |
|---|---|---|---|---|---|---|
| Z5-1 | Major | M1 | | D7-1 | Blocker | B1 |
| Z5-2 | Major | B2 | | D7-2 | Major | B5 |
| Z5-3 | Major | B4 | | D7-3 | Major | M1 |
| Z5-4 | Major | M2 | | D7-4 | Major | B2 |
| Z5-5 | Major | M4 | | D7-5 | Major | B2, M3 |
| Z5-6 | Major | B2, M3 | | D7-6 | Major | B4 |
| Z5-7 | Major | M3 | | D7-7 | Major | M4, M5 |
| Z5-8 | Major | M6 | | D7-8 | Major | M13, B4 |
| Z5-9 | Major | B3 | | D7-9 | Major | M10 |
| Z5-10 | Nit | N1 | | D7-10 | Major | M14 |
| Z5-11 | Nit | M3 | | D7-11 | Nit | B2, M1 |
| Z5-12 | Nit | M3, M12 | | D7-12 | Nit | M21 |
| Z5-13 | Nit | M17 | | D7-13 | Nit | M17 |
| Z5-14 | Nit | N2 | | D7-14 | Nit | M4 |
| Z5-15 | Nit | M5 | | D7-15 | Nit | M6 |
| Z5-16 | Nit | M18 | | D7-16 | Nit | M16 |
| Z5-17 | Nit | M17, N3 | | D7-17 | Nit | B2, M3 |
| C6-1 | Blocker | B2 | | S7-1 | Blocker | M10 |
| C6-2 | Major | M3 | | S7-2 | Major | M3 (rename part declined) |
| C6-3 | Blocker | B2 | | S7-3 | Major | B3 |
| C6-4 | Blocker | B2, M7 | | S7-4 | Major | M20 |
| C6-5 | Blocker | M7 | | S7-5 | Major | M21 |
| C6-6 | Major | B3, M6 | | S7-6 | Nit | Declined |
| C6-7 | Major | M9 | | S7-7 | Nit | N8 |
| C6-8 | Nit | M17 | | S7-8 | Nit | N5 |
| C6-9 | Major | B4 | | S7-9 | Nit | M19 |
| C6-10 | Major | B2, M7 | | S7-10 | Nit | N6 |
| C6-11 | Major | B1, B2 | | S7-11 | Nit | N7 |
| C6-12 | Major | M1 | | S7-12 | Nit | M9 |
| C6-13 | Major | M4, B3 | | Y7-1 | Major | M19 |
| C6-14 | Major | M3 (rename part declined) | | Y7-2 | Major | M19, B2 |
| C6-15 | Major/Nit | B2, M7, M20 | | Y7-3 | Major | M19 |
| C6-16 | Major | B5 | | Y7-4 | Major | B2 |
| C6-17 | Major | M13 | | Y7-5 | Nit | N9 |
| C6-18 | Nit | N16 | | Y7-6 | Nit | M19 |
| C6-19 | Nit | M12 | | Y7-7 | Nit | N10 |
| Z8-1 | Major | B5, M18 | | Y7-8 | Nit | B3 |
| Z8-2 | Blocker | B1 | | Y7-9 | Nit | N11 |
| Z8-3 | Major | B2, M7 | | Y7-10 | Nit | N12 |
| Z8-4 | Major | M10 | | Y7-11 | Nit | N13 |
| Z8-5 | Major | M3 | | Y7-12 | Nit | N14 |
| Z8-6 | Major | M11 | | Y7-13 | Nit | N15 |
| Z8-7 | Major | B3 | | Y7-14 | Nit | N16 |
| Z8-8 | Major | M12 | | R9-1 | Blocker | B4 |
| Z8-9 | Major | M13, B4 | | R9-2 | Blocker | B3 |
| Z8-10 | Major | B4 | | R9-3 | Blocker | M7 |
| Z8-11 | Nit | M19, M20, M21, N8 | | R9-4 | Blocker | B2 |
| Z8-12 | Nit | N19 | | R9-5 | Major | B2 |
| K9-1 | Blocker | B5 | | R9-6 | Major | M3 |
| K9-2 | Blocker | M9 | | R9-7 | Major | M15 |
| K9-3 | Major | M3 | | R9-8 | Major | M3 |
| K9-4 | Major | B4 | | R9-9 | Major | M9 |
| K9-5 | Major | M2 | | R9-10 | Major | M4 |
| K9-6 | Major | B3 | | R9-11 | Major | B4 |
| K9-7 | Major | M4 | | R9-12 | Major | M1 |
| K9-8 | Major | M1 | | R9-13 | Major | M8 |
| K9-9 | Major | B2, M3, M14 | | R9-14 | Major | M18 |
| K9-10 | Major | M15 | | R9-15 | Major | B5, M13 |
| K9-11 | Major | M16 | | R9-16 | Major | M12 |
| K9-12 | Major | M5 | | R9-17 | Major | M14 |
| K9-13 | Nit | M17 | | R9-18 | Nit | M17 |
| K9-14 | Nit | M17 | | R9-19 | Nit | N4 |
| K9-15 | Nit | M1 | | R9-20 | Nit | Declined |
| K9-16 | Nit | N3 | | Y9-1 | Major | M17 |
| K9-17 | Nit | M17 | | Y9-2 | Major | M17 |
| K9-18 | Nit | B4 | | Y9-3 | Major | M17 |
| K9-19 | Major | M6 | | Y9-4 | Blocker | M8 |
| K9-20 | Nit | Declined | | Y9-5 | Major | M19, B2 |
| | | | | Y9-6 | Major | M19 |
| | | | | Y9-7 | Major | B3 |
| | | | | Y9-8 | Major | B3 |
| | | | | Y9-9 | Major | M19 |
| | | | | Y9-10 | Major | M3 |
| | | | | Y9-11 | Major | B5 |
| | | | | Y9-12 | Major | M12 |
| | | | | Y9-13 | Major | M9 |
| | | | | Y9-14 | Nit | M18 |
| | | | | Y9-15 | Nit | N17 |
| | | | | Y9-16 | Nit | N16 |
| | | | | Y9-17 | Nit | N18 |
| | | | | Y9-18 | Nit | M15, M6 |

**Severity changes from the raw findings, with reasons:**
- **C6-4, C6-5, R9-3: Blocker -> M7 (Major).** Interface shapes and step order belong in each card's reference diff (Z8-3). The rule decisions inside C6-4 stay in B2.
- **R9-13 and Y9-4: Blocker -> M8 (Major).** These are table rewrites, not design decisions.
- **K9-2: Blocker -> M9 (Major).** Each path fix is one line.
- **S7-1: Blocker -> M10 (Major).** The section is wanted but short (Z8-4).
- **Z8-1 and D7-2: Major -> B5 (Blocker).** The Goal and C5 rest on a false description of balance.mjs, which the synthesizer verified.
- **Z5-2: Major -> B2 (Blocker).** One shared round is part of the core rules.
