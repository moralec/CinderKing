# Goldfish Review Report: Stage 6, Comprehension Test

**Target:** `docs/designs/compiler-any-game/design.md` (Draft 3, FeatureRange `1-1111`, DetailedRange `1112-1359`)
**Standard:** `resources/document_standards/re-implementation-standard.md` (EGM plugin 0.1.0)
**Reviewers:** two independent `egm-comprehension` instances.
- A read the document front to back.
- B started with the DetailedRange and traced every term back to where it is defined.

**Goldfish context:**
- `docs/designs/engine-rework/north-star/{solarus,tuxemon,revisit}.md`
- `docs/designs/engine-rework/design.md`
- `docs/design-records/engine-rework.md`
- `docs/WHERE.md`

**Verdict:** The document cannot yet be re-implemented from its text alone. The approach and the reasoning are clear. The gaps are mostly:
- data shapes that are named but never given: the setup, the schema file, the manifest, `pages.json`;
- how the stub Chapter 1 is compiled;
- a few contradictions between sections.

**Counts after deduplication:** 2 Blocker, 22 Major, 21 Nit.
**Found by:** A only, B only, or A+B (both reviewers found it on their own).

---

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. The JSON key `kind` means two things in one setup entry - Severity: Blocker
* **Reviewer Lens:** `egm-comprehension` (A; the synthesizer checked it against lines 498, 781, 819, 855, 867 and 1277)
* **Affected Scope:** `Lines 497-499, 781, 805, 819, 855, 867, 1277`
* **Discrepancy Description**: Phase 5 makes each `drafts` entry `{"kind": <draft kind>, ...}`. For example, line 781 has `{"kind": "searches", ...}`. Phase 8 (lines 819, 867, row 8.8) then adds `"kind": "sign"` to the signs setup entry. That value is a thing kind from `kinds.json`. One JSON object cannot hold both values under the same key. The glossary keeps "Draft kind" and "Kind" apart in prose, but the JSON does not.
* **Rationale & Recommendation**: Implementers will each choose a different key, and the golden tests will disagree. Rename one of the keys, for example `"reader": "signs"` or `"thing_kind": "sign"`. Show the complete signs setup entry once.

### B2. How the stub Chapter 1 is compiled, and against which game folder - Severity: Blocker
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 123, 324, 394, 1183, 1198, 1204-1209, 1305-1306` (rows 2.8, 3.7, 4.4, 4.10)
* **Discrepancy Description**: The sources for the stub disagree.
  - Row 3.7 puts the stub's sheet and script under `tools/story/tests/data/stub-c1/`.
  - A compile reads `<root>/story/sheets/*.json`.
  - `chapter.cross` needs the Prologue's sheet to be visible, because that sheet declares `the-restless-crypt`.
  - Row 4.4 lists the stub in "the fixture's `game.json`". The fixture game (row 2.8) has no `brindlemere`, no Pella and no `P.json`, and the stub needs all three.
  - Row 4.10 uses "a scratch copy of the game folder" instead.
  - The stub's chapter id is never stated.
* **Rationale & Recommendation**: The `begins.*` and `chapters.*` tests all depend on this setup, and two readers would build different fixtures. Add a short "How the stub is compiled" block. It should give the root folder and how the stub's sheet sits beside `P.json`, the content folder, which `game.json` is edited, the chapter id, where the script and drafts live, and the exact `compile.py --root/--content` call. Then correct row 4.4.

---

### M1. The setup (`staging`) has no schema - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 106-107, 479-518, 775-782, 864-865, 950, 1179, 1220`
* **Discrepancy Description**: The setup is described as "`STAGING["P"]` written as JSON, key for key", but its keys are never listed. Only fragments appear. Several parts are underspecified:
  - `Ref`: the argument order, the default `field`, when `"who"` is used, and whether scene numbers start at 0 or 1.
  - The `"//"` comment form.
  - The meaning of `hero_voice.roads`, and of the searches fields `while` and `backdrop`.
  - The fields of a `drafts` entry for signs, containers, keepsakes and shelves. Only `searches` and `item-spots` are given.
  - Line 775 lists the readers that keep their grammar, but `shelves` is missing from that list, so the claim of "ten readers" cannot be checked.
* **Rationale & Recommendation**: Row 3.3 ("check `staging`") and the sample sheet's setup cannot be written from this. Add a table of every top-level setup key with its type, whether it is required, its meaning and the reader that uses it. Add the fields for each draft kind, mapped from the old keys. Give the signature of `Ref` with one before-and-after example.

### M2. The JSON shape of the schema file is not given - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 121-122, 869-908, 1235-1237` (row 6.1)
* **Discrepancy Description**: The eight parts of the schema file are described only in prose. Several things are not explained:
  - "The rule files" and the object kind `counter`.
  - Whether `scene` is a verb in `commands`. Line 894 says "Draft 2 found one, `scene`", and Half 1 said "less `scene`".
* **Rationale & Recommendation**: The Python compiler, the Node data checker and `lift.schema` all parse this file, so separate readings would produce files that do not work together. Add a JSON skeleton with one example per part, and say plainly whether `scene` is a verb in `commands`.

### M3. The manifest and the `- was:` lines leave choices open - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 231, 738-746, 1140-1143, 1303, 1351`
* **Discrepancy Description**: Several manifest rules are missing or contradict each other:
  - `scene` is a manifest kind, but D3 says scenes have no ids.
  - `file` and `section` are not defined for ids that come from a sheet or the setup.
  - The `- was:` syntax is given only for draft sections, not for keepsake table rows.
  - The scope of "an id twice" and "an id missing" is not stated.
  - It is not said what `check` does when no committed manifest exists yet, which is the case on the first compile in row 1.7.
  - The compile writes `<out>/manifest.json`, but the committed file is `manifest.<chapter>.json`. Who renames and installs it is not said.
  - Where `mint --write` inserts its lines is not said.
* **Rationale & Recommendation**: Add a spec for each kind, giving where `file` and `section` come from. Add the `was` syntax for each draft shape, the scope of each check, what happens when no manifest exists, and the install step.

### M4. The committed manifest under `game-v2/data/` breaks the WHERE.md rule - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (B)
* **Affected Scope:** `Lines 740, 1143`; `docs/WHERE.md` line 5
* **Discrepancy Description**: WHERE.md says `game-v2/` holds only what the game loads. The engine never loads `manifest.P.json`.
* **Rationale & Recommendation**: Move the manifest out of `game-v2/`, for example to `story/manifests/`, or record an explicit exception to the WHERE rule.

### M5. Where a talk step's `takes` is declared - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 452-462, 950, 1252, 1309, 1334-1337` (row 8.3, test `step.takes`)
* **Discrepancy Description**: Row 8.3 writes "a talk step's `takes`", but the step table gives a `talk` step only `npc`. The schema check in row 2.4 would therefore reject `takes`. The design also does not say whether `takes` belongs in the declaration or in the scene's step words. "The parcel" is never introduced.
* **Rationale & Recommendation**: Add `takes` to the right table, with its type and an example. Mention the parcel in the description of the sample quest.

### M6. A quest's `chapter` does not use the pack chapter ids - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 445, 465, 552-553`
* **Discrepancy Description**: A quest's `chapter` is `"P"` or `1`, while the pack ids are `"P"`, `"C1"`, `"S"` and `"S2"`. It is unclear what the field is compared against in Q9, the D12 "listed" check and `quest.twice`.
* **Rationale & Recommendation**: Say how the two relate, and whether anything checks a quest's `chapter` against `packs`.

### M7. The phase that fills `kind` and `chapter` in a quest declaration contradicts itself - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A)
* **Affected Scope:** `Lines 438-450, 468, 1154, 1177` (rows 2.4, 3.1)
* **Discrepancy Description**: Both fields are marked required, and row 2.4 checks `quests` in phase 2. But row 3.1 folds in `kind` and `chapter` only in phase 3.
* **Rationale & Recommendation**: Give the source of each field, and say whether `kind` and `chapter` are present and checked from phase 2.

### M8. Whether `pellas-knight` has steps - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (B)
* **Affected Scope:** `Lines 234, 450, 466`
* **Discrepancy Description**: D4 says that `pellas-knight` needs a `free` step. Both the quest field table and the Prologue summary say it has no steps.
* **Rationale & Recommendation**: Declaring steps changes `quest_lengths` and the pack. Pick one answer and correct the other place.

### M9. The meaning of "already names the flag" in the mark rule - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 591-593, 672, 1306` (test `begins.every`)
* **Discrepancy Description**: The rule says "A condition that already names the flag is left as it is". Read literally, an entry with `not:left-for-thornwood`, or with the flag nested inside a `not:`, would stay unmarked. That entry would then be live before its chapter starts.
* **Rationale & Recommendation**: Define "names" as: the bare flag is the whole condition, or a top-level member of the all-of list. Say that `not:<flag>` and nested uses still get the mark. The data checker should use the same rule.

### M10. Where `Sources.earlier(chapter)` loads earlier packs from - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 407-408, 1195-1197, 1351`
* **Discrepancy Description**: The earlier packs could be the committed packs under `--content`, or a fresh compile of each earlier chapter. The D10 and D11 stops and the key-collision checks depend on which one.
* **Rationale & Recommendation**: Name the source files. Say what happens when one is missing, and whether a stale committed pack is acceptable.

### M11. Joining `flags` and the duplicate `begins` flag - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A)
* **Affected Scope:** `Lines 589, 670-671, 697, 1196`
* **Discrepancy Description**: The `begins` flag appears both in an earlier pack's `flags` and in the later pack's `flags`. The join is "none twice". If that means a duplicate is a load error, every valid later pack fails to load.
* **Rationale & Recommendation**: State what `content.js:146-153` does with a duplicate flag (drop it or throw), and confirm that the C1 pack loads.

### M12. "Spot" and "cell" are used as if they were the same - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B; B rated it Nit)
* **Affected Scope:** `Lines 242, 263, 610-612, 1197` (D11, row 4.3)
* **Discrepancy Description**: D11 compares spot names. The engine finds the first thing on each cell. Two spots with different names can share a cell.
* **Rationale & Recommendation**: Say whether the stop compares spot names or resolved cell coordinates, and which map file the coordinates are resolved from.

### M13. Terms in the plan rows are never defined, including "the long-page check" - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 916-937, 1140, 1157-1161, 1168-1169, 1180-1182, 1306` (rows 1.4, 2.5, 2.6, 2.9, 3.4, 3.6)
* **Discrepancy Description**: These names appear only in the Detailed Plan:
  - `follow_up`, `keepsake_rows`, `deeper`;
  - `write_outputs`, `needs_code`, "the `use()` calls", `DELETE`, the "kept" lists;
  - "the old box harness";
  - `<root>/tools/maps/places/` "when it exists": the design does not say which source wins;
  - `story/drafts/DOORS.md`, "Nobody home.", the setup's `doors` and the `*` doors key.

  "The long-page check" is removed in row 2.5. Yet the page-fit section says the compile keeps measuring pages until phase 7, and that "the page limit stays".
* **Rationale & Recommendation**: Give each term a one-line definition in the Technical Plan. Add a short "Doors" paragraph that covers R8 and `*`. Name the long-page check by its function and line number, and separate it from the page limit.

### M14. No contract for `pages.<chapter>.json` - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 920-927, 1264, 1310`
* **Discrepancy Description**: The fields are named only in prose, and `lift.fit` reads this file. A page that "fits only without the face" is "listed", but the design does not say where (stdout or a file). It does not say where `reply_cols` and `talk.measure` are found.
* **Rationale & Recommendation**: Add a one-record JSON example, and name the output for the listed pages.

### M15. The phase 5 event `type` table is hard to follow - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 502-514, 1307` (test `events.type`)
* **Discrepancy Description**: Several parts of the table are not explained:
  - `pages | scene (new entry; it had none)`;
  - how the setup's `events` relate to the sheet's scene events;
  - "an event with no entry is an error": which entry;
  - how the report's sentences are built from the fields.
* **Rationale & Recommendation**: Add a before-and-after JSON for each type, and define what "entry" means here.

### M16. No effect is specified for `emptied:` - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 860-865`
* **Discrepancy Description**: The forms `emptied: quest <id> on|advance|done` and `emptied: sets <flag>` become `{"if":[...],"do":[<effect>]}`. The command each form produces is not given.
* **Rationale & Recommendation**: Add a mapping table from each grammar form to its exact JSON command.

### M17. The R1-R8 items and the critic findings are cited but not linked or mapped - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B; B rated it Nit)
* **Affected Scope:** `Lines 13-14, 1116`
* **Discrepancy Description**: R1-R8 point to "What its design must answer", a section of `engine-rework/design.md` that is not linked. The four critic findings in the header are never mapped to the place that answers them. The Why column is said to hold P, G and R codes, yet rows 2.7, 2.11, 2.13 and 2.14 cite Q codes.
* **Rationale & Recommendation**: Link the section. Add a small map from each R item and each critic finding to the place in this design that answers it.

### M18. The kill point is stated two ways - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 89-91, 1008, 1045`
* **Discrepancy Description**: The kill point is given two ways: "the box is seven sessions" (line 89) and "the end of session 10 of the rework" (line 1008). They agree only if Half 1 took exactly three sessions, and Half 1 allowed four. Alternative C's kill point leaves about five sessions.
* **Rationale & Recommendation**: Give one definition, and say what happens if Half 1 ran over.

### M19. Quoting is undefined: `quotable`, `{"kept": true}`, `{"new": ...}` - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (A+B)
* **Affected Scope:** `Lines 343-347, 377, 443, 1153-1154`
* **Discrepancy Description**: These terms are central to phases 2 and 3 but are explained only in systems-before-ch1, which is linked only for its glossary. The format of FROM-THE-OLD-GAME.md is not given.
* **Rationale & Recommendation**: Add a short definition of how a sheet quotes a draft, and a sample entry from the new draft file.

### M20. Test `chapter.content` conflicts with the fixed schema path - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (B)
* **Affected Scope:** `Lines 876-877, 1305`
* **Discrepancy Description**: The test requires that no file under `game-v2/` is opened when `--content` points elsewhere. From phase 6, the compile always opens `game-v2/core/schema.json`, by design.
* **Rationale & Recommendation**: Exempt `game-v2/core/schema.json`, or narrow the test to `game-v2/data` and `game-v2/assets`.

### M21. Test `begins.every` checks parts the stub does not have - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (B)
* **Affected Scope:** `Lines 1198, 1306`
* **Discrepancy Description**: The test claims to check every lock, encounter and patch of the stub. As specified in rows 3.7 and 4.4, the stub has none of these, so those parts of the test check nothing.
* **Rationale & Recommendation**: Add a lock, an encounter and a patch to the stub in row 4.4, or narrow the test's claim.

### M22. Contradiction about which phases depend on Half 1's files - Severity: Major
* **Reviewer Lens:** `egm-comprehension` (B)
* **Affected Scope:** `Lines 1019, 1128-1129, 1215`
* **Discrepancy Description**: The risk table says phases 0-3 need none of Half 1's files. But rows 0.2 and 0.3 edit `tests/lift.mjs` and `tests/v2-status.json`, which the plan itself labels as Half 1's. Only phase 5 waits for "Half 1 merged", yet phases 4 and 6-8 edit `lift.mjs` and `data-check.mjs`.
* **Rationale & Recommendation**: For each phase, say which files must exist and which must be merged first.

---

### Nits

| # | Issue | Lines | Lens | Recommendation |
|---|---|---|---|---|
| N1 | "The box" means both the talk box and the seven-session time box | 89, 150, 916, 1008 | A+B | Call the second one "time box", and define both in "Words used here" |
| N2 | "The mark" (the `begins` flag) clashes with the `## mark` section of TALKS.md | 118, 733 | A | Rename one of them in prose |
| N3 | "Five places ... (rows 8, 10, 14, 16 to 18)" lists six rows | 412 | A | Correct the count |
| N4 | The conditions `chapter-2` and `chapter:<id>` are used without explanation | 1103, 1307 | A | Add a one-line gloss |
| N5 | Terms used without definition: `--books`, "round V2LF", `tests/expected-failures.json`, the A button and the hint arrow, `srd`, `cols_wide`, V2NS, step 924 | 313, 347, 603-606, 679, 685, row 4.11 | A+B | Add one-line glosses |
| N6 | The default for `--out` is not stated | 982 | A | State it |
| N7 | Row 1.6 lets `conds.py` accept `.` in an id, but gives no reason | row 1.6 | A | Give the reason |
| N8 | Whether quest stage numbers start at 0 or 1 is not stated | `stage:<q>:0`, `:1-5`, 865 | A | State it |
| N9 | Kinds: "a list replaces" although no kind has a list field; `who: absent` has no stated meaning; whether the sample's `kinds.json` also holds `empty`, `locked` and `sign` | kinds section | A | Clarify all three |
| N10 | `python3 -m unittest tools/story/tests/test_gate.py`, run "from `tools/story/tests/`", gives a broken path | 1316 | A+B | Fix the path or the working directory |
| N11 | The scope of the "some script of an earlier pack runs `set-flag`" search (does a gate `do` count? a nested `if`?). Row 4.9 says "four `begins` checks" but there are five tests, and "no two packs name the same flag" has no test | 670-673, 1203, 1306 | A+B | State the scope, and match the checks to the tests |
| N12 | The no-old-build guard `CK96A_BUILD` is "a folder that is not there" in one place and an "empty folder" in another, and the variable is never defined | 991, 1304 | B | Use one wording and name who reads the variable |
| N13 | One test has two names: `story.play.P` and `play.P` | 998, 1305 | B | Use one name |
| N14 | If `pays_gold` is false, is `reward.gold` ignored? | 447-448 | B | Say so |
| N15 | "The compiler starts a quest from `start` or a trigger", but the declaration has no field for it | 956 | B | Say how the start is expressed |
| N16 | Unclear sentence: "the cases that start the old game's JavaScript go in 2.9" | 1168-1169 | B | Rewrite it |
| N17 | `PROLOGUE-SCRIPT-proof.md` has no folder; `items.<ch>.json` is gated but never defined | 335, 1163 | B | Give the path and define the output |
| N18 | No rule maps a chapter to its script file | 326 | B | State the rule |
| N19 | Unclear test wording: "one row per press" | 1312 | A+B | Rewrite it |
| N20 | Blanking Python comments and docstrings from Node: the detection method is not given | 977-979 | B | Say whether it is a line-start heuristic or a tokenizer |
| N21 | Row 3.6 (DOORS.md, "Nobody home.") has no context (the main gap is covered in M13) | row 3.6 | A | Covered by the Doors paragraph in M13 |

---

## What the document explains well (both reviewers agree)

* **The table of old-build reads** (lines 357-380) gives every read with its file, its line and its new source. It is complete and traceable.
* **The chapter hand-over reasoning** builds each list from engine line numbers. It explains why things need the mark twice and why gates cannot be marked, and it gives a worked "What of the Prologue shows in Chapter 1" table.
* **Things and gates** are reasoned through step by step, including the `walk.js:457` trap that reversed Draft 2.
* **The `content.js` card** gives the exact change, the named step-927 checks, the one older test it breaks and its repair.
* **Traceability:** every mechanism names the pattern it copies, and the Decisions table and the Changed-from-Draft-2 list trace the history. The "What this draft could not verify" list is candid.
* **Phases, sessions and the fall-off order** are consistent with each other, and the named tests make most goals measurable.
