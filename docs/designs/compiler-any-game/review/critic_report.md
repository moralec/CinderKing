# Goldfish Review Report — Stage 7 (Critic Review)

**Target:** `docs/designs/compiler-any-game/design.md` (Draft 3, lines 1-1111)
**Reviewers:** `egm-design` (feature-spec-standard, plus a check of each claimed pattern against the north-star studies), `egm-structural` (feature-spec-standard), `egm-style`
**Counts (after merging duplicates):** 0 Blocker, 19 Major, 27 Nit

All three reviewers found that the required sections of the standard are there: Problem, Goals and Non-Goals, Architecture, Alternatives A-J with reasons, Risks, and Non-Functional Requirements. Every linked path that was checked exists. There are two main weaknesses:

- **Terms.** The same word or id means different things in different places ("box", "gate", "mark", "setup", N3, D7, Alternative F).
- **Pattern claims.** The claim at lines 22-23, "Every phase and every mechanism below names the pattern it copies", does not hold. Several citations misdescribe what the studies say. In three places the studies favour an option the design rejected.

Line numbers refer to the target unless a file is named. `tuxemon.md`, `solarus.md` and `revisit.md` are in `docs/designs/engine-rework/north-star/`.

---

## Prioritized Findings (Blockers -> Major -> Nits)

No Blockers.

---

### M1. The studies recommend a declared progress value, not a flag name - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 217, 522-532 (row at 527), 1060-1065 (Alternative F)
* **Discrepancy Description**: Line 527 says "The list in `game.json` is what both studies say the two projects lack." The studies ask for more than a list. `tuxemon.md:671-673` asks for "a first-class value the compiler knows, **not a flag name**". `solarus.md:553` says "keep **one declared progress key** the checker knows." Both are closer to Alternative F (one story value) than to `begins: left-for-thornwood`, which is a flag name.
* **Rationale & Recommendation**: Answer 1a may still be the right trade on cost. The design should say that 1a departs from both studies, and why: one card instead of three, and the Prologue already sets the flag. Ask the author to confirm 1a again with that stated.

### M2. The automatic mark has no precedent, and the Tuxemon case cited is closer to rejected Alternative H - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 528, 557-566, 591-597, 643-644, 1073-1075
* **Discrepancy Description**:
  * Tuxemon gate 1 (`tuxemon.md:404-409`) is two hand-written events on one spot, and both are gated ("**not** variable_set" / "**is** variable_set"). The earlier state is switched off explicitly. That is Alternative H, which line 1075 rejects.
  * Tuxemon fires every match and has no ordering (`tuxemon.md:347-349`). So "the later entry first, the earlier one as the fallback" (answer 2a) rests on RPG Maker alone, cited from memory.
  * Neither study has a tool that adds a condition to every entry of a pack. The closest is Tuxemon's `expand_behavior` (`tuxemon.md:290-292`), which the design does not cite.
* **Rationale & Recommendation**:
  * Cite gate 1 accurately.
  * Label the compile-time mark as the design's own mechanism, or as a macro expansion that copies `expand_behavior`.
  * Say plainly that 2a rests on RPG Maker only (see N25).

### M3. N4 / D10: the proven pattern for closing an exit is a condition on the exit (option b) - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 240, 251-258, 625-629
* **Discrepancy Description**: Option a is backed by Tuxemon object 134 (a blocking sign). But the study's real exit case is gate 2 (`tuxemon.md:412-414`): the teleport carries `cond3 = is variable_set firstfightdue:no`. Solarus doors also carry `opening_condition` in their data (`solarus.md:260, 360`). Both are option b. Line 255 itself admits that option a "blocks one cell, not a whole exit".
* **Rationale & Recommendation**: In N4, name Tuxemon gate 2 and Solarus doors as the precedent for b. Keep a only as a cheaper interim, labelled as a workaround.

### M4. D11 / N5 forbid the exact case cited as precedent - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 242, 260-266, 528, 610-612
* **Discrepancy Description**: Line 528 copies "Tuxemon: one entry per story state on a spot". The literal Tuxemon case is two signs on one spot (objects 141 and 157, both at x=256 y=64). D11 makes that a compile stop. N5 option b ("a later pack may name an earlier thing's id") is also the Tuxemon gate-1 pattern, not only RPG Maker's.
* **Rationale & Recommendation**:
  * Narrow line 528 to talks and places.
  * Say that D11 departs from the cited pattern because of the engine's first-thing-on-a-cell rule (`actors.js:232-236`).
  * List Tuxemon gate 1 as a precedent for N5 b.
  * See also M13 on spot vs cell.

### M5. `- was:` borrows the name of Tuxemon's id migrations, not what they do; renamed ids are silently lost in saves - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 76, 173 (G10), 293-296 (CUJ 3), 725-727, 738-744; rows 1133, 1303
* **Discrepancy Description**:
  * Tuxemon's renamed-slug migrations rewrite old saves (`save_upgrader.py`, `tuxemon.md:541-543`).
  * Here `- was:` only lets the compile pass. Nothing rewrites the kept saves' `asked` or `used` values. After a real rename, a save that holds the old id silently loses it.
  * `ids.saves` (row 1303) only tests the case with no renames.
  * Smaller point: Solarus's index is a single input (`solarus.md:48, 534`). This design's manifest is a compile output, split one per chapter.
* **Rationale & Recommendation**: Choose one:
  * Copy Tuxemon: add an upgrader step in `store.js` that maps each `- was:` old id to its new id, with a test that loads a kept save across a rename.
  * Or drop the Tuxemon citation and say that renames are not carried into saves.

  Cite Solarus's "renaming is a tool" (`solarus.md:543`) for `ids.py mint`.

### M6. The schema file does not copy Solarus's single table, and it brings back a drift test - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 219, 871-874, 892-900, 1022, 1079-1080
* **Discrepancy Description**:
  * In Solarus, one table is read by the loader, the checker and the editor alike (`solarus.md:535`).
  * Here `content.js:25-27` and the switch in `tiled.js:74-120` stay as separate copies. `lift.schema` holds them to the JSON "by reading them from the files' text". That is a drift test between copies, which answer 3a and Alternative I ("the copies remain") were meant to remove.
  * Line 892 says "Both studies warn against checking at start-up". Only Tuxemon does (`tuxemon.md:667-670`). Solarus checks every entity at load (`solarus.md:492`).
* **Rationale & Recommendation**:
  * Have `content.js` and `tiled.js` take their lists from `schema.json`, either imported as data or inlined by `tools/build.mjs`. That is a lookup, not validation at start-up. Otherwise, label `lift.schema` as a drift test and Phase 6 as a partial copy.
  * Change "both studies" to "the Tuxemon study".

### M7. "The sheet is that file for one chapter" misreads Tuxemon's scenario file; Q9 has no precedent - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 209 (Q9), 414, 418-419, 435-436
* **Discrepancy Description**: Tuxemon's `maps/<scenario>.yaml` holds campaign-wide events (`tuxemon.md:438-444`). Its missions live in a separate, game-wide table (`db/mission/`, `tuxemon.md:90`). Q9 has no precedent: "declared in the sheet of the chapter where it starts", every compile reads all sheets, and "declared in two sheets stops the compile". The cited pattern points the other way, to one game-level quests table.
* **Rationale & Recommendation**: Label Q9 "no pattern". Or offer the author the Tuxemon copy: one `story/quests.json` per game. That would remove the read of all sheets and the stop for a quest declared in two sheets.

### M8. About a dozen mechanisms carry no pattern label, contrary to lines 22-23 - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 22-23, plus each mechanism listed below
* **Discrepancy Description**: These mechanisms have no citation and no "no pattern" note:
  * D4, the `free` step (234-236, 459). Tuxemon's condition-completed steps (`tuxemon.md:190-202`) are a near precedent.
  * The event `type` table (502-514).
  * The `drafts` list (497-501).
  * `hero_voice` (515-516) and `long_ok` (517-518).
  * `- attach:` (733-734).
  * The per-chapter manifest (738-741).
  * The `emptied:` grammar (864-865) and the loot entry shape (860-863).
  * `$hero` (844).
  * `pages.<ch>.json` (920-923).
  * The data checker's "every entry carries its flag" (672).
  * D11.
  * The rule that a later pack's `start` stops the compile (588).
* **Rationale & Recommendation**: For each one, cite a pattern or add "no pattern, because ...". Otherwise, soften the claim at lines 22-23.

### M9. "The box" means both the session budget and the talk box; the kill point reads as two numbers - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-structural`
* **Affected Scope:** Lines 89-91, 150-152, 201 (Q1), 205 (Q5), 220, 359, 933, 936, 1002, 1008, 1056-1058
* **Discrepancy Description**:
  * "The box" is the 7-session budget at 89, 201 and 1008. It is the screen box at 150, 205, 933, 1002 and 1057.
  * Neither glossary defines it. Half 1 calls the budget "the time box".
  * "The box is seven sessions and stays the kill point" (89) sits beside "Kill point: the end of session 10 of the rework" (1008). Only Half 1 (`engine-rework/design.md:603`) explains that the two agree.
* **Rationale & Recommendation**: Write "time box" for the budget and "talk box" for the screen box, and add both to the glossary. Near line 89, say once: "Half 2 has 7 of the rework's 10 sessions; the kill point is the end of session 10."

### M10. "The gate" means both the byte gate and a story gate on an exit - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 495, 990, 1015-1018 (byte gate); 307, 614-632, 964 (exit gate)
* **Discrepancy Description**: In "each with the gate" (495), "the gate, phase 2" (1016) and "The gate would show a changed word" (1018), "gate" means the byte test. The "Gates" subsection, and line 307, use "gate" for a map-exit gate.
* **Rationale & Recommendation**: Always write "byte gate" for the test. Keep the bare word "gate" for exits only.

### M11. "Every entry is marked" disagrees with the placement table and D10 - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 117-118, 237 (D7), 563, 672, 1009, against 576-589 and 239-241 (D10)
* **Discrepancy Description**:
  * The glossary, D7, rule 3 and the risks row all say "every entry of a later pack" is marked.
  * The table at 576-589 puts the flag "nowhere" for replies, gates, `scenes`, `quests`, `texts`, `doors`, `start` and `flags`.
  * D10 says "A gate is not marked, because it cannot be."
  * For things, the flag goes into `show` and `says`, not into "the condition".
  * Line 672 ("Every entry ... carries its flag, as the table above says") contradicts itself.
* **Rationale & Recommendation**: This is the core rule of the design. Define the mark's scope once, as an exact list of the parts that get the flag. Point D7, rule 3, line 672 and line 1009 to that one sentence.

### M12. Ids collide across documents: N3, D7, the N/D/Q series, and Alternative F - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-structural`
* **Affected Scope:** Lines 33, 210-211, 225, 237, 247-278, 975, 1060
* **Discrepancy Description**:
  * "N3 of Draft 2" (249) and "decision N3 of Half 1" (975) are different items.
  * Line 33 cites Draft 2's D7, but this draft's D7 (237) is the opposite rule.
  * D6 is reversed at 225 but never defined.
  * N1 and N2 are Draft 2's decisions, N4 to N6 are this draft's open questions, and Half 1 has its own N1 to N8.
  * "Alternative F" here (one story value) clashes with Half 1's approved "Alternative F" (two halves).
* **Rationale & Recommendation**: Qualify every id that belongs to another document ("Draft 2's D7", "Half 1's N3"), or prefix this design's own ids. Add one line glossing the old D6. Rename the alternatives, or note that their letters are local to this document.

### M13. "Spot" and "cell" are used interchangeably; D11 may check the wrong one - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 242, 260-263, 312, 585, 610-612
* **Discrepancy Description**: D11 and N5 compare spots ("may not stand on a spot an earlier pack's thing is on"). The reason given is about cells ("the first thing on a cell answers"). A spot is a named place; a cell is a tile. If two spots can share a cell, the check misses the case it exists for.
* **Rationale & Recommendation**: State what D11 compares, spot name or cell position. If spots and cells always map one to one, say so once.

### M14. "Setup" is defined as the sheet data but used for the Python dict - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 62, 78, 106-107, 203 (Q3), 479, 1028
* **Discrepancy Description**: The glossary defines "setup" as the data under `staging` in the sheet, as distinct from the Python `STAGING`. But "The Prologue's setup leaves Python" (62), "The setup moves in one checked move" (203) and "the setup is about 190 lines of Python" (1028) use the word for the Python dict.
* **Rationale & Recommendation**: Widen the definition to cover both places, or write `STAGING` wherever the Python form is meant.

### M15. Undefined or borrowed terms without a pointer - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-structural`
* **Affected Scope:** Lines 12, 25, 27, 79, 86, 93, 98-100, 172-173, 186, 190, 277, 679, 685, 1012; the `lift.*` ids throughout
* **Discrepancy Description**:
  * Never defined: "merge 2", "V2NS" (the card folder `sprints/cards/v2-save-key/` is never named), "round", "the card queue", the `lift.*` ids, and "R1 to R8" (defined only at line 1116, outside the range).
  * Defined only in Half 1's glossary, which the pointer at 98-99 does not list: "Qwen", "hybrid rule", "Piece N", the cards-same-file rule, "landed".
  * Half 1's readiness rereview already asked for "lift" to be defined (`readiness_rereview_report.md:37`).
  * "Solarus `b905`" is used at line 79 but explained only at line 527.
* **Rationale & Recommendation**: Widen the pointer at 98-99 to name every borrowed term. Add one-line glossary entries for merge 2, V2NS (with its folder), round, the `lift.*` ids and R1-R8.

### M16. "Changed from Draft 2" comes before the glossary and the Overview - Severity: Major
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 31-49 (the glossary is at 96-124)
* **Discrepancy Description**: A fresh reader meets `begins`, "the mark", D7, N3, Card A, the cover, `covers.json`, `vocab.json`, `CMD_FIELDS`, Q8, D6/Q5, golden pages, stub Chapter 1 and the kill point before any of them is defined. The precedent design opens with its Overview.
* **Rationale & Recommendation**: Move the change list after "Decisions", or to an appendix at the end.

### M17. A risk mitigation is contradicted by the implementation plan - Severity: Major
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Line 1019 (against rows 0.2-0.3 at 1128-1129); line 1191 (against rows 4.9-4.10)
* **Discrepancy Description**: The risk "Half 1's files change under this design" is answered with "Phases 0 to 3 need none of them". But rows 0.2 and 0.3 edit `tests/lift.mjs`, `tests/v2-status.json` and `tests/README.md`, all Half 1's files. Line 1191 says "The compiler rows need nothing from Half 1", but rows 4.9 and 4.10 edit Half 1's `data-check.mjs` and `lift.mjs`.
* **Rationale & Recommendation**: Restate the mitigation accurately. For example: "Phases 0 to 4 read nothing Half 1 has yet to land; where they edit Half 1's files (rows 0.2, 0.3, 4.9, 4.10) they only add lines, and each such row is marked." Or move those edits later.

### M18. An open decision sits in the Technical Plan instead of Open Questions - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 907-908, 1022
* **Discrepancy Description**: "How the test calls `buildHandlers` is not settled: in the browser session the suite already runs (guess), or by reading the keys from the file's text." This is a real open choice, but it is not in Open Questions.
* **Rationale & Recommendation**: The risks row at line 1022 already names a fallback order. Either state that order as the decision, or move the question to Open Questions as N7.

### M19. "The chapter's author" brings in an unnamed actor and leaves a risk with a person - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 625, 634-636 (see also 289, CUJ 2)
* **Discrepancy Description**: Elsewhere, "the author" is the person who approves the design. CUJ 2 says Claude writes the sheets. Line 635 says a door that opens onto an empty room "is for the chapter's author to avoid": that is a risk with no check behind it.
* **Rationale & Recommendation**: Name the actor ("whoever writes the chapter's sheet: Claude"). Then add a check, or add a row to Risks.

---

### N1. "Marked" also names a draft section - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 733-734
* **Discrepancy Description**: "A reply that is marked must have an id" uses "marked" for a `## mark` section. Elsewhere "marked" means "carries the `begins` flag", and line 577 says replies are never marked in that sense.
* **Rationale & Recommendation**: Write "A reply named by a `## mark` section must have an id."

### N2. "Kind" has five meanings - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 113-114, 138, 444, 739, 871, 1107
* **Discrepancy Description**: The word covers the draft kind, `kinds.json`, the quest `kind` field, the manifest `kind`, and "kinds of entity" and "kinds of id" in prose.
* **Rationale & Recommendation**: In prose, write "quest type" and "manifest entry type", or add one glossary line saying the field name `kind` is reused.

### N3. The glossary repeats a term it says it will not repeat - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 98-99, 110
* **Discrepancy Description**: "Game folder" is listed among the terms not repeated, then defined at line 110.
* **Rationale & Recommendation**: Drop one of the two.

### N4. "(run)" is used before it is defined - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 16-19
* **Discrepancy Description**: "(run)" appears one sentence before the sentence that explains it.
* **Rationale & Recommendation**: Swap the two sentences.

### N5. A row count does not match its list - Severity: Nit
* **Reviewer Lens:** `egm-style`, `egm-structural`
* **Affected Scope:** Lines 412-414
* **Discrepancy Description**: "Five places ... (rows 8, 10, 14, 16 to 18)" lists six rows. Rows 8 and 10 are removed, not re-pointed "to the calls above".
* **Rationale & Recommendation**: Correct the count. List the removed rows separately from the re-pointed ones.

### N6. Unclear phrases - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 296, 430-431, 258, 720-721
* **Discrepancy Description**: "a save that had asked it still has" (296); "the name goes with the old emitter" (431); passive voice that hides who acts (258, 720-721).
* **Rationale & Recommendation**: Write "a save that recorded the reply as asked still finds it" and "the label 'code only' is removed with the old emitter". Name the actor in each passive sentence.

### N7. Phase numbers are not in build order - Severity: Nit
* **Reviewer Lens:** `egm-style`, `egm-structural`
* **Affected Scope:** Lines 71, 83-85, 245 (D14); headings at 1242, 1258, 1270
* **Discrepancy Description**: The build order runs 6, 8 (first part), 7, 8 (second part). Lines 71, 83-85 and D14 each have to explain it.
* **Rationale & Recommendation**: Renumber in build order. Then D14 and the note at line 71 can go.

### N8. Names used before the section that defines them (after line 1111) - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 1009-1013, 1021, 1024
* **Discrepancy Description**: `begins.every`, `data.begins.unmarked`, `chapters.takeover`, `begins.gate`, `begins.spot`, "row 6.1" and "row 7.5" are used before their definitions.
* **Rationale & Recommendation**: Add "(see Detailed Implementation Plan)" at first use.

### N9. Vague where a measured number exists - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 1090
* **Discrepancy Description**: "takes a few seconds today (run)".
* **Rationale & Recommendation**: State the measured time.

### N10. A dense paragraph - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 591-597
* **Discrepancy Description**: Six separate rules share one paragraph, and "before the pack's flags are worked out" is vague.
* **Rationale & Recommendation**: Split the paragraph into a list. Name the step exactly, for example "before the used-flags check at `emit_engine.py:701-712`".

### N11. Small wording and citation points - Severity: Nit
* **Reviewer Lens:** `egm-style`, `egm-structural`
* **Affected Scope:** Lines 4-5, 36, 59, 183, 213, 655, 1071, 1104
* **Discrepancy Description**:
  * "It is changed where it stands" (59): "in place" is clearer. "Seam" is used without a definition.
  * "first-match list" and "first-true list" are both used (36).
  * The answers are cited as "7A." (5, 213), "answer 1, option b" (183) and "answer 6" (1104), but as "1a"-style elsewhere.
  * "showing a picture would change the story's state" (1071) is cryptic.
  * Line 655 commits to Chapter 1 content, which line 191 lists as a non-goal.
* **Rationale & Recommendation**: Use one form for answers, "1a" to "7a"; leave the exact quote at line 5 as written. Write "showing the cover would set the save's chapter". Write "Chapter 1's draft should write ...", or move that line to N6.

### N12. Sections cited by name are bold lead-ins, not headings - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 36, 252, 261, 585-586 (citations); 599, 614, 667, 675 (targets)
* **Discrepancy Description**: "Things", "Gates", "The data checker's part" and "The card" have no anchors but are cited as sections, including by row 4.9.
* **Rationale & Recommendation**: Make them H4 headings, or cite them as "Chapters hand over, Gates".

### N13. The schema file's parts are listed differently in three places - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 121-122, 175 (G12), 879-888
* **Discrepancy Description**: The table lists eight parts. The glossary leaves out `pages`. G12 leaves out pages and entries.
* **Rationale & Recommendation**: List the same eight parts in all three places, or refer to "the eight parts of 'The schema file'".

### N14. Kinds states something that depends on an optional phase - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Line 840
* **Discrepancy Description**: "CinderKing's file holds ... `sign`". But `sign` only arrives in phase 8's second part, which is the first thing to be cut (89).
* **Rationale & Recommendation**: Add "(`sign` from phase 8's second part)".

### N15. What is folded into the quest declaration in phase 3 is unclear - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 438-439, 468; row 3.1
* **Discrepancy Description**: The prose names four `STAGING` keys. Row 3.1 adds `kind` and `chapter`, which are marked "needed: yes" and are checked from phase 2 on.
* **Rationale & Recommendation**: Say where `kind` and `chapter` come from, and confirm that phase 2's declarations already carry them.

### N16. No mapping from the readiness and critic items to sections; no Additional Resources section - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 13-14, 1088-1108
* **Discrepancy Description**: The header claims the design answers readiness items 1-8 and critic findings 1-4, but nothing maps them to sections. The precedent design has an Additional Resources section; this one does not.
* **Rationale & Recommendation**: Add a short table mapping each item to the section that answers it. Optionally, add Additional Resources to match the precedent.

### N17. Wrong line citation for Tuxemon pagination - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Line 912
* **Discrepancy Description**: `text_formatter.py:67-89` covers placeholders, not pagination (`tuxemon.md:469-471`). `test_folder_maps_tmx.py` checks XML structure, not text fit.
* **Rationale & Recommendation**: Cite `paginate_translation` without line numbers, and narrow the claim about the content test.

### N18. Tuxemon behaviours expand at run time, not build time - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 81, 770-773; row 1213
* **Discrepancy Description**: Tuxemon expands behaviours when an event is checked (`tuxemon.md:290-292`). Expanding at build time is the study's advice (`tuxemon.md:624-626`), not Tuxemon's practice. Tuxemon's behaviours are also tiny compared with `searches` and `item-spots`. The rule "writes only entries a person could write by hand" is the design's own.
* **Rationale & Recommendation**: Write "macro expansion (Tuxemon), done at build time (the study's advice)". Label the hand-writable rule as the design's own.

### N19. Kinds: "an entry overrides its kind field by field" is not what Tuxemon does - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 823-824, 844, 856
* **Discrepancy Description**: Tuxemon's field-level `dict.update` is about one mod layering over another (`tuxemon.md:52`), not an instance overriding its kind. The near precedent is the NPC `template` (`tuxemon.md:95, 169-174`). Solarus breeds keep their stats in Lua, which `solarus.md:551` says not to copy. `$hero` has no citation; show-time placeholders (`tuxemon.md:470`) are close.
* **Rationale & Recommendation**: Cite NPC templates or "the map names the kind". Cite placeholders for `$hero`, or mark it "no pattern".

### N20. A better precedent exists for moving the setup - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 475-477
* **Discrepancy Description**: Solarus `24.dat` keeps placed things in the map file, but here the setup moves into the sheet. `tuxemon.md:654-656` ("Keep Tiled for geometry and named spots; write the logic in the story source and join them by name") matches the design better.
* **Rationale & Recommendation**: Cite that line. Keep Solarus only for "data, not code".

### N21. "A flag that is set once" is CinderKing's own property and nothing guards it - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 249, 522-523, 536
* **Discrepancy Description**: Both projects can clear flags: Tuxemon has `clear_variable`, and Solarus unsets a value with `nil`. Closing N3 as "this chapter or later" rests only on CinderKing having no clear-flag command today (`effects.js:8`).
* **Rationale & Recommendation**: Add a data-checker or schema rule that no command may clear a `begins` flag. Say the property is CinderKing's own.

### N22. Alternative F's Pokemon claim is too broad - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 1062-1063
* **Discrepancy Description**: `revisit.md:82-84` shows per-area state variables tested for equality, not a global "chapter at least N".
* **Rationale & Recommendation**: Narrow the claim to RPG Maker's variable page condition, which is also cited from memory.

### N23. RPG Maker is the only precedent for 2a and the one engine card, and it is cited from memory - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 530, 643-644, 1189
* **Discrepancy Description**: The reviewer's recollection, also from memory and not checked, is that MV's `Game_Event.prototype.findProperPageIndex` walks the pages from last to first. The design also applies the rule beyond event pages, to journal, lights, encounters and locks.
* **Rationale & Recommendation**: Check the claim against source before approval. Note where the design extends it.

### N24. The names-seam claim goes past the study - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 750-751
* **Discrepancy Description**: Tuxemon has no story compiler, and it hard-codes `self.mods = ["tuxemon"]` (`tuxemon.md:55-56`).
* **Rationale & Recommendation**: Cite only `mod.yaml`'s `starting_players` and `sprite`.

### N25. Phase 1's Solarus citation is loose - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Line 725
* **Discrepancy Description**: In Solarus, the id is the file path (`solarus.md:29, 48`). Here the ids are written in the drafts.
* **Rationale & Recommendation**: Reword it as "one index lists every id".

### N26. Kill-point and session wording repeated in the risks row - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 1008
* **Discrepancy Description**: "The count is 9.0 sessions against 7" uses "box" in the budget sense, in the same section as the talk-box rows.
* **Rationale & Recommendation**: Fix this together with M9, using "time box".

### N27. Claims the studies do support (for the record, no change needed) - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Various
* **Discrepancy Description**: The design reviewer confirmed these claims against the studies:
  * Solarus: "the folder is the game" (`QuestFiles.cpp:303-330`), `b905` at `87.lua:38`, the `EntityData.cpp:113-128` schema table, and the testing quest with `AddTests.cmake:59`.
  * Tuxemon: the validator's `has.*` checks, missions as data rows with steps, `create_npc` gated by a flag (object 158), and the blocking sign (object 134).
  * `mod.yaml` naming the player.
  * Flags read but never set, as the gap the `begins` check closes.
* **Rationale & Recommendation**: Keep these citations as they are.
