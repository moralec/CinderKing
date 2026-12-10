# Goldfish Review Report: Stage 8, Intermediate Zoom Out

**Target:** `/home/moralec/Work/CinderKing/docs/designs/action-battle/design_draft.md` (lines 1-269, full file; not edited since Stage 5)
**Reviewers:** `egm-zoom-out` (one instance). It read zoom_out_report.md, comprehension_report.md and critic_report.md.
**Standard:** `resources/document_standards/zoom-out-standard.md`
**Result:** 1 Blocker, 9 Major, 2 Nit, plus a set of weight changes to earlier findings

The design's overall shape still holds: a pure core behind an unchanged `fight()`, the fight's own dice, a switch, and a fixed step. Nothing in Stages 6-7 calls for splitting the design. Two findings change what the design must settle: the balance check is aimed at the wrong target (Z8-1), and the hit-and-step-back hole goes back to the author (Z8-2). Many of the Stage 6-7 asks belong in the cards, not in the design. Doing all of them would roughly double the document without making it more correct.

The synthesizer checked one point: the brief's decision 5 does fix the switch as `"battle": "menu"|"arena"` in game.json (concepts_brief.md line 79). This supports Z8-5's point that the key should not be renamed.

## Prioritized Findings (Blockers -> Major -> Nits)

### Z8-2 Hit-and-step-back (D7-1) must go to the author, not be fixed in review - Severity: Blocker
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 99-104, 171-172, 203. Related: D7-1, C6-1, C6-11, decision 2, brief point 4.
* **Discrepancy Description**: Brief point 4 named hit-and-step-back as its own case. The author chose walls plus bold "without a blow exchanged". That remedy does not cover the case, because the hero's own blows reset bold. Both of D7-1's fixes would change a settled decision, so a quiet edit would overturn decision 2.
* **Rationale & Recommendation**: Give the author one short choice:
  - (a) Mutual reach: one reach per fight, the larger of the two sides' reaches, used for both sides' commit checks. This also settles half of C6-1.
  - (b) Bold resets only on the foe's own settled strike.
  - (c) The brief's "slowed after a swing".
  
  Whichever he picks, add the C1 poke-and-retreat test.

### Z8-1 The `simulate()` goal rests on a wrong reading of the balance test - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 49-50, 167-168, 214-215, 261, 264. Reweights D7-2 and C6-16; replaces Z5-16.
* **Discrepancy Description**: tests/balance.mjs is a browser suite. It walks the story up to each boss, fights 400 times, and checks a band: a 40-85% win rate with no potions (`BAND`, line 16). Only engine/test/review/r7-battle.mjs and the step-427 test call core `simulate()`. Line 214 would send C5 down the wrong path and drop the real balance check.
* **Rationale & Recommendation**: New Goal: "balance.mjs fights each chapter boss in the arena through autofight and `arenaStep`, and the existing 40-85% band holds." Keep the round clock (decision 4). After C8, update r7-battle and delete `simulate()` and `act()`. `arenaStep` must run many steps per call, or 400 browser fights per boss will be slow.

### Z8-3 Most Stage 6 detail belongs in the cards; the design needs one short rules table - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 157-191. Related: C6-2, C6-3, C6-4, C6-5, C6-9, C6-10, C6-15, Y7-1, Y7-2, S7-9, D7-4, D7-11.
* **Discrepancy Description**: Each card carries a reference diff with signatures and shapes (see chunk-949.md). The project's other design (systems-before-ch1) keeps those out of its Technical Plan. Putting step order, payloads, hook names and coordinates in the design would mean writing them twice.
* **Rationale & Recommendation**: The design gets one table of 8-10 rules that change play or balance. It doubles as the glossary:
  - a commit uses the side's round, and the round counts from the commit;
  - both rounds are ready when `enter` ends;
  - a short swing is not committed, uses no round and does not reset bold;
  - a drink and a failed Run each cost one round;
  - the hold and the pause freeze every timer;
  - rolls on the same step go hero first, the second after the first's hold;
  - a side at 0 HP does not roll;
  - the lunge and the knockback are drawn only;
  - the bold rule, as decided in Z8-2;
  - A and B are edge presses, ignored until `enter` ends.
  
  The cards get C6-4's exact step order, the C6-5 shapes, C6-9's hook, C6-10's coordinates, C6-15's timings and C6-2's units. Reweight: C6-4 and C6-5 become card requirements; C6-3 stays a Blocker and is answered by the table.

### Z8-4 The Risks section is needed but small: downgrade S7-1 / D7-9 to Major - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** S7-1, D7-9; lines 224-227
* **Discrepancy Description**: Several of the ten listed risks are already handled by the design's shape: drift (the switch plus a shared `strike()`), data (Z8-5), the 4-step cap. Others do not apply: the engine has no reduced-motion setting, and quitting mid-fight behaves as it does today.
* **Rationale & Recommendation**: At most five rows, each with an owner card: Qwen writing a real-time state machine (pure core, Node tests, herd.js as the template); play-throughs failing under autofight; device frame time; art over $6; tuning churn (Z8-6). Fold "The handheld" into it.

### Z8-5 Stages 5-7 propose conflicting homes for the new data; decide that first - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 198-208, 260, 266-268. Related: Z5-6, Z5-7, Z5-11, Z5-12, C6-2, C6-14, D7-5, S7-2.
* **Discrepancy Description**: Five proposals compete:
  - Z5-7: no new files;
  - S7-2: new files under `files.*`;
  - C6-2 / C6-14: field tables for foes.json and arenas.json;
  - Z5-11: looks in layouts;
  - Z5-6 / D7-5: hero and arena blocks with no named home.
  
  The "key collision" in C6-14 / S7-2 is not real: `files.battle` and a root `"battle"` do not clash, and decision 5 fixes the name.
* **Rationale & Recommendation**: Choose one plan, then write one field table. Proposal:
  - foe behaviour and frames in each battle.json `monsters` entry;
  - the arena floor and walls in backdrops.json;
  - an `arena` rules block in battle.json (shared round, hero speed, reach and swing, bold factor, hold);
  - looks in `layouts.arena`;
  - no boss fields until C6.
  
  If the author prefers new files, keep S7-2's `files.*` keys.

### Z8-6 Missed by every stage: settle the tuning numbers before C5, or every seeded suite churns - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 74-75, 261, 267-268
* **Discrepancy Description**: Round, reach, speed, tell and bold all change every seeded play-through and the boss band. Only the Risen and the wolf have numbers. Tuning after C5 would break chapter1-play, play, story and balance together on every tweak.
* **Rationale & Recommendation**: Add a gate between the screen card and C5: play on the device and fix the round and every Prologue and Chapter 1 foe's numbers, then move the tests. Note this under Open Questions and Risks.

### Z8-7 Reorder the cards once, covering every ordering finding together - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 253-264. Related: C6-6, C6-7, Z5-9, C6-13, S7-3.
* **Discrepancy Description**: C2 needs data from C4 and the switch and hook from C3. The battle.js refactor has no step. The end-of-fight duties are bundled into 962.
* **Rationale & Recommendation**: Keep C0. Then:
  1. pure core (spec as arguments);
  2. data and schema (no boss fields; the path `test/data-check.mjs`);
  3. battle.js refactor (open, close, potions and end duties pulled out, behaviour unchanged);
  4. screen;
  5. B menu, switch and hook;
  6. the Z8-6 tuning gate;
  7. tests, bosses, art, removal.
  
  C8's game.json edit moves to the Claude side. One sentence explains why the order differs from the brief's (S7-3).

### Z8-8 C6 (bosses) is in scope but has no design yet: make it a gated addendum, not a card row - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 55-56, 76-77, 262. Related: C6-19, Z5-12, R9-16.
* **Discrepancy Description**: The author settled bosses as in scope (brief point 11). The C6 row still has step numbers and a non-test.
* **Rationale & Recommendation**: Keep the Goal. Replace the row with "C6: a design addendum (ranged attacks and phases, from the beat sheets), approved before its card is written; steps given then". Keep the boss's own arena lookup in the data card, because CUJ 4 needs it.

### Z8-9 D7-8 conflicts with good de-risking: keep the early device check and add a later one - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 54, 224-227. Related: D7-8, C6-17.
* **Discrepancy Description**: The device is the risk that could undo the whole approach, so check it right after the screen card. D7-8's render-to-texture point is real: gfx/draw.js has `image()` and no texture bake.
* **Rationale & Recommendation**: After the screen card, run a synthetic worst case on the device: 16 particles, two animated sprites, die, word, bars. Pass at a 95th-percentile frame time of 16.7 ms or less over 60 s, on the device's renderer. Re-check after C6 and C7. Draw the floor as one pre-painted picture through `engine.draw.image`.

### Z8-10 Merge the repeatability findings into one rule and make CUJ 5 honest - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 52-53, 113-118, 181-183. Related: Z5-3, Z5-4, D7-6, C6-9.
* **Discrepancy Description**: If play-throughs drive only `arenaStep` with frames suspended, the frame rate never enters a play-through, so CUJ 5's "slower frame rate" tests nothing.
* **Rationale & Recommendation**: Make two claims:
  - (a) Core: the same seed and per-step keys give the same events (C1, Node).
  - (b) Screen: scripted keys give the same steps at 30 and 60 fps (one test).
  
  Play-throughs and balance use `arenaStep` only. Looks never draw from the fight dice or the world dice. Write "the battle draws once from the world dice".

### Z8-11 Several Stage 7 additions are bloat or clash with the house format - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** S7-4, S7-5 / D7-12, S7-6, S7-7, Y7-2, S7-9
* **Discrepancy Description**: A decisions table repeats the brief. A full alternatives list repeats the brief. systems-before-ch1 also puts Open Questions before the Technical Plan. Several new CUJs are not needed.
* **Rationale & Recommendation**:
  - S7-4: fix only the gaps: the die face shown and AC hidden in Drawing; "money only after approval" in C7.
  - S7-5: add two Alternatives rows (the hit-and-step-back remedy; record and replay against the fixed step) and link the brief for the rest.
  - S7-6: drop it.
  - S7-7: add Run to CUJ 2 and the short swing to CUJ 1.
  - Y7-2 / S7-9: the rules table is the glossary; rename the `strike` state to `lunge`.

### Z8-12 C0 could be approved on its own now - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Line 251; v2-fight-dice/00-OVERVIEW.md line 4
* **Discrepancy Description**: C0 is written, proved on a scratch copy, and useful without the arena.
* **Rationale & Recommendation**: Offer the author approval of C0 ahead of the rest, with the step-671 supersede and the seed re-check.

## Weight changes to earlier findings

| Earlier finding | Change | Reason |
|---|---|---|
| D7-1 | stays Blocker, now an author decision (Z8-2) | any fix changes decision 2 |
| C6-4, C6-5 | Blocker -> card requirement | detail belongs in the cards (Z8-3) |
| C6-3 | stays Blocker | answered by the rules table |
| S7-1 / D7-9 | Blocker -> Major, five rows at most | Z8-4 |
| D7-2, C6-16 | Major -> Nit | answered by the existing 40-85% band (Z8-1) |
| Z5-16 | replaced | delete `simulate()` and `act()` after C8 (Z8-1) |
| S7-4, S7-6, S7-7 | -> Nit, or drop | Z8-11 |
| Z5-6, Z5-7, Z5-11, C6-2, C6-14, D7-5, S7-2 | kept, resolved by one decision | Z8-5 |
| C6-14 / S7-2 key rename | rejected | decision 5 fixes `"battle"` |
| D7-8 timing vs draft line 226 | resolved | keep the early check and add a later one (Z8-9) |
