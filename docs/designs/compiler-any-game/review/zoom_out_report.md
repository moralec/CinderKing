# Goldfish Review Report — Stage 5, Initial Zoom Out

**Target:** `docs/designs/compiler-any-game/design.md` (Draft 3, lines 1-1359)
**Reviewers:** `egm-zoom-out`, two separate passes (A and B)
**Standard:** `resources/document_standards/zoom-out-standard.md`
**Counts:** 1 Blocker, 8 Major, 5 Nit

Both passes found the context sufficient: P1-P9 and G5-G12 are clear. Background they checked:

- The box is 10 sessions in total, Half 1 takes 3, so Half 2 gets 7 (`docs/design-records/engine-rework.md:29`).
- Half 1 already committed a complete sample game folder at `game-v2/test/sample-game/data/`.
- Half 1's boundary-check helpers are in `tests/lift.mjs`.
- The compiler also reads maps from `tools/maps/places` (`tools/story/emit_engine.py:323`).

Both passes judged these sound, with no finding:

- The `begins` flag approach (Solarus b905, Tuxemon flag gating, one engine card, P.json unchanged).
- Rejecting Alternative J.
- Reusing the `lift.mjs` helpers.
- Phase 7 as an engine fitter run by a test.
- Keeping N6 out of Half 2.

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. The plan does not fit the 7-session box, even after its own cuts - Severity: Blocker
* **Reviewer Lens:** `zoom-out` (A and B)
* **Affected Scope:** Phases table, lines 73-91; Risks, line 1008; Changed-from-Draft-2 item 10, lines 46-47; line 220
* **Discrepancy Description**:
  - The plan counts 9.0 sessions against a box of 7.
  - The named fall-off order (phase 8 part 2, then phase 7) saves 1.0, which leaves 8.0.
  - Line 91 itself says the kill point "will probably be reached".
  - Draft 3 grew by 0.5 over the brief (8.5 in `revisit.md:34`): phase 7 went from 0.25 to 0.5, and Chapter 1's needs from 4.5 to 4.75.
  - If phases run in order, the kill point lands partway through phase 6. At that point phases 5 and 6, which are not on the fall-off list and are not needed for Chapter 1, would be done. G8 (kinds) and the sample compiled from its sources would not. That is not the fall-off order answer 4a sets.
* **Rationale & Recommendation**:
  - Make the plan fit 7.0 now, and name every cut in the design.
  - Candidates, from findings 2-8 below:
    - Drop phase 8 part 2 / S2 (0.5).
    - Drop phase 7 (0.5). The old model is only stricter than the game, line 936.
    - Narrow phase 6 to the name lists (0.25-0.5).
    - Defer the `searches`/`item-spots` generalisation (about 0.5).
    - Drop the fixture game (about 0.25).
    - Drop the manifest and `- was:`.
  - Or ask the author to raise the box openly.
  - Rewrite the Risks row so the kill point is a safety margin, not the expected outcome.

### 2. Phase 5 generalises draft kinds that each have one user - Severity: Major
* **Reviewer Lens:** `zoom-out` (A and B)
* **Affected Scope:** Lines 495-518, 768-819; rows 5.1, 5.2, 5.6, 5.7 (lines 1219-1225); names-seam table, lines 760-762
* **Discrepancy Description**:
  - `searches` (built from the one cellar) and `item-spots` (from the one candle spot) become general draft kinds.
  - They bring `id_prefix`, `while`, `backdrop`, a `states` renaming table, a free-form `do` list, golden suites and grammar docs.
  - The events `type` table has seven types, several of which have a single instance.
  - Only the Prologue uses any of these; the sample game uses neither.
  - The Tuxemon behaviours pattern covers only "a short line expands to plain entries". The grammars themselves are invented: the section name as the spot, `id_prefix`, `states`.
  - G7 asks only that game names leave the code.
* **Rationale & Recommendation**:
  - Meet G7 with the least change: move the literal map, prefix, flag, item and effect names into the `staging` data, and keep each reader's shape.
  - Limit phase 5 to the hero id, `- hero:`, conds.py/storytree.py and the prose.
  - Move the generalisation to Future Improvements ("when a chapter adds a search, the reader becomes a draft kind").

### 3. A new fixture game, plus two hand-over proofs, where the sample game already exists - Severity: Major
* **Reviewer Lens:** `zoom-out` (A and B)
* **Affected Scope:** Row 2.8 (line 1160); line 380; rows 3.7/4.4 stub-c1 (lines 1183, 1198); row 8.5; phase 8 part 2 / S2 (lines 960-970, 1270-1284)
* **Discrepancy Description**:
  - Row 2.8 creates `tools/story/tests/data/fixture-game/`. Half 1 already committed `game-v2/test/sample-game/`, which is exactly the Solarus "testing quest" pattern the design cites at line 943.
  - The hand-over is then proven twice, on stub-c1 and on S2. Line 1284 admits the stub alone proves G6 and G11.
  - Four fixtures mean four sets of data to keep in step with the schema and the data checker.
* **Rationale & Recommendation**:
  - Point the phase 2 unit tests at the sample game, with a minimal sources folder that phase 8 later grows.
  - Drop row 2.8.
  - Keep stub-c1 as the only hand-over proof (the kept saves are CinderKing's), and remove S2 from Half 2 outright rather than carrying it as a planned fall-off.

### 4. The first-true list becomes a new list kept in four places - Severity: Major
* **Reviewer Lens:** `zoom-out` (A)
* **Affected Scope:** Mark table, lines 572-589; card Change 1, line 681; data checker, lines 670-673; step 927 checks, lines 696-698; row 4.2, line 1196; G12, line 175; P6, lines 144-148
* **Discrepancy Description**:
  - Phase 4 writes the set {talks, places, journal, locks, lights, encounters}, plus the not-reordered set, by hand into four places:
    - `FIRST_TRUE` in content.js
    - the compiler's mark function
    - the data checker
    - step 927
  - Phase 6 exists to end exactly this kind of four-way duplication (P6), and G12 measures that no such list is left. The design adds a fresh copy two phases earlier.
* **Rationale & Recommendation**:
  - Give the schema file's `pack` part a per-list "picked" attribute (first-true / every / by-key). Have the mark function and the data checker read it, and have `lift.schema` check `FIRST_TRUE` against it.
  - Or state plainly that this is accepted as a fifth copy, and why.

### 5. The manifest and `- was:` add an index the pack already holds, and migrate nothing - Severity: Major
* **Reviewer Lens:** `zoom-out` (A: Major; B: Nit, merged at Major)
* **Affected Scope:** Ids, lines 738-744; rows 1.4, 1.5, 1.7 (lines 1140-1143); test `ids.lost`, line 1303
* **Discrepancy Description**:
  - The committed P.json already holds every id, and it is byte-gated. `manifest.<ch>.json` duplicates it only to detect an id that is gone.
  - The cited Tuxemon pattern (`save_upgrader.py`) rewrites saves. `- was:` only lets the compile pass, so a renamed id is still lost from saves, which is what P4 is about.
  - P4 names two kinds of id (follow-up replies and keepsakes). The manifest covers six.
  - `mint --write` is a convenience feature.
* **Rationale & Recommendation**:
  - Drop the manifest and check lost ids against the chapter's committed pack.
  - Either drop `- was:` (stop on a lost id and let the author decide), or make it a real save-loader migration in a later card.
  - Keep `mint` print-only.

### 6. The schema's `entries` part is a second copy of `validate` - Severity: Major
* **Reviewer Lens:** `zoom-out` (A and B)
* **Affected Scope:** Line 887; rows 6.2-6.3 (lines 1236-1237); Risks, line 1021; open items, lines 1343-1344
* **Discrepancy Description**:
  - `entries` moves every per-list field set and default out of `validate` and data-check.mjs into JSON, and both tools must interpret it.
  - The design names the risk at line 1021, but sets no limit on it.
  - Lines 1343-1344 say it is not yet known whether the field sets fit `entries` without losing a check.
  - It is the largest piece of a phase the plan probably cannot afford (finding 1).
  - P6 is mainly about the name lists, which the Solarus EntityData pattern covers cheaply.
* **Rationale & Recommendation**: Split phase 6. Do the name lists (plus CMD_FIELDS) now; that meets G12's measure. Defer `entries`, the defaults and the data checker's per-entry checks until a second consumer needs them.

### 7. `lift.schema` checks engine lists by reading JavaScript source as text - Severity: Major
* **Reviewer Lens:** `zoom-out` (A and B)
* **Affected Scope:** Lines 893-900, 907-908; Risks, line 1022; open item, line 1343
* **Discrepancy Description**:
  - The test compares `content.js:25-27` and `tiled.js:74-120` to the schema as text, because those lists are not exported.
  - How the test reaches `buildHandlers` is still unsettled.
  - The result is a fragile, home-made drift test that breaks when the code is reformatted, which is the kind of thing answer 3a was meant to remove.
* **Rationale & Recommendation**:
  - Add small exports to the engine (the loader lists, the map object kinds, the handler keys), on the phase 4 card or a second small card, and compare values, not text.
  - Or check verbs through the page the browser suite already runs.
  - If neither is affordable, record the text reading as a known weak point.

### 8. New grammar with no named pattern in phase 8 part 1 (`emptied:`, `takes`) - Severity: Major
* **Reviewer Lens:** `zoom-out` (B)
* **Affected Scope:** Lines 864-865, 1334-1337; row 8.3 (line 1252); D5 (lines 235, 955-958)
* **Discrepancy Description**:
  - `emptied: quest <id> on|advance|done [when <cond>]` and `emptied: sets <flag> [when <cond>]` are a new mini-language. The standing rule at line 22 requires "no pattern" to be stated, and here it is not.
  - Writing a talk step's `takes` is new emitter behaviour that has not been run (line 1337).
  - Both exist only so the compiled sample can match Half 1's hand-written errand, which D5 then replaces anyway.
* **Rationale & Recommendation**:
  - Keep G8 to its measure: the sample uses `chest` with no code change, and a plain loot chest is enough.
  - Make the sample errand advance through a mechanism the emitter already writes.
  - If `emptied:` stays, mark it "no pattern" and say why.

### 9. The `pages.<ch>.json` side file adds a second copy that can drift - Severity: Nit
* **Reviewer Lens:** `zoom-out` (A, raised as "Major, or Nit if the pack cannot carry it"; filed here as Nit because whether the pack can carry it was not checked)
* **Affected Scope:** Page fit, lines 916-937; data-flow diagram, line 336; row 7.1, line 1264; line 1345
* **Discrepancy Description**:
  - Answer 5a and the cited Tuxemon pattern have a test run the engine's fitter over the content. The design instead has the compiler write a new artifact, and the test reads that.
  - The side file can drift from the pack. Line 1345 notes it may already miss pages the engine draws.
* **Rationale & Recommendation**:
  - Have `lift.fit` walk the compiled pack, plus cast and layouts, and call `fitPage` on it.
  - Keep a side file only if the pack provably cannot say which replies can show at once, and then carry only that number.
  - If phase 7 is cut (finding 1), this finding goes away.

### 10. The `begins` checks are built twice - Severity: Nit
* **Reviewer Lens:** `zoom-out` (A and B)
* **Affected Scope:** Lines 667-673, 995-996; row 4.9 (line 1203); tests `data.begins.*`, line 1306
* **Discrepancy Description**:
  - "Every entry carries its flag" and "no gate on an earlier map" are enforced in the compiler and again in the data checker, "to catch a pack edited by hand" (line 672).
  - No later pack is hand-edited: Alternative J (lines 1082-1086) rests on the compiler being the only writer.
* **Rationale & Recommendation**:
  - Keep in the data checker only the checks that look across packs: the first pack has no `begins`, and the flag is set by an earlier pack. Or put those checks in the compiler, which already loads earlier packs (row 4.1).
  - Or have both tools read the shared rule from finding 4.

### 11. `long_ok` keeps matching entries by their words - Severity: Nit
* **Reviewer Lens:** `zoom-out` (B)
* **Affected Scope:** Lines 516-518, 764
* **Discrepancy Description**:
  - `long_ok` moves the `LONG_OK` first-words match from Python into data without changing its nature, so a typo fix still breaks it. That is the P4 problem again.
  - The design already adds a `screens` field on kinds (line 850).
* **Rationale & Recommendation**: Express the exception as `screens` on the entry or kind, or key it by talk id.

### 12. Leftover options and flags - Severity: Nit
* **Reviewer Lens:** `zoom-out` (A)
* **Affected Scope:** Line 346 (`--emit engine` accepted and does nothing); line 744 (`mint --write`); lines 568-570 (save-chapter rule 7, for a screen that does not exist); line 1180 (maps read from `<root>/tools/maps/places/`)
* **Discrepancy Description**:
  - These are small YAGNI items.
  - The root-relative map source contradicts "the folder is the game".
* **Rationale & Recommendation**:
  - Remove `--emit engine` or make it an error.
  - Drop `--write`.
  - Move rule 7 to Future Improvements.
  - Move the places spots into the game folder, or record why the compiler keeps reading outside `--content`.

### 13. Phases run out of number order - Severity: Nit
* **Reviewer Lens:** `zoom-out` (A and B)
* **Affected Scope:** Lines 71, 83-85, 245 (D14), 1242-1284
* **Discrepancy Description**:
  - The build order is 0-6, 8a, 7, 8b, 9. D14 exists only to explain this.
  - The order makes the fall-off rule harder to read.
* **Rationale & Recommendation**: Renumber in build order (7 = kinds and sample, 8 = page fit, 9 = sign and S2, 10 = handheld). The fall-off rule then reads "drop 9, then 8".

### 14. Too much code-level detail for a design - Severity: Nit
* **Reviewer Lens:** `zoom-out` (A and B)
* **Affected Scope:** Lines 349-384, 393-410, 479-493, 572-636, 675-721, 1296-1312, and the `file:line` citations throughout
* **Discrepancy Description**:
  - The design carries a 22-row read table, `Sources` method signatures, the step-927 check names, mark placement relative to `emit_engine.py:701-712`, and the full named-test matrix.
  - This hides the architecture and goes stale once phase 1 edits the emitter. Lines 16-18 already pin line numbers to a commit.
* **Rationale & Recommendation**:
  - Keep the seams, the `begins` rule, the schema parts and the fall-off order in the Technical Plan.
  - Move the per-read table, the card check list and the test matrix into an appendix or the card folder.

## Verdict

Changes needed. Finding 1 is the only Blocker. Findings 2-8 are where the session savings are; applied together they bring the plan near or under 7.0.

Not verified by either reviewer:

- Whether the compiled pack alone holds enough to run `fitPage` (finding 9).
- Pass B searched the engine-rework record and `revisit.md` instead of reading them in full.

Finding 8 comes from pass B alone, and findings 4 and 12 from pass A alone. Before acting on them, check them against the cited lines.
