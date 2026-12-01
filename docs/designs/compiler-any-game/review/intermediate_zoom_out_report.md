# Goldfish Review Report: Stage 8, Intermediate Zoom Out

**Target:** `docs/designs/compiler-any-game/design.md` (Draft 3, lines 1-1359)
**Reviewer:** `egm-zoom-out`, one pass
**Standard:** `resources/document_standards/zoom-out-standard.md`
**Inputs:** the four earlier reports in this folder (`zoom_out_report.md`, `comprehension_report.md`, `critic_report.md`, `implementation_readiness_report.md`); `docs/designs/engine-rework/north-star/revisit.md`; `docs/design-records/engine-rework.md`; the Half 2 part of `engine-rework/review/readiness_rereview_report.md`. The reviewer did not read `solarus.md` and `tuxemon.md` in full. It relied on the citations in `revisit.md` and in the critic report.
**Question asked:** should the Blockers and Majors be answered by removing scope rather than adding spec, given the 7-session time box?
**Counts:** 1 Blocker, 4 Major, 3 Nit

**Verdict: Rework the scope. Do not add spec to cover every finding.**

Across the four reports there are 76 Blockers and Majors: Zoom-Out 1 Blocker and 7 Majors, Comprehension 2 and 22, Critic 0 and 19, Readiness 3 and 22. About 27 of them go away if the features they attack are cut or deferred. None of those features is on Chapter 1's path:

- the manifest and `- was:`;
- the general `searches` and `item-spots` readers and the event-type table;
- `emptied:`, `takes` and `free`;
- the schema's `entries` part and the engine half of `lift.schema`;
- the `pages.json` side file;
- S2 and `sign`;
- the fixture game;
- the browser takeover checks.

Of the roughly 49 left, about 35 are one-sentence fixes. About 10 need real spec, and most of those sit in phases 0 to 4, which Chapter 1 needs anyway. The smaller scope below comes to about 6.25 sessions, with phase 7 as a 0.5 stretch.

Facts checked by the synthesizer:
- `game-v2/core/content.js:146-153` skips a repeated flag and does not throw, which settles Comprehension M11.
- `content.js:185-190` throws on a `quests` key that is already in an earlier pack, which is the mechanism behind IZ-2.

Facts checked by the main session:
- The RPG Maker page rule is confirmed by the official MZ/MV help.
- The round name V2LF is taken (`sprints/queue.json:1175`).

## Prioritized Findings (Blockers -> Major -> Nits)

### IZ-1. Answer the reports by cutting scope, not by adding spec - Severity: Blocker
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Phase table (lines 73-91); Risks row on the time box (line 1008); Goals (lines 166-175); the whole Detailed Plan
* **Discrepancy Description:**
  - The plan counts 9.0 sessions. After both named fall-offs it still counts 8.0 (line 91).
  - More than a third of the 76 Blockers and Majors attack features that one of two things already covers. Either answer 4a lets them fall off (line 220), or they have one user or none:
    - S2 and `sign`;
    - the phase 7 side file;
    - the manifest and `- was:` (rows 1.5, 1.7);
    - `emptied:` and `takes` (row 8.3);
    - `searches`, `item-spots` and the event types (rows 5.1, 5.2, 5.6, 5.7);
    - the schema's `entries`, `pack` and `files` parts (lines 886-888);
    - the fixture game (row 2.8).
  - Writing spec for all of these would cost about a session of design work, for code that would probably be dropped at the kill point anyway.
* **Rationale & Recommendation:** Adopt the scope in "Proposed smaller scope" below. Write spec only for what stays. Move every cut feature to Future Improvements, each with the trigger that brings it back.

### IZ-2. Missed: where the record of a quest that spans two chapters lives - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Line 465 (`the-restless-crypt`, `chapter: 1`, declared in the Prologue's sheet); row 4.3 (line 1197); line 587; test `chapter.cross` (line 1305)
* **Discrepancy Description:**
  - The crypt quest's record is in `P.json:3974-3979`, and the byte gate freezes it.
  - Chapter 1 writes the quest's later steps.
  - The design never says that a pack's `quests` holds only the quests declared in its own sheet. If the emitter writes the record wherever a quest is used, C1 repeats the key. Row 4.3 then stops the compile. Without row 4.3, the load throws instead (`content.js:185-190`, verified).
  - `chapter.cross` never loads the two packs together, so no test would catch this.
  - This is Chapter 1's main quest.
* **Rationale & Recommendation:**
  - Add the rule: "A pack's `quests` holds only the quests declared in its own sheet. Steps for an earlier pack's quest go into talks, journal lines and things only."
  - Extend `chapter.cross` to load P and the stub together, with no `ContentError`.

### IZ-3. Missed: dropping phase 7 leaves Chapter 1 checked against the old, narrower talk box as a hard error - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 918-919, 936, 359, 150
* **Discrepancy Description:**
  - The old box is 22/29 columns wide. The engine's box is 28/37 (line 150).
  - Chapter 1's lines will be written for the engine's box.
  - If phase 7 falls off, the compile refuses lines that fit the game. That is against the intent of answer 5a.
  - Zoom-Out finding 1 called this fall-off harmless, because the old model is "only stricter". It is not harmless for Chapter 1.
* **Rationale & Recommendation:** In row 2.5, turn the old model's fit failures into report warnings. Phase 7 then becomes a pure stretch item.

### IZ-4. Missed: the hand-over is proven twice, and cutting one proof removes Readiness B2 - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Step-927 check `saves` (line 705); row 4.10 (line 1204); `chapters.quiet` and `chapters.takeover` (line 1306); row 4.11 (line 1205); line 1012
* **Discrepancy Description:**
  - Step 927 already covers the hand-over at the data level. Its `saves` check runs on kept saves 7 and 8, and `pick.before`, `pick.after` and `pick.fallback` cover the rest.
  - The Python tests `begins.every` and `begins.thing` cover the compiled marks.
  - The browser checks `chapters.quiet` and `chapters.takeover` prove all of this again. Some of what they observe cannot be read through `hook.js` (Readiness M6). They are also the reason for the expected-failure entry that the v2 suite ignores (Readiness B2).
* **Rationale & Recommendation:**
  - Cut both browser checks and row 4.11.
  - Keep two checks in `lift.chapters`: the kept saves load, and the Prologue play-through passes with the stub listed.
  - Step 927 uses the compiled stub pack, copied into `assets/`. This also answers Readiness M15.

### IZ-5. Missed: narrowing the goals needs a record amendment, and the time box may be 6 sessions - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Goals (lines 166-175); lines 89, 1008; `docs/design-records/engine-rework.md:29-30`
* **Discrepancy Description:**
  - The record defines "engine done" as "every goal's measure passes".
  - Draft 3's own fall-off order already breaks G6's S2 clause (line 169).
  - Half 1's kill point is the end of session 4. If Half 1 runs to that point, Half 2 gets 6 sessions, not 7. Comprehension M18 noticed the two ways the kill point is stated, but not this consequence.
* **Rationale & Recommendation:**
  - Rewrite each goal's measure to fit the scope that is kept.
  - Ask the author for one amendment to the record that accepts the narrowed measures.
  - Plan to about 6 sessions.

### IZ-6. A simpler home for quest declarations: one `story/quests.json` per game - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Q9 (line 209); line 414; `Sources(content_dir, sheets)` (line 394)
* **Discrepancy Description:** Tuxemon keeps missions in one table for the whole game (Critic M7). One file would remove three things: the read of every sheet, the stop for a quest declared in two sheets, and the ownership question in IZ-2.
* **Rationale & Recommendation:** Offer it to the author. Q9 was the author's decision.

### IZ-7. Cut D4, the `free` step - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** D4 (line 234); line 459; rows 3.4, 3.7; line 950; line 1027
* **Discrepancy Description:** `pellas-knight` declares no steps (line 466). The sample's chest step can be a `fetch` step instead (line 457; not run), and the stub's quest can be talk, talk. After that, nothing uses `free`.
* **Rationale & Recommendation:** Cut `free`. This also settles Comprehension M8.

### IZ-8. Move the code-level detail out of the design - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 349-384, 393-410, 675-721, 1296-1312
* **Discrepancy Description:** The reviewer agrees with Zoom-Out finding 14. After the cuts, the read table, the step-927 checks and the test matrix belong in the card folder or in an appendix.
* **Rationale & Recommendation:** Move them. This removes the ground for parts of Comprehension M13 and Readiness M19.

## Each earlier Blocker and Major: cut, defer or spec

In the tables below, "spec-1" means a fix of one sentence or one table row.

### Zoom-Out (`zoom_out_report.md`)

| Id | Decision | What goes, what is lost / minimum spec |
|---|---|---|
| 1 (B) | IZ-1 | Smaller scope, and one definition of the kill point (IZ-5) |
| 2 | **Defer** the generalisation | Lines 495-518 and 768-819 and rows 5.6-5.7 go to Future Improvements. Kept: the hero from `Sources`, `- hero:`, conds and storytree, the prose, and the cellar and candle literals moved into `staging` under today's keys |
| 3 | **Cut** row 2.8 and S2 | The unit tests re-base on `game-v2/data` and the sample game. Lost: a proof of the hand-over on a second game |
| 4 | No change (disagrees) | One sentence: the compiler marks every list that has a `when`, so it never reads the first-true set |
| 5 | **Cut** the manifest, `ids.py`, `mint` and `- was:` | Kept: `- id:`, the keepsake `id` column, `- attach:`, and the "missing" and "twice" checks inside the compile |
| 6 | **Defer** `entries`, `pack` and `files` | Kept: `commands`, `conditions`, `triggers`, `objects`, `pages` |
| 7 | **Defer** the engine half of `lift.schema` | Meanwhile, a Python test: the compile fails when one verb is taken out of a scratch schema file |
| 8 | **Cut** `emptied:` and `takes` | The sample errand becomes talk, fetch, talk, with a plain loot chest |

### Comprehension (`comprehension_report.md`)

| Id | Decision | Note |
|---|---|---|
| B1 | **Cut** (dissolves) | The clash disappears once the `drafts` list and the `sign` kind are cut |
| B2 | **Spec** | Root: a scratch copy of `story/` plus the stub's files. Content: a scratch copy of `game-v2/` whose `game.json` gains `C1` with `begins`. Chapter id `C1`. One command line. One helper |
| M1 | **Spec, minimum** | A table of the top-level setup keys. An unknown key is an error |
| M2 | **Spec, minimum** | A JSON skeleton of the five kept parts. Say whether `scene` is a verb |
| M3, M4 | **Cut** | They go with the manifest |
| M5, M16 | **Cut** | `takes` and `emptied:` |
| M6, M7, M8, M9, M10, M12, M18, M19, M20 | spec-1 each | M11 is settled: `content.js:146-153` skips a repeated flag (verified) |
| M13 | Mostly cut (IZ-8) | Keep one sentence on "the long-page check" against the page limit |
| M14 | **Cut** | Phase 7 becomes a stretch item. If it is built, `lift.fit` walks the pack |
| M15 | **Defer** | The event `type` table |
| M17 | Spec, small table | Map R1-R8 and the critic items to sections |
| M21 | spec-1 | Unit-test the mark function on a hand-made pack |
| M22 | Spec | Per phase: which Half 1 files it reads or edits, and what it waits for |

### Critic (`critic_report.md`)

| Id | Decision | Note |
|---|---|---|
| M1 | spec-1 | Record that 1a departs from the studies. Disagrees that the author must be asked again |
| M2, M3, M4, M7, M11, M19 | spec-1 each | Fix labels and precedents. For M2, the RPG Maker rule is now confirmed |
| M5 | **Cut** | It goes with `- was:` |
| M6, M18 | **Defer** | Reword M6 as "a partial copy; the engine side follows later" |
| M8 | Mostly **cut** | Still to label: the `begins` stops, `$hero`, D11 and the loot shape |
| M9, M10, M12, M14, M15, M16 | Spec (wording) | Cheap. Do them |
| M13 | = Comprehension M12 | |
| M17 | = Comprehension M22 | |

### Readiness (`implementation_readiness_report.md`)

| Id | Decision | Note |
|---|---|---|
| B1 | spec-1 | Rename the round. V2LP is absent from `queue.json`; also check `sprints/ready/` |
| B2 | **Cut** | See IZ-4 |
| B3 | Spec | Register only the ids that are kept |
| M1, M7, M15 | Spec | The `--emit` command line; split phase 4 into 4a and 4b; the card's file list |
| M2 | = Comprehension M22 | |
| M3 | = Comprehension B2 | |
| M5 | = Comprehension M20 | |
| M4, M16, M18-M21 | spec-1 each | |
| M6, M9, M10, M13, M14, M22 | **Cut** | |
| M8 | Cut to two checks | The data checker keeps only its cross-pack checks |
| M11 | = Comprehension M2 | |
| M12, M17 | **Defer** | |

## Proposed smaller scope (about 6.25 sessions, plus a 0.5 stretch)

| Phase | Kept | Cut or deferred | Sessions |
|---|---|---|---|
| 0 | Byte gate as a subprocess test; ids registered | — | 0.25 |
| 1 | `- id:`, keepsake `id`, `- attach:`, "missing" and "twice" checks in the compile, `.` allowed in ids | Manifest, `ids.py`, `mint`, `- was:` | 0.5 |
| 2 | `Sources`, `FROM-THE-OLD-GAME.md`, sheet v3 `quests`, old emitter retired, tests re-based, fit failures as warnings (IZ-3) | Fixture game | 1.0 |
| 3 | `staging` and `notes` moved with the comparison test; table of setup keys; stub C1 | Per-key staging checks, `free` | 1.25 |
| 4a | The mark, the stops, `Sources.packs` and `earlier`, the IZ-2 rule, two data-checker checks, `lift.chapters` (saves and play-through) | Per-entry checks; browser takeover checks | 0.5 |
| 4b | The card (renamed round) and step 927 with the compiled stub; the step-868 patch in the same commit | Expected-failure entry | 0.25 |
| | *Chapter 1's needs end here* | | *3.75* |
| 5 | Hero from `Sources`, `- hero:`, conds and storytree, prose, literals into `staging`, boundary check on the compiler | Draft kinds, event types, `drafts`, `hero_voice`, `long_ok` | 0.75 |
| 6 | `schema.json` with five parts, read by the compiler and the data checker; a Python drift test | `entries`, `pack`, `files`; the engine half of `lift.schema` | 0.5 |
| 7 (was 8a) | `kinds.json`, `$hero`, plain loot `chest`, the sample compiled from its sources | `emptied:`, `takes` | 0.5 |
| 8 (was 9) | Handheld test, merge 2 | — | 0.75 |
| | **Total** | | **6.25** |
| Stretch | Page fit: `lift.fit` walks the pack, no side file | S2 and `sign`, removed from Half 2 entirely | +0.5 |

## Where this reviewer disagrees with earlier reviewers

- **Zoom-Out 4:** overstated. The compiler marks every list that has a `when`, so it does not need the first-true set. A schema attribute would tie phase 4 to phase 6.
- **Zoom-Out 3:** agrees with cutting the fixture game, but would re-base the tests on `game-v2/data` as well as on the sample game.
- **Zoom-Out 1:** the reason it gives for dropping phase 7 is wrong in its effect on Chapter 1 (IZ-3). The drop itself stands.
- **Zoom-Out 12:** keep `--emit engine` as accepted, because today's default is `phaser`.
- **Critic M1:** no need to ask the author about 1a again. `revisit.md:244-245` already offered a story number, with its cost.
- **Critic M6:** importing `schema.json` into the engine is card work. Defer it.
- **Readiness M6, M14:** cut the observations rather than plan hook cards.
- **Comprehension M1:** a table of the top-level keys is enough. A full setup schema is not needed.

## Limits

- The session counts are guesses.
- `sprints/ready/` was not checked for a free round name.
- A `fetch` step for the sample chest was not run.
- `solarus.md` and `tuxemon.md` were not read in full.
