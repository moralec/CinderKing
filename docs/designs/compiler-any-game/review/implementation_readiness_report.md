# Goldfish Review Report: Stage 9, Implementation Readiness Test

**Target:** `docs/designs/compiler-any-game/design.md`, Draft 3. Detailed range: lines 1112-1359 (Detailed Implementation Plan, Named test cases, Verification Plan, What this draft could not verify). The rest of the file was read for context.
**Date:** 2026-12-01
**Reviewers:** `egm-implementation-readiness` (IR), `egm-codebase-details` (CD), `egm-style` (ST). One instance each.
**Standard:** `resources/document_standards/implementation-readiness-standard.md` (the Zero-Decision Rule).

**Verdict: not ready.** Phases 0 to 3 are close. Phases 4 to 8 leave decisions to the implementer. The suite wiring of the new tests would break `node tests/run.mjs --v2` as written. The card's round name clashes with a card that has already landed.

**Counts:** 3 Blocker, 22 Major, 15 Nit. The reviewers raised 85 points in all. Overlaps were merged, and severities were set again for the whole report. Style's six "Blockers" were wording faults, so they appear here as Majors and Nits.

The synthesizer checked these against the code itself: `tests/run.mjs:71`, `:85-87` and `:128`; `tests/v2-status.json:197-217` (it has no `lift.*` family); and `sprints/queue.json:1175` and `:1203` (V2LF and V2LF2 are taken).

---

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. The card's round name V2LF is already used - Severity: Blocker
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** lines 679, 1200, 1323 (and every mention of V2LF)
* **Discrepancy Description:** `sprints/queue.json:1175` already holds `"round": "V2LF"` (folder `v2-looks-fix`, step 874), and `:1203` holds `V2LF2`. The markers `sprints/ready/V2LF` and `V2LF2` exist. Run records are kept per round (`runs/<round>/`; `sprints/v2pipe.sh:5`, `:22`). Step 927 itself is free, since the highest step is 926 (`queue.json:1607`).
* **Rationale & Recommendation:** If the card reuses V2LF, it collides with a landed card's READY marker and its run records. Pick an unused round, for example V2LP, and use it everywhere.

### B2. Row 4.11 relies on `expected-failures.json`, which the v2 suite ignores, and uses an id that cannot be registered - Severity: Blocker
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** line 1205 (row 4.11); line 1306 (phase 4 cases); line 1012
* **Discrepancy Description:** `tests/run.mjs:128` reads `const exp = !V2 && EXPECTED[x.id] ...`, with the comment "v2: the old build's to-do list does not apply". Line 129 is also gated on `!V2`. So a `chapters.takeover` entry in `tests/expected-failures.json` does nothing under `--v2`, and the test shows FAIL in every run until the card lands. Also, `run.mjs:71` requires that an id start with its part, so `lift.mjs` cannot register `chapters.takeover`.
* **Rationale & Recommendation:** Name the ids `lift.chapters.*`. Hold the takeover check with the v2 mechanism Half 1 already uses. That is either `suite.wait(...)` inside the test while `_mergePacks` lacks the later-first order (as `tests/lift.mjs:136` and `:205` do), or a `v2-status.json` entry with status `waiting` and `until: "<round> (step 927)"`. Say which row removes the wait.

### B3. New `lift.*` ids are never added to `tests/v2-status.json`, so the suite refuses to run - Severity: Blocker
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** rows 4.10 (1204), 5.5 (1223), 6.5 (1239), 8.7 (1256), 7.4 (1267), 8.12 (1281)
* **Discrepancy Description:** `run.mjs:85-87` exits with code 2 ("refused: N test id(s) are not in tests/v2-status.json") whenever a registered id has no status. The only wildcard families are `story.main.*`, `story.side.*`, `balance.boss.*` and `engine.replay.*`, with no `lift.*`. Only row 0.3 registers its ids. These ids are never registered: `lift.chapters` (one test or four?), `lift.boundary.compiler`, `lift.schema`, `lift.fit`, `lift.sample.compile`, `lift.sample.play2`.
* **Rationale & Recommendation:** The first of these rows to land breaks the verification command at line 1322. Add the `tests/v2-status.json` and `tests/README.md` edits, with the exact ids, to each row, as row 0.3 does. Fix whether `lift.chapters` is one id or four (`.saves`, `.play`, `.quiet`, `.takeover`).

---

### M1. The final `--emit` behaviour, and the gate before phase 2, are not decided - Severity: Major
* **Reviewer Lens:** `codebase-details`, `implementation-readiness`
* **Affected Scope:** rows 0.1-0.3 (1127-1129), row 2.5 (1157), `flags.old` (1304), line 1318
* **Discrepancy Description:**
  * `tools/story/compile.py:721` has `--emit` with `default="phaser"`, and `:731-733` stops when there is no `--build`.
  * Row 2.5 refuses `--emit phaser` but does not say whether the default becomes `engine` or the option is removed.
  * The command at 1318 (`compile.py P --out <scratch>`) fails today, and would still fail after phase 2 if the default stays.
  * Until row 2.5, the compile reads the old build. The doc does not say what `lift.compiler.gate` and `lift.compiler.unit` do in phases 0-1 on a machine without that build (wait, skip or fail).
  * Row 0.1 does not say whether the gate runs `compile.py` as a subprocess, which `sources.no-build` needs in order to set `CK96A_BUILD` and `HOME`.
* **Rationale & Recommendation:** State the final command line. Put `--emit engine` in row 0.1. Make the gate a subprocess call. Have it `suite.wait` or skip while the old build is missing in phases 0-1.

### M2. Dependence on Half 1 is stated three ways - Severity: Major
* **Reviewer Lens:** `style`, `codebase-details`, `implementation-readiness`
* **Affected Scope:** lines 1128-1129, 1191, 1203-1205, 1215; against line 1019
* **Discrepancy Description:**
  * Line 1019 says "Phases 0 to 3 need none of them". Line 1191 says "The compiler rows need nothing from Half 1".
  * Yet rows 0.2, 0.3, 4.9 and 4.10 edit Half 1's files (`lift.mjs`, `v2-status.json`, `README.md`, `data-check.mjs`).
  * `lift.chapters` must play a game folder in a browser. Half 1's `lift.sample.play` waits while `tools/build.mjs` is absent (`tests/lift.mjs:205-207`), and that file does not exist yet.
* **Rationale & Recommendation:** For each phase, say whether its Half 1 edits wait for the merge or go onto Half 1's branch, and how conflicts are handled. Say that `lift.chapters` needs Half 1 Phase 1.2 and waits like `lift.sample.play`. Correct lines 1019 and 1191 to match.

### M3. The stub chapter's layout, chapter id, compile command and `game.json` are not given - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** rows 3.7 (1183), 4.4 (1198), 4.10 (1204); cases at 1305-1306
* **Discrepancy Description:**
  * The stub uses CinderKing's Pella, `brindlemere`, the Prologue's sheet (`chapter.cross`) and the committed `P.json` (row 4.1).
  * Row 4.4 says "the fixture's `game.json`". But row 2.8's fixture is a different game with three people of its own.
  * The folder layout of `stub-c1/`, the chapter id (`C1`?), the `--root` and `--content` the tests pass, and the helper that builds the scratch tree are all unstated.
* **Rationale & Recommendation:** Spell out the layout and the exact command. One likely shape: `--root` is a scratch copy of `story/` with the stub's sheet, script and drafts added. `--content` is a scratch copy of `game-v2/` whose `data/game.json` gains the C1 entry. Name the helper in `tools/story/tests/helpers.py`.

### M4. Phase 3's tests break in phase 4, and no row repairs them - Severity: Major
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** row 3.8 (1184), row 4.2 (1196); `chapter.none`, `chapter.stub` (1305)
* **Discrepancy Description:** From row 4.2 (D12), a chapter that is not listed in `game.json` stops the compile. `chapter.none` and `chapter.stub` compile chapters that phase 3 never lists.
* **Rationale & Recommendation:** Either add a phase 4 row that updates `test_any_chapter.py` and the fixture's `game.json`, or have phase 3 already build a listed scratch `game.json`.

### M5. `chapter.content` contradicts phase 6's fixed schema path - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** line 1305 (`chapter.content`); rows 6.1-6.2 (1235-1236); lines 876-877
* **Discrepancy Description:** The case asserts that "no file under `game-v2/` is opened" when `--content` points at a scratch copy. From phase 6, the compile always opens `game-v2/core/schema.json`, found from the tool's own folder.
* **Rationale & Recommendation:** Reword the case to "no file under `game-v2/` other than `game-v2/core/schema.json`". Or check only `game-v2/data/` and `game-v2/assets/`.

### M6. How `lift.chapters` runs is not specified, and some of its checks cannot be observed - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** row 4.10 (1204); `chapters.*` cases (1306)
* **Discrepancy Description:**
  * The doc does not say how Node runs the Python compile, where the output goes, how it is installed into `scratch/data/story/`, or whether the scratch copy gets its own `Session.start`.
  * "No arrow", "the stub's light does not show" and "the stub's journal line" are not exposed by `game-v2/hook.js`, which exposes `journal().quests` (`:192-196`) and no hint arrow or light state.
  * `tests/lib/v2data.mjs:70-71` keeps packs separate (`D.pack` is the first pack), so the test must read `D.packs.<chapter>`.
* **Rationale & Recommendation:** Give the sequence (copy, edit `game.json`, compile, install, start a Session). Map each observable to a hook expression. Where the hook would have to grow, that is engine code and needs a card, so either plan the card or drop that observable.

### M7. Phase 4's end and the card's landing are not ordered - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** lines 1189-1191; rows 4.6-4.11 (1200-1205)
* **Discrepancy Description:** The card waits for V2NS, the end of the chain V2NA, V2NW, V2NR, V2NS, none of which has landed. Rows 4.7 and 4.8, and the removal in 4.11, can only run after landing. That may be during phase 5 or 6. The doc does not say whether phase 4 is done without the card, whether phase 5 may start, or that 4.8 (the patch to step 868) must land in the same commit as the card.
* **Rationale & Recommendation:** Split the phase:
  * 4a: rows 4.1-4.6, 4.9, 4.10, 4.12 and 4.13, ended by the byte gate.
  * 4b: queue the card. When it lands, apply 4.8 and remove the wait of 4.11 in one commit.

  Give the queue entry in full (`round`, `folder`, `steps`, `check`, `cap`, `start_dir`).

### M8. The data checker's rules and the named tests do not match one to one - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** row 4.9 (1203); `data.begins.*` (1306); rules at 670-673
* **Discrepancy Description:**
  * "No two packs name the same flag" has no test.
  * `data.begins.unset` covers two conditions (declared in `flags`; set by a `set-flag`) without saying which one it breaks.
  * "Four checks" against five tests.
  * The doc does not name the bracketed row name the failures carry (`data-check.mjs` `ROW`, `:27-30`).
  * It does not say that the table at 574-589 is the specification for the "every entry carries its flag" check.
* **Rationale & Recommendation:** Number the checks and give each one its own case: add `data.begins.twice`, and split `.unset` into two. Name the row. Point the marked-entry check at the table.

### M9. Installing packs and manifests, the first manifest, and the `ids.py` interface are not specified - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `style`, `codebase-details`
* **Affected Scope:** rows 1.1, 1.4, 1.5, 1.7 (1137-1144); 8.6 (1255); 8.11 (1280); lines 738-744, 1351
* **Discrepancy Description:**
  * The compile writes `<out>/manifest.json`, but the committed file is `manifest.P.json` (row 1.7, "by a compile"). Nobody copies or renames it, and line 1351 lists installing as unverified.
  * What `check` does with no committed manifest (the first compile, a new chapter) is undefined. So is where it looks in phase 1, before `--content` exists.
  * `- was:` is defined only for follow-up sections. Keepsakes, triggers, scenes, quests and items are not covered.
  * The CLI of `ids.py` is not given.
  * It is unclear whether `- id:` holds the full dotted id (`pid.slug(say).slug(key)`, `emit_engine.py:980-981`) or only the suffix.
  * The byte gate compares "both files" and does not say whether it covers the manifest.
  * For S2, the recompiled `S.json` must be installed before row 4.1's earlier-pack load.
* **Rationale & Recommendation:** Add an install step, either an `--install` option or a named `cp`. State the behaviour when no manifest exists. Fix the phase 1 default path. Define `- was:` for each id kind. Give the `ids.py` usage line and the exact `- id:` form. Say whether the gate checks the manifest.

### M10. A quest step's `takes` is used but never defined - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** row 8.3 (1252); `step.takes` (1309); lines 452-462, 950, 1334-1337
* **Discrepancy Description:**
  * The step table gives `talk` only `npc`.
  * Where `takes` is written (the declaration step or the scene's step words) and its shape (item ids? counts?) are not given.
  * The sample's steps are talk, free, talk, and the "parcel" is not in the sample's description at 950.
  * Bullet 1334 states a run fact but ends with "(guess: not run)".
* **Rationale & Recommendation:** Add `takes` to the right table, with its type, whether it is needed, an example, and the output (`{"take": [...]}` before `give`). Add it to `quest.schema`. Add the parcel to the sample's description. Split the bullet into what was run and what is a guess.

### M11. The JSON shape of `schema.json` is left to the implementer - Severity: Major
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** rows 6.1-6.3 (1235-1237); lines 879-888
* **Discrepancy Description:** Three consumers read the file (`load_schema`, `data-check.mjs`, `lift.schema`). Only the names of the eight parts are given. The keys for needed, optional and default fields, how pack keys are typed, the structure of `files`, and any version key are not.
* **Rationale & Recommendation:** Add a fragment showing one entry of each part.

### M12. How `lift.schema` reaches the engine's verbs is still open - Severity: Major
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** row 6.5 (1239); lines 907-908, 1022, 1343
* **Discrepancy Description:** "How the test calls `buildHandlers`" is left open, with two options and a fallback that drops a part. That leaves a design decision to the implementer, and the decision governs whether `schema.engine` can pass.
* **Rationale & Recommendation:** Decide before approval. For example, read the handler keys from the text of `game-v2/main.js` and `systems/runner.js`, as the doc already does for `content.js`. Update `schema.engine` to match.

### M13. The format of `pages.<chapter>.json`, and the order of phase 7's rows, are not specified - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** rows 7.1-7.4 (1264-1267); `fit.pages` (1310); lines 920-927
* **Discrepancy Description:**
  * The fields and the path format are not given. `fitPage(page, measure)` takes `{name, text, replies[], face}` (`game-v2/core/textfit.js:141-145`).
  * `fit.pages` is "run once before `fit.py` goes" but has no file or row.
  * "A page that fits only without the face is listed" does not say where.
  * Row 7.1 removes the measuring before row 7.2 records the old verdicts, so those verdicts can no longer come from a compile.
* **Rationale & Recommendation:** Give a sample entry that matches `fitPage`. Add a row 7.0 for a throwaway `test_pages_move.py`, deleted in 7.3. Record the old verdicts before 7.1, and name the command that produces them. Say where the face-only list goes.

### M14. `sample.play2` asserts a sound that nothing can observe - Severity: Major
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** row 8.12 (1281); line 1311
* **Discrepancy Description:** `game-v2/hook.js` exposes no audio state, and `main.js:168` calls `engine.audio.sound` directly.
* **Rationale & Recommendation:** Assert an effect that can be observed (a flag, a `say`), or plan a hook card. Give the step order and the hook expressions, as `lift.sample.play` does.

### M15. Row 4.6's card contents do not follow the card format - Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** row 4.6 (1200); lines 679-721
* **Discrepancy Description:**
  * "The plan, the step file" does not map to the format: `00-OVERVIEW.md`, `chunk-927.md`, `chunks.json`, `sprint.json`, `tests/step-927.mjs`, `assets/`, plus the queue entry and READY marker (`docs/designs/card-machine/BRIEF.md:63-69`; `sprints/cards/v2-save-key/`).
  * The `saves` check needs "CinderKing's data with a stub second pack". It does not say whether that is the compiled stub copied into `assets/` or a pack built in the test, which would need the marks added by hand.
  * The text of `chunk-927.md` is not specified.
* **Rationale & Recommendation:** List the card's files exactly and say where the stub pack comes from. Say that the page follows `chunk-924.md`, with Change 1, Change 2 and Not changed as its edits. Add the queue entry and the READY marker as rows.

### M16. Row 6.3 deletes lists the schema file does not replace - Severity: Major
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** row 6.3 (1237); lines 879-888
* **Discrepancy Description:** `game-v2/test/data-check.mjs:33-42` also holds `ABILITIES` (:40) and `FACINGS` (:41), used at `:71`, `:76` and `:119`. The schema's eight parts cover neither.
* **Rationale & Recommendation:** Narrow the deletion to lines 33-39 and 42, or add the two parts to the schema.

### M17. `searches.prefix` contradicts the flag naming rule - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** line 1307; against line 798
* **Discrepancy Description:** The case says "every id and flag starts from `x-`". But the flags are `searched-<thing id>` and `beaten-<thing id>`.
* **Rationale & Recommendation:** Reword: "every thing id and the trigger id start with `x-`; each flag is `searched-x-…` or `beaten-x-…`".

### M18. The "Why" legend leaves out Q and D items, and R1-R8 point at a heading not in this file - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** lines 1114-1116; rows citing Q2, Q6, D5 (1159, 1163, 1165, 1166, 1255)
* **Discrepancy Description:** The legend lists P, G and R only. "What its design must answer" is in `engine-rework/review/readiness_rereview_report.md`, Half 2, and the legend does not say so.
* **Rationale & Recommendation:** Extend the legend to Q and D. Name the source of R1-R8 and gloss each one in a line.

### M19. Rows name code by terms that are never defined - Severity: Major
* **Reviewer Lens:** `style`, `implementation-readiness`, `codebase-details`
* **Affected Scope:** rows 2.2 (1154), 2.5 (1157), 2.6 (1158), 2.9 and note (1161, 1168-1169), 3.4 (1180)
* **Discrepancy Description:** Each of these can be misread:
  * "The long-page check" (row 2.5) means `compile.py:438-449`, the needs-code `long-page` feature. It can be confused with the page limit that stays (930-931, `emit_engine.py:2552-2575`).
  * "Move `DELETE` here": `DELETE` is imported from `emit_phaser` (`compile.py:32`, `emit_engine.py:27`), and the doc does not say so.
  * "Go in 2.9" can mean removed or moved, and "the old box harness" is not defined.
  * "Replace … with the strings" can be read as pasting the text instead of quoting `FROM-THE-OLD-GAME.md`.
  * "`Ref`'s use as Python data" is not explained.
* **Rationale & Recommendation:** Name each piece by file:line, and state the action without ambiguity.

### M20. Row 3.6 (`DOORS.md`) has no basis in the Technical Plan - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** row 3.6 (1182)
* **Discrepancy Description:** The plan does not say where "Nobody home." lives today, what the setup's `doors` holds, or why a new draft is needed. No PROVENANCE row covers it (1.9, 2.13, 5.8).
* **Rationale & Recommendation:** Add a sentence to "The setup (`staging`)" that names the current source. Add a PROVENANCE row.

### M21. `begins.key` cannot be written as stated - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** line 1306
* **Discrepancy Description:** "A stub `doors` entry `*` stops it" does not say whether `*` is a key, a value or a wildcard.
* **Rationale & Recommendation:** Name the key the Prologue already has, and what the error names.

### M22. Row 8.11's "one sound, one cover" names no files - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** row 8.11 (1280)
* **Discrepancy Description:** The doc does not say whether the sound goes into `data/audio.json` plus an asset, or the cover into `covers.json` plus a picture, or whether existing assets are reused.
* **Rationale & Recommendation:** Name the data entries and the asset paths.

---

### N1. The card's line numbers move after V2NS - Severity: Nit
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** lines 680-683
* **Discrepancy Description:** V2NS step 924 adds 2 lines at `content.js:55` (`sprints/cards/v2-save-key/save-key.diff:63`). Every cited line then moves by +2, and the card is queued after V2NS.
* **Rationale & Recommendation:** Cite anchors (function and branch), or give the line numbers after V2NS.

### N2. Row 4.3's repeated-key stop misses lists that carry ids - Severity: Nit
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** row 4.3 (1197)
* **Discrepancy Description:** The loader rejects a repeated `id` in any list (`content.js:155-160`), and `patches` carry ids (`P.json:4171`).
* **Rationale & Recommendation:** Say "any list entry with an `id`".

### N3. The gate command does not resolve - Severity: Nit
* **Reviewer Lens:** all three
* **Affected Scope:** line 1316
* **Discrepancy Description:** `python3 -m unittest tools/story/tests/test_gate.py`, run "from `tools/story/tests/`", points at a path that does not exist from that folder.
* **Rationale & Recommendation:** Use `python3 -m unittest test_gate` from that folder, or run the given command from the repository root.

### N4. The unit-test count is probably wrong and goes stale - Severity: Nit
* **Reviewer Lens:** `codebase-details`, `implementation-readiness`
* **Affected Scope:** line 1317
* **Discrepancy Description:** A static count finds 115 tests. With 3 skipped, that is 112 passes, not 115 (not run). Rows 2.10, 2.11 and 7.3 delete tests.
* **Rationale & Recommendation:** Say "115 run, 3 skipped". Give a count per phase, or drop the number.

### N5. All seven `- rowan:` lines are in `TALKS.md` - Severity: Nit
* **Reviewer Lens:** `codebase-details`, `style`
* **Affected Scope:** row 5.3 (1221)
* **Discrepancy Description:** The seven lines are `story/drafts/TALKS.md:45, 63, 71, 80, 96, 117, 195`, so "and the other drafts" is wrong. Row 5.4 also omits that `storytree.py` gains `--content` (line 758).
* **Rationale & Recommendation:** Name the file, and complete row 5.4.

### N6. Bare file names - Severity: Nit
* **Reviewer Lens:** all three
* **Affected Scope:** rows 2.10, 2.11 (1162-1163)
* **Discrepancy Description:** `PROLOGUE-SCRIPT-proof.md` is at `tools/story/tests/data/PROLOGUE-SCRIPT-proof.md`. `test_emit_engine.py` and `test_quote.py` lack their folder.
* **Rationale & Recommendation:** Give full paths, as the other rows do.

### N7. Phase 2 leaves leftovers - Severity: Nit
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** rows 2.5-2.7
* **Discrepancy Description:** After the `use()` calls go, `conds.feature` (`conds.py:63`) and the docstring at `conds.py:6` are unused. The `--owned` / `P.owned.json` path (`compile.py:729`, `:749-750`) feeds only `write_outputs`.
* **Rationale & Recommendation:** List them for removal.

### N8. Row 3.4 is overloaded - Severity: Nit
* **Reviewer Lens:** `implementation-readiness`, `style`
* **Affected Scope:** rows 3.2, 3.4 (1178, 1180)
* **Discrepancy Description:**
  * Row 3.4 holds nine actions in one cell.
  * Row 3.2 says it deletes `test_staging_move.py` "in row 3.4", which row 3.4 does not list.
  * "Every `game-v2` path to `--content`" includes `game-v2/dev/book-pics/` (`emit_engine.py:1874`), which is outside the definition of a game folder.
  * The `.tmj` precedence (`emit_engine.py:323`) is not restated.
* **Rationale & Recommendation:** Split the row. Add the deletion. Say `dev/book-pics` is optional under `<content>`. Restate that a `.tmj` wins.

### N9. Gate after every step, or at the end of each phase? - Severity: Nit
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** line 1118; against lines 168, 990
* **Discrepancy Description:** Rows 5.1-5.3 cannot each pass the gate on their own.
* **Rationale & Recommendation:** Say the gate holds at each commit, and group the rows into commits.

### N10. The gate scene is "kept" here, "gone" earlier - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** lines 1272-1273; against 43, 244
* **Discrepancy Description:** The wording conflicts with Change 8 and D13.
* **Rationale & Recommendation:** Say "its parts live in the sample's second chapter, which is kept".

### N11. "Flags" means two things - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** 1185, 1304 (`flags.old`), 1306 (`begins.flags`)
* **Discrepancy Description:** The word covers both command-line options and story flags.
* **Rationale & Recommendation:** Use "option" for the command line (`options.old`, "the two options").

### N12. Terms not in the glossary - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** 1115, 1127, 1129, 1139, 1191, 1200
* **Discrepancy Description:** Qwen, V2NS and "the step file" are not defined. "Compare both files" and "add the two ids" are vague (ids clashes with story ids). "Describe both" has no referent.
* **Rationale & Recommendation:** Add the glossary entries and name the referents.

### N13. The PROVENANCE rows give different "Why" values - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** rows 1.9, 2.13, 5.8
* **Discrepancy Description:** The three rows give "—", Q6 and "—".
* **Rationale & Recommendation:** Use Q6 in all three.

### N14. "Talks and the five first-true lists" - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** row 4.7 (1201); against glossary 119
* **Discrepancy Description:** The glossary counts talks as a first-true list, which makes six.
* **Rationale & Recommendation:** Say "the six first-true lists".

### N15. Small wording and closing points - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** 1219, 1231, 1251, 1268, 1292, 1298, 1312, 1325-1326, 1355
* **Discrepancy Description:**
  * "Dispatch events on `type`" is jargon.
  * Line 1231 is a fragment.
  * "The merge" in row 8.2 clashes with "merge 2".
  * Row 7.5's "the command that does" names no command.
  * "Each line is one check" is not true, since each table row holds many checks.
  * "One row per press" is unclear.
  * There is no map from goals to phases for "the goals pass".
  * Line 1325 repeats phase 9.
  * "Done: G5 to G12" ignores the kill point.
  * Line 1355 goes stale after this review.
* **Rationale & Recommendation:** Fix each one. Make "Done" depend on the phases that were built.

---

## Verified correct (codebase-details, read-only)

* **`_mergePacks` in `game-v2/core/content.js` (today's lines):**
  * The function spans `:120-197`, and the loop starts at `:124`.
  * The plain values and `start` come from the first pack (`:131-137`).
  * The lists branch is `:140-165`, `flags` is `:146-153`, and the talks branch is `:174-182` (concat at `:179`).
  * The repeated-id errors are `:158-160` and `:185-190`.
* **Step 868 is the only older test the card breaks.**
  * `sprints/cards/v2-packs/tests/step-868.mjs:31` matches the quoted expectation, and the proposed repair is right.
  * Its things, triggers, flags and error checks are unaffected.
  * Only 868 and 869 build a second pack, and 869 does not merge.
* **Queueing and step number.** V2NS is steps 923-926, and step 924 edits `content.js`, so queueing after V2NS is right. Step 927 is free.
* **The card's checks match the code.**
  * `talkFor`, `placesOn`, `lockFor`, `lightFor`, `encounterFor` and `journal` exist (`story.js:10`, `:110`, `:213`, `:245`, `:329`, `:281`).
  * The `gate.to` reasoning holds (`story.js:159-168`; `walk.js:457-460`).
* **Kept saves.** Only `tests/saves/P-8-end.json` has `left-for-thornwood`. Copying saves into `assets/` follows V2NS's precedent.
* **Compiler names exist at the cited lines.** `STAGING` :68, `ASSUMED` :261, `load_vocab` :316, `follow_up` :958, `keepsake_rows` :1396, `CMD_FIELDS` :2128, `validate` :2153, `fit_check` :2501, `SIGN_WORDS` :2548, the person `take` :1169-1170, the slug lines :980-981 and :1417. In `compile.py`: `write_outputs` :586, `needs_code` :491, `use` :80.
* **Data and draft counts hold.** `P.json` has 42 reply ids and 4 `ks-` ids. `story/sheets/P.json` has `"sheet": 2`, five `{"kept": true}` and two `~/` quotable paths. `TALKS.md` has one `## mark` with `- ask:`.
* **Every file the plan edits or deletes exists.** Only `compile.py`, `emit_engine.py`, `test_compile.py` and `test_emit_engine.py` import `emit_phaser`, and phase 2 covers all four.

---

*Synthesized by EGM. Reviewers: egm-implementation-readiness, egm-codebase-details, egm-style.*
