# Goldfish Review Report — Stage 9 Implementation Readiness, re-review (Draft 4)

**Target:** `docs/designs/compiler-any-game/design.md` (Draft 4), DetailedRange "## Detailed Implementation Plan" to end (about lines 1315-1749), rest read for context.
**Reviewers:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style` (one instance each). Read-only; nothing was run.
**Date:** 2026-12-01
**Codebase state:** branch `engine-rework`; V2NA (3473e69) and V2NW (0c1dbcc, 1ad881a) landed; V2NR and V2NS in flight.

**Verdict: NOT READY.** 1 Blocker, 13 Major, 21 Nit. Most Draft 3 fixes check out against the code. The Blocker is new and was not visible in Draft 3: Draft 3's two-pack test used a hand-made second pack. The synthesizer checked the Blocker (X1) and M6 (`chapel`) directly in the code.

---

## Prior findings: outcome check

| Outcome | Ids |
|---|---|
| Fixed, confirmed in code | B1, B3, B4, E1, E2; M2, M3, M4, M6, M7, M10-M18; S1, S4, S6; N1-N8, N10-N13 (N4's "115 run, 3 skipped" taken on trust, not run); review D1, D2, D4, D6, D8 |
| Partly fixed | **B2** (stub compile path written out, but the result cannot load beside P and collides with the lost-id check: Blocker X1, Major 1); **M1** (key table present, empty-setup claim false: Major 2); **M5** (phase table present, branch plan conflicts with the pipeline: Major 5); **M8** (fields consistent except `pellas-knight`'s `name`: Major 3); **M9** (record rule right, two-pack load fails for another reason: X1); **N9** (phase 2 leftovers not all listed: Majors 7, 8) |
| Deferred or rejected by the author (not relitigated) | M19, S2, S3, S5, N14, review D3, D5, D7 |
| Not fixed | none |

### The seven requested checks

1. **Test id registration.** OK. Every new id starts with `lift.` (`tests/run.mjs:71`). Ids missing from `tests/v2-status.json` are refused (`run.mjs:85-87`), and each row registers its own id. `data.begins.*` are correctly sub-checks, not suite ids. Wiring details are missing (Nit 3).
2. **V2LP is free.** OK. It appears only in this design and the review reports. There is no `sprints/ready/V2LP`, step 927 is unused, and V2LF/V2LF2 (`queue.json:1175`, `:1203`) do not clash.
3. **Card folder format.** OK. It matches `sprints/cards/v2-save-key/` and `v2-hero-walk/`: `00-OVERVIEW.md`, `chunk-NNN.md`, `chunks.json` with `plans/<folder>/tests/step-NNN.mjs`, `sprint.json`, `.diff`, `after-landing.patch`, `assets/`, and the queue entry shape (`queue.json:1600-1617`). BRIEF's `chunk-NNN.mjs` name is outdated; the design follows current practice.
4. **Step-868 repair.** OK. Only `step-868.mjs:31` (the joined talk order) breaks. The +2 shift from V2NS step 924 is correct. V2NS's patch touches 869, not 868.
5. **Stub Chapter 1 compile path.** The path is specified (`compile.py --root` exists at `:727`), but the compiled pack **will not load** beside P.json (X1). It also fails the lost-id check in phase 3 (Major 1).
6. **`quests.json` shape.** No such file exists yet, so it is correctly a Create. The shape maps onto what the emitter reads (`steps`, `reward`, step `type/npc/monster/as`) and the pack's `{name, kind, chapter, giver}` (`P.json:3967-3992`). Gaps: Major 3, Nit 7.
7. **Lost-id check against kept saves.** Implementable against the real save format (`tests/saves/*.json`: `save:2`, `flags`, `used`, `asked`; ids such as `tip-shop`, `cellar-enter` are in P.json). It needs to say where the pack list comes from before 4a (Major 1) and which lists to search (Nit 4).

---

## Prioritized Findings

### X1. A compiled later pack cannot be loaded beside P.json: the `from` key collides. Severity: Blocker
* **Reviewer Lens:** `implementation-readiness` (confirmed by the synthesizer)
* **Affected Scope:** "The mark" table (~762); row 4a.3 (~1444); "How the stub Chapter 1 is compiled" (~872-888); rows 4a.8, 4b.1; Appendix B step 927 `saves`.
* **Discrepancy Description:**
  - The emitter writes `"from": {"sheet", "script", "vocab"}` in every pack (`tools/story/emit_engine.py:717`).
  - `validate` requires it (`:2167`), and so does the data checker (`game-v2/test/data-check.mjs:38-39, 113-114`).
  - `_mergePacks` treats any non-`start` object as merge-by-key and throws on a duplicate key (`game-v2/core/content.js:184-190`). The second pack's `from.sheet` therefore raises `ContentError "...: from has the id "sheet", already in an earlier pack"`.
  - The V2NS card (`sprints/cards/v2-save-key/`) does not change this, and the design never mentions the pack-level `from`.
  - Step 868's hand-made C1 has no `from`, which is why it never showed.
  - `lift.chapters.saves`, `.play`, `.data` and step 927 `saves` all fail on load.
* **Rationale & Recommendation:** Pick one and write it into the plan:
  - (a) Card 927's Change list adds "`from`: first pack wins, like `start`" (one condition at `content.js:132`), with matching "Not changed" and step-868 notes.
  - (b) The compiler leaves `from` out of a later pack. `validate`, `PACK_KEYS` in the data checker, and design rule 1 then allow that.

  Either way, add a named test that loads the compiled stub with P through `loadContent`.

### 1. The lost-id check and the quest `pack` check need the pack list before phase 4a provides it. Severity: Major
* **Reviewer Lens:** `codebase-details`, `style`, `implementation-readiness`
* **Affected Scope:** ~689-694, ~563, ~880-887; rows 1.5, 2.5, 3.7, 4a.1.
* **Discrepancy Description:** The check must find each saved id "in the pack being written or another listed pack". But `.packs`/`.earlier` only arrive in row 4a.1, and `--content` in phase 2. From phase 3 the stub tree holds copies of `tests/saves`, so every Prologue id in them looks lost when C1 is compiled, and `chapter.stub` fails. `compile.py:735-753` reads no `game.json` today.
* **Rationale & Recommendation:** Say that rows 1.5/2.5 read `<content>/data/game.json` directly (default `game-v2`) and that 4a.1 moves this into `Sources`. Or say the check covers only the written pack until 4a and that the stub tree has no saves until then.

### 2. "Every reader already returns nothing when its key is missing" is false. Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** ~647-648; row 3.4; test `chapter.none`; row 3.8.
* **Discrepancy Description:** `Emitter.emit` reads the setup by direct indexing, so a missing key raises `KeyError`: `st["quests"]` :474, `st["scenes"]` :569, `st["events"]` :577/:618/:660, `st["not_data"]` :606, `st["gates"]` :641, `st["start"]` :689/:735, `st["places"]` :702/:714, `st["lights"]` :703/:730, `st["title"]` :716, `st["doors"]` :729/:736. `chapter.none` (sample sheet, no `staging`) crashes.
* **Rationale & Recommendation:** Row 3.4 lists the default for each key (lists `[]`, objects `{}`). It also decides `title`: either an error, or the sheet's title.

### 3. `pellas-knight` (a `from:` quest) breaks the declaration's own `name` rule. Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** quest declarations ~558-600; row 2.2.
* **Discrepancy Description:** `name` is required and must quote the script or a `quotable` file. Today the name and giver come from `KEEPSAKES.md` (`emit_engine.py:480-482`), which is not in `quotable` (`story/sheets/P.json:5-21`). `quest.schema` therefore rejects the Prologue's own file.
* **Rationale & Recommendation:** Make `name` optional, read from the draft, when `from` is given. Or add `KEEPSAKES.md` to `quotable` and say so.

### 4. "A later pack has a `start`" has no precise meaning. Severity: Major
* **Reviewer Lens:** `implementation-readiness`, `codebase-details`
* **Affected Scope:** mark table ~762-764; row 4a.3; test `begins.start`.
* **Discrepancy Description:** The emitter always writes `start` (`emit_engine.py:689, 719, 735`). `validate` (`:2161`) and the data checker (`data-check.mjs:113`) require it in every pack. `thoughts()` appends the voice intro when the setup has `thoughts`/`voice` (`:1383-1394`).
* **Rationale & Recommendation:** State that a later pack is written with `"start": []`, and that the stop fires only on a non-empty setup `start`. Say whether voice and thoughts in a later pack are refused or left out.

### 5. The branch plan conflicts with how the card pipeline commits. Severity: Major
* **Reviewer Lens:** `implementation-readiness`
* **Affected Scope:** "What each phase needs from Half 1" ~1329-1333; phase 4b.
* **Discrepancy Description:** `sprints/v2pipe.sh:9,16` copies landed files into `$HOME/Work/CinderKing/game-v2` and commits on whatever branch is checked out. If Half 2 works on `compiler-any-game` in that checkout while V2NR/V2NS land, their commits go to the wrong branch. Phase 4b also needs V2NS's `content.js`, but the branch is brought up to date only "after merge 1".
* **Rationale & Recommendation:** Name the mechanism. For example: a separate git worktree for Half 2, and a merge of `engine-rework` into `compiler-any-game` after V2NS lands, before row 4b.1.

### 6. The boundary check on the compiler will report `chapel`. Severity: Major
* **Reviewer Lens:** `codebase-details` (confirmed by the synthesizer)
* **Affected Scope:** ~978-982, ~1146-1147; rows 5.1, 5.6.
* **Discrepancy Description:** `gameWords` adds every map id of `LONG_WORD` letters or more (`tests/lift.mjs:54-58`). `chapel` is a map id (`game-v2/data/game.json:53`), and `wordRe` matches it at `-` boundaries. `emit_engine.py` has 23 occurrences that survive phase 5 (for example :562, :1620, :1628, :1632, :1641-1654, :1699). Row 5.1 moves only the thing id, so "none of these words is a game word" is false.
* **Rationale & Recommendation:** Rename the setup key and headings in phase 5, or plan the allow-list lines and drop "No line is expected".

### 7. Row 2.11 deletes files that other tests and helpers still read. Severity: Major
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** rows 2.9-2.11.
* **Discrepancy Description:** `data/P-proof.json` and `PROLOGUE-SCRIPT-proof.md` are still read by:
  - `tests/test_quote.py:110-121` (`RealScript` via `helpers.SCRIPT`)
  - `tests/test_compile.py:26-27, :243`
  - `helpers.py:19-20, :89`
  - `golden_cases()`, called before any skip at `test_fit.py:104`

  `lift.compiler.unit` fails at the phase 2 commit.
* **Rationale & Recommendation:** Name these cases and constants in rows 2.9/2.10, or keep the two files as test data.

### 8. Phase 2 leftovers in `compile.py`, and two `DELETE` sentinels. Severity: Major
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** rows 2.6-2.8.
* **Discrepancy Description:** `compile.py:31-32` imports `emit_phaser` and `DELETE`, and `shadowed` (:502-514), `plays` (:517-542) and `render_play` call `emit_phaser.cond_of`. Deleting `emit_phaser.py` raises `ImportError`. `DELETE` is an identity sentinel (`object()`, `emit_phaser.py:20`) checked by `is` (`emit_engine.py:1933`; `compile.py:384, :477`). Row 2.7 re-homes it without making `compile.py` import the same object.
* **Rationale & Recommendation:** List the imports and helpers to remove, and give `DELETE` one home that both files import.

### 9. The commit groups break "unit tests at every commit". Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** ~1395, ~1408-1409 (phase 2); ~1504-1512 (phase 7); guards row ~1155.
* **Discrepancy Description:**
  - "Rows 2.1 to 2.9 are one commit", but rows 2.10/2.11 remove the tests that import what 2.8/2.9 delete.
  - Phase 7 has no grouping. Row 7.5's `find` at `sample-yard#parcel` needs row 7.6's spot, and row 7.6's new `S.json` breaks `lift.sample.play` until row 7.7.
* **Rationale & Recommendation:** Make rows 2.1-2.11 one commit and rows 7.5-7.7 one commit, or reorder them.

### 10. "It adds lines" is false for several edits to Half 1 files, and the dependency table leaves edits out. Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** ~1332-1344; rows 2.9, 5.6, 6.3, 6.5, 7.6, 7.7; Risks row ~1188.
* **Discrepancy Description:**
  - Row 2.9 removes a wait from `tests/lift.mjs`.
  - Row 5.6 changes `blankComments`.
  - Row 6.3 deletes `MAP_OBJECTS`.
  - Row 6.5 edits `tests/lift.mjs`, but the phase 6 dependency row omits it.
  - Row 7.6 replaces `S.json`.
  - Row 7.7 changes `lift.sample.play` steps.
  - The phase 2 dependency row says "none".
* **Rationale & Recommendation:** Change the rule to "adds or changes lines; the row says which", and fix the phase 2 and phase 6 rows.

### 11. Row 3.4 contradicts itself. Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** ~1426.
* **Discrepancy Description:** "Delete `STAGING`, `ASSUMED`, and the classes `Ref` and `QuestOn` ... (the sheet's `ref` and `quest-of` are read into the same two classes)". An implementer may delete classes that are still needed.
* **Rationale & Recommendation:** "Delete the Python-written `Ref(...)` and `QuestOn(...)` values; keep the two classes."

### 12. Phase 4b's rows do not match "the five steps of 'The card'". Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** ~1459-1466; context ~944-957.
* **Discrepancy Description:** There are four rows. Step 1 (V2NS landed and its patch applied) has no row and is stated on 4b.2 but not 4b.1. It is unclear when the card folder and the `queue.json` entry are committed.
* **Rationale & Recommendation:** Say "rows 4b.1-4b.4 are steps 2-5; step 1 is the precondition", state it on 4b.1, and name the commit for 4b.1/4b.2 (including `queue.json`).

### 13. D11 needs cell coordinates, but `load_maps` keeps only names. Severity: Major
* **Reviewer Lens:** `codebase-details`
* **Affected Scope:** ~794-797; row 4a.3.
* **Discrepancy Description:** `load_maps` (`emit_engine.py:321-352`) stores sets of spot names with no x/y, so the D11 check cannot be written as specified.
* **Rationale & Recommendation:** Add the `load_maps` change (keep each spot's cell from the `.tmj` object) to row 4a.3.

---

### Nits

1. **Line citations drifted since V2NA/V2NW.** Cite by function name, or re-cite when writing `chunk-927.md`.
   - `actors.js` thing loop is now 235-239; 232-236 is mostly the people loop.
   - `walk.js`: thing lookup 351-354, exit block 448-465, gate lookup :459, throw :460-462.
   - `content.js` branches are now 146-153, 154-164, 173-183, 184-191.
   - `fit.DEFAULTS` is at `fit.py:17`, not :21.
   - `conds.feature` is at :62 and the docstring at :5.
   - Row 2.6's ":80" is the definition of `use()`; the 13 call sites are at :154-:487.
2. **"Half 1 today" (~31-35) is stale.** V2NW is committed (0c1dbcc, 1ad881a, `sprints/v2-landed.txt:71`), and V2NR is in flight (`sprints/ready/V2NR`).
3. **Suite wiring is left out.**
   - `lift.compiler.*` and `lift.chapters.saves/data` need `{browser: false}` and a long `timeout`; the default is 120 s (`run.mjs:137, :142`), and `lift.mjs:202` is a precedent.
   - `lift.chapters.play` needs its own `Session.start(..., {v2: true, overlay, data: loadV2(tree)})` and `timeout: 900000`, as `play.mjs:361` and `lift.mjs:212` do.
   - `engineOf(dir)` imports `core/` from `dir` (`lift.mjs:115-118`), so it must take the engine folder and the content folder separately.
   - Row 4a.7's export needs `suite.wait`, `ctx.shared`, `ctx.args`.
   - Update `v2-status.json` `counts.new` and the id list in the `lift.mjs` header.
4. **The lost-id check should name the lists it searches.** `asked` ids are reply ids (`talks[person][i].replies[j].id`); `used` ids are thing and trigger ids.
5. **The stub's `flags.json` is `{"flags": {...}}`** (`compile.py:744`). Line ~882 should say "merged into `flags`", not "added to the lists".
6. **Name the stub's journal route.** A per-quest `journal` section with one page fails `compile.py:293-300`. Use the scene event `{"event": "journal", ...}` (`emit_engine.py:1814-1826`).
7. **`Sources.quest` should add `"id"` to its result**, matching `Build.quest` (`emit_phaser.py:74-79`).
8. **Row 1.2:** the KEEPSAKES table is parsed by position (`emit_engine.py:1414-1424`). Say "append `id` as the 11th column".
9. **Rows 1.4/5.1:** the field regex at `emit_engine.py:1050` must gain `attach`/`hero`. Unknown `- x:` lines are silently ignored today, so "`- rowan:` stops the compile" is new detection code.
10. **Appendix A row 22:** `test_quote` has no `skipUnless(have_build)`; `test_fit` uses `skipTest` (:69-70, :109).
11. **Row 2.5:** say whether sheet v3 still accepts `{"kept": true}` (`sheet.py:66-68`) and the scene quest key `new` (`sheet.py:35`).
12. **The "Why" legend (~1320) leaves out the 1a-7a answers**, which rows S.1/S.3 cite.
13. **`--content` for the story tree is added twice**, in row 3.5 and row 5.4. Pick one.
14. **"The six first-true names" (~776) vs the five in `FIRST_TRUE` (~905).** Say "five plus the `talks` branch".
15. **Vague references.** Row 4a.8 "each of four breaks" (name the `data.begins.*` cases). Row S.3 "the three files" (name them). Row 0.2 "when the run reports the skip" (say how the skip is detected).
16. **`begins.start` message (~1545):** reword to "says to use a trigger instead", matching the mark table (~764).
17. **`tamsin` (~1547) is undefined.** Name the sample hero id in "The sample game's sources" (~1109-1116).
18. **G12's measure (~201) is wider than `schema.none-left` (~1548).** Align them, or say the named search is the measure.
19. **The promised amendment line in `docs/design-records/engine-rework.md` (~189) has no plan row.** Add it to row 8.3 or phase 0.
20. **The phase 3 dependency row (~1340) omits Half 1's `tests/saves/`**, which the stub tree copies.
21. **The Draft 3 copy pointer (~18) is a session scratch path** that a reboot clears. Commit a copy beside the review, or note that it is ephemeral.

---

## Reuse the plan could name

- `lift.chapters.saves`: `engineOf`, `storeWith`, `withoutStamp` (`tests/lift.mjs:113-122`), with `engineOf` split into engine and content folders.
- `lift.chapters.data`: the broken-row loop of `lift.sample.data` (`tests/lift.mjs:178-202`).
- Step 927: `sampleJson` from `sprints/cards/v2-save-key/tests/_sample.mjs`. The precedent for kept saves in `assets/` is `v2-save-key/assets/P-6-morning.json`.
- Stub tree data: `tests/lib/v2data.mjs` `loadV2`.
- `begins.every`: `_all_conditions` and `_walk_commands` (`emit_engine.py:1961-2006`).

## No conflict with Half 1 in flight

V2NA and V2NW only shifted line numbers (Nit 1). V2NR touches `hint.js`, `gains.js`, `animals.js`, `hook.js` and `gear.js`, none of them in the plan. V2NS touches `content.js`, which the plan allows for. Its required `save_key` is present in the sample game, the CinderKing data and the tree's copy of `game.json`.
