# Goldfish Re-review Report (Stage 7, the one allowed re-audit)

**Target:** `docs/designs/compiler-any-game/design.md`, Draft 4 (lines 1-1314; "## Detailed Implementation Plan" starts at 1315)
**Reviewers:** `egm-design`, `egm-structural` (both against feature-spec-standard), `egm-style`
**Prior reports:** `review/critic_report.md`, `review/consolidated_review_report.md`
**Settled decisions, not reopened:** the smaller scope of about 6.25 sessions; the `begins` flag kept, with the departure recorded; one `story/quests.json`; the interim blocking thing for old exits; no `- was:`; one branch per step. All three reviewers found these recorded the same way everywhere. The one exception is when the branch is taken, for phase 4b (Major 3).

The synthesizer checked two findings against the sources:
- Major 5: lines 672 and 1542, compared directly.
- Major 7: tuxemon.md lines 51-52 and 660-663.

Both findings hold.

## Verdict

**Not ready.** The draft has 0 Blockers, 10 Majors and 27 Nits.

Draft 4 is much better than Draft 3. It meets the standard's structure, and no "fixed" claim turns out to be false. Three claims hold only in part: M5, M12 and N12.

Most of the Majors are text fixes: a path, a column name, a word, missing rows in a table. Three are design gaps that block Phase 1 or Phase 4:
- Major 1: when the packs list gets read.
- Major 3: how branches line up for 4b.
- Major 5: how many follow-up ids there are.

None of the 10 Majors needs a redesign. Once the author has fixed the 10 Majors, the author can check them without another review round.

## Is each "fixed" claim true?

| Id | Outcome | Note |
|---|---|---|
| B1 | holds | The kill point is stated once (81-86); the Risks row (1173) points to it; the sums are right (3.75, 6.25). Major 2 is a separate issue: the goals that fall when phase 7 drops are not named. |
| B2 | holds | 872-892. A dependency gap remains (Major 1). |
| B3 | holds | 1348-1362. Every id starts with `lift.`; no expected-failures file. |
| B4 | holds | V2LP at 901, 918, 925-931. The path naming is a Nit (N13). |
| E1, E2 | hold | 119-122; 205-209, 319. |
| M1 | holds | 105-107, 607-638. One slip at 105 (N4). |
| M2, M4, M6-M11, M15-M18 | hold | M11 holds as edits. The pattern-accuracy problems are listed below (Major 7, N22-N27). |
| M3 | holds | One table, 744-765; "already has the flag" is defined at 771-773. |
| **M5** | **partial** | The table at 1335-1346 leaves out Half 1 edits that its own plan rows make (Major 4). |
| **M12** | **partial** | Fixed: time box/talk box, byte gate, option/flag, `## mark`, `kind`. New or remaining: "reader" (Major 10), "step" (Major 9), "S2" (N1), "stage" (N2). |
| M13 | holds | Two terms are still undefined: S2 (256) and `DELETE` (row 2.7, 1405). See N1 and N21. |
| M14 | holds | The order and the map are fixed. The "Why" legend (1320) leaves out answers 1a-7a, which rows S.1 and S.3 cite (N20). |
| M19, S2, S3, S5 | deferred, recorded | 1014, 1190, 1280-1298. |
| S1, S4, S6 | hold | The cuts are made, but where each cut item goes is recorded inconsistently (Major 6). |
| N1-N11, N13 | hold | N1: the renumbering note is incomplete (N15). |
| **N12** | **partial** | New citations point at bold lead-ins or at names that are not headings (N12 below). |
| N14 | rejected, consistent | Agrees with review D4 (434). |
| N16 | holds | The map exists. The optional Additional Resources section was not added, which is acceptable. |
| Review D1-D8 | consistent | The outcomes match the text. |

Coverage check: every consolidated id has a row in the Review findings table (1572-1632): B1-4, E1-2, M1-19, S1-6, N1-14 and review D1-8.

## Prioritized Findings

### Major 1. The packs list is needed before phase 4a, which is the phase that builds it
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** 492-493, 563, 689-694, 887; plan rows 1386, 1403, 1442
* **Discrepancy Description**:
  - `Sources.packs` and `.earlier` arrive in phase 4a (row 4a.1).
  - The lost-id check (live from phase 1, 692-693) accepts an id from "another listed pack (its committed file)".
  - The quest rule "`pack` must be listed in game.json" is tested in phase 2 (`quest.schema`).
  - The phase 3 test `chapter.stub` compiles C1 against the kept saves. Those saves hold Prologue ids that only `P.json` has, and nothing reads `P.json` before 4a.
* **Rationale & Recommendation**: As written, phases 1 to 3 cannot pass their own tests. Either move reading `game.json` `packs`, and loading the earlier packs' ids, into phase 1 or 2, or say that the lost-id check is skipped for a pack that is not the first until 4a.

### Major 2. Overrunning the time box makes two goals fail by plan, and the text does not say so
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** 84-86, 188-190, 195, 198, 1173
* **Discrepancy Description**:
  - If Half 1 takes 4 sessions, phase 7 "is what gives" (1173).
  - Phase 7 carries G8's whole measure and G6's third clause.
  - The amendment at 188-190 makes "engine done" mean that every measure passes, so the plausible 6-session case cannot reach "engine done".
* **Rationale & Recommendation**: In the Risks row and the amendment, name G6 (clause 3) and G8 as the goals lost when phase 7 drops. Or move G8's measure to something phase 5 or 6 delivers.

### Major 3. The branch model does not say how V2NS reaches phase 4b
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** 1329-1332 against 1342, 1346 and 930, 944-957
* **Discrepancy Description**:
  - Half 2's branch is brought up to date from main after merge 1.
  - Phase 4b waits only for "V2NS landed". V2NS lands on `engine-rework`, possibly before merge 1.
  - The card pipeline commits into whatever is checked out at `start_dir`.
  - The text does not say which branch V2NS reaches `compiler-any-game` on, or which branch V2LP's commit lands on.
* **Rationale & Recommendation**: Either 4b waits for merge 1, or `compiler-any-game` merges `engine-rework` after V2NS lands and the card runs with `compiler-any-game` checked out. Record the choice in "What each phase needs from Half 1". Branch-per-step itself is not reopened.

### Major 4. "What each phase needs from Half 1" disagrees with the plan rows (M5 comes back)
* **Reviewer Lens:** `egm-structural`, `egm-design`
* **Affected Scope:** 1335-1346; rows 2.9 (1407), 4a.7, 1449, 6.5 (1497), S.1
* **Discrepancy Description**: The table misses edits and reads that the plan rows make:
  - Phase 2 says "none", but row 2.9 edits `tests/lift.mjs`.
  - Phase 6 lists only `data-check.mjs`, but row 6.5 edits `tests/lift.mjs`.
  - Phase 4a reads `tests/lib/harness.mjs`, which the table does not list.
  - The stretch has no row, but S.1 edits `tests/lift.mjs`, `tests/v2-status.json` and `tests/README.md`.
  - Row 4a.7 edits `tests/play.mjs` without the "(Half 1's)" tag the other such rows carry.
* **Rationale & Recommendation**: The Risks row at 1188 depends on this table being complete. Add the missing entries and a Stretch row, and tag row 4a.7.

### Major 5. The follow-up id count does not add up
* **Reviewer Lens:** `egm-structural` (checked by the synthesizer)
* **Affected Scope:** 672-680, 1542 (`ids.kept`)
* **Discrepancy Description**:
  - Line 672 gives each of the eight sections of `FOLLOW-UPS.md` one `- id:` line.
  - `ids.kept` expects "42 reply ids of the pack (25 different)".
  - Line 679 shows that one heading yields both `.done-lost-things` and `.active-lost-things`.
  - So one `- id:` per section cannot give 25 different ids.
* **Rationale & Recommendation**: This decides how rows 1.1 and 1.4 are built. Say how many reply ids each section yields. Give the form for a section with several replies: several `- id:` lines, or a base id plus a rule for the suffix. Then make `ids.kept`'s numbers agree with that form.

### Major 6. Some cut items have no home, though the text says each one does
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** 205-210, 265 (RD1), 978-979, 1281, 1290-1311
* **Discrepancy Description**:
  - The Non-Goals and RD1 say each cut item sits under "the next step" or "Future Improvements", with its trigger.
  - These have no entry and no trigger: `ids.py`, `mint`, `hero_voice`, `long_ok`, the fixture game, and the `pages.<chapter>.json` side file.
  - `hero_voice` and `long_ok` are not defined anywhere in the document.
  - The text at 978-979 names `SIGN_WORDS` and `LONG_OK`, but next-step item 2 (1281) leaves them out.
* **Rationale & Recommendation**: Give each item a line with its trigger, or mark it "dropped, replaced by X":
  - the fixture game, by the sample game;
  - the side file, by `lift.fit`;
  - `mint` and `ids.py`, by the lost-id check.

  Then soften the sentence at 209-210 to match.

### Major 7. Patterns: the "three override rules" warning is broken without being recorded, and "only precedent" is wrong
* **Reviewer Lens:** `egm-design` (checked by the synthesizer against tuxemon.md 51-52, 660-663)
* **Affected Scope:** 455; also D8 (287), card 905-906, mark table 749-765
* **Discrepancy Description**:
  - tuxemon.md 660-663 lists "Three different override rules ... If we ever stack packs, pick one rule" as something not to copy.
  - Draft 4 joins packs under five rules:
    - first-true lists: the later pack first;
    - things, triggers, gates and patches: the earlier pack first;
    - keyed objects and ids: a repeat stops the compile;
    - flags: no repeats;
    - `start`: from the first pack only.
  - No row records this as a departure.
  - Row 455 calls RPG Maker "the only precedent". But tuxemon.md 51-52 describes two later-layer-wins rules: "last mod listed wins" for assets, and a field-level `dict.update` for rows.
* **Rationale & Recommendation**: Add a departure row that cites tuxemon 660-663 and says why the lists need different rules (first-true against "every gate must be open", `walk.js:457`). Change "the only precedent" to "the only precedent for a conditional fallback".

### Major 8. Draft 3, which every review line number points into, is kept only in a session scratch folder
* **Reviewer Lens:** `egm-style`, `egm-structural`, `egm-design`
* **Affected Scope:** 18
* **Discrepancy Description**: Line 18 says Draft 3 is kept at `/tmp/claude-1000/.../scratchpad/design-draft3.md`, and that "the review's line numbers are Draft 3's". That folder can be cleared on reboot, and the design folder is untracked in git. If it goes, the line citations in every prior report point at nothing.
* **Rationale & Recommendation**: Copy Draft 3 into `docs/designs/compiler-any-game/review/` (or commit it and cite the commit), and link to it with a relative path.

### Major 9. "Step" now means four things
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** 55-57, 142-144, 195-201, 218, 259, 570-577, 817, 903, 959, 978-982, 1014, 1178, 1271-1286
* **Discrepancy Description**: "The next step" is now the name of the second refactor. The same word also means:
  - card steps ("step 927", the step test);
  - quest steps;
  - the numbered list in "The order".

  So "item 4 of the next step" (817) and "Phase 5 does not wait for step 4" (959) are ambiguous.
* **Rationale & Recommendation**: Name the follow-up "the second refactor", which line 1274 already uses. Add it to the glossary and replace every "the next step". Line 56 then reads "the first refactor".

### Major 10. "Reader" is defined two ways
* **Reviewer Lens:** `egm-style`, `egm-structural`, `egm-design`
* **Affected Scope:** 117-118, 325 against 608-629; also 196, 642
* **Discrepancy Description**: The glossary and Changed item 14 define a reader as an emitter function that reads one kind of draft file. The setup key table redefines it as "the function that uses the key". Its column lists `emit`, `at`, `span`, `patches` and `items`, none of which reads a draft file. This undoes the M12 fix.
* **Rationale & Recommendation**: Rename the column "Read by" (or "Used by (`emit_engine.py`)"), drop the sentence at 608, and keep "reader" for the draft-file functions only.

### Nits

| # | Lens | Lines | Finding | Recommendation |
|---|---|---|---|---|
| N1 | style, structural | 256, 1607 vs 1605 | "S2" is not defined. It means the sample game's second chapter, but the findings table uses S2 for the review's phase 5 item. This breaks the owner rule at 230. | Write "the sample game's second chapter (Draft 3's S2)". |
| N2 | design | 131 vs 6 | "Stage" is defined as a quest step, but the status line says "stages 7 and 9" for review stages. | Write "review stages". |
| N3 | style | 83, 230, 265, 434, 1107 | Review ids are cited in four forms. | Use "review D4" and the like throughout. |
| N4 | style | 105 | The `STAGING` glossary entry uses "setup", the word the next sentence reserves for the sheet form. | Write "the Prologue's staging data". |
| N5 | style | 117, 120-122, 169, 177, 201, 1011, 1041-1042 | "Kind" drifts from the glossary claim. "Each today's data" (120) does not parse. | Soften the glossary claim, reword P8 and fix line 120. |
| N6 | style, design | 775-776 vs 752, 905-906 | The six names are said to be written "in two places only". The card's `FIRST_TRUE` holds five names plus a `talks` branch. "Marks every list with a `when`" is wrong, since replies have a `when` and get nothing. | Write "five lists plus the `talks` branch", and "every list the table gives a target". |
| N7 | style | 1226, 1232, 1283 | "Mark" is used outside its definition. At 1283, "the stop becomes a mark" conflicts with the table, where gates get the flag nowhere. | Reword these lines without "mark". |
| N8 | style, structural | 59 vs 73, 85 | Line 59 says "phases 1 to 4b"; lines 73 and 85 say 0 to 4b. | Write 0 to 4b. |
| N9 | style | 31-35 | The status line says V2NW is not committed. It is now committed (0c1dbcc, 1ad881a). | Update the line, or date it. |
| N10 | style | 140, 195, 200, 872, 880 | The stub has five names. | Pick "the stub Chapter 1" and use it everywhere. |
| N11 | style | 453, 455, 1173 | Table cells hold four to six sentences. | Keep one sentence per cell and move the reasoning into prose. |
| N12 | structural | 81, 421, 708, 827, 1590, 1602, 1616, 1621 | Citations point at bold lead-ins ("The command line, final", "What the engine has today", "The time box, said once"). "Risks" does not match the heading "Risks and Mitigations". | Make these H4 headings, and write the full heading name. |
| N13 | structural | 902, 917, 929, 953, 1565 | The card folder is `plans/v2-later-first/` in some places and `sprints/cards/v2-later-first/` in others, with nothing explaining why. | Say once that the runner sees the folder as `plans/<folder>/`. |
| N14 | design | 1210-1211 vs 85-86 | Alternative C's "worst case" stops after 4b, but the fall-off order never drops phases 5 or 8. Whether phase 5 can be dropped is never stated. | State phase 5's status and correct Alternative C. |
| N15 | structural | 63 | The renumbering note does not cover Draft 3's phase 7 or the second part of phase 8. | Finish the mapping, or drop the note. |
| N16 | structural, design | 1113-1115 vs 613 | The sample sheet has "no staging" until phase 7, yet it "gains a start line" in phase 5, and `start` is a staging key. | Say that phase 5 adds a staging section holding only `start`. |
| N17 | design | 812-814, 1545 | `begins.gate` needs a map that only the stub's own compiles use, but the stub's kept files hold no map. | Name the map, add one to the stub, or list this under "could not verify". |
| N18 | structural | 27-29 vs 516-531, 654-665, 984-998 | The rule says every mechanism names its pattern. The old games' strings, sheet v3, Doors and the RD4 downgrade carry no label and have no row in the table. | Add "no pattern" rows, or narrow the rule. |
| N19 | structural | 1290-1311, 372 | Some Future Improvements items have no trigger (1305, 1307, 1310, 1311). CUJ 4's "the second game" collides with "a second game" at 200 and 224. | Add the triggers, and retitle CUJ 4. |
| N20 | structural, design | 1320 | The "Why" legend leaves out answers 1a-7a, which rows S.1 and S.3 cite. | Add them to the legend. |
| N21 | design | 1405 | `DELETE` is used but never defined. | Add a glossary line. |
| N22 | design | 462, 1030-1033 | The disclosed partial copy of the Solarus field table leaves out the bigger gap: `objects` carries names only, with no fields per kind. | Say that the field table is copied for commands, not for map kinds. |
| N23 | design | 463, 1063 | Tuxemon's NPC `template` is an appearance set named by a database row. The design's kinds carry behaviour. | Say the copy is "named shared values". Behaviour values in a kind have no precedent. |
| N24 | design | 453 | The `begins` departure is overstated for Solarus. Solarus asks for one declared progress key (solarus 553); the real difference is one key against one flag per chapter. | Rephrase the Solarus half. |
| N25 | design | 455 | "Tuxemon ... has no order" goes past the study (tuxemon 364-367). | Write "every match starts, so order picks no winner". |
| N26 | design | 451 | Tuxemon missions are graphs of steps (tuxemon 90, 190-203); the design's steps are typed and linear. | Say the copy is "one game-wide table keyed by id"; the step model is the design's own (Q4). |
| N27 | design | 71 | Phase 4a's "Solarus `b905`, but listed" has no departure note, while row 453 records it as one. | Append "(a departure, RD5)". |

## How the "Patterns at a glance" table checks out

`egm-design` traced each row to solarus.md and tuxemon.md:
- **Present and accurate:** 18 rows, among them written slugs, `Sources`/`has.*`, the save upgrader, `STAGING`, `b905`, `expand_behavior`, objects 134/141/157/158, `cond3`/`opening_condition`, the read-never-set gap, `mod.yaml`, `${{name}}`, breeds, the Testing quest, `QuestFiles.cpp`, `EntityData.cpp`, the start-up warning, and pagination.
- **Outside the studies:** the RPG Maker row cites outside help, says so, and the earlier review verified it.
- **One Major:** the unrecorded break of the "pick one override rule" warning (Major 7).
- **Six Nits:** N22-N27, where a characterization is loose.
