# The compiler for any game: consolidated review (1 Dec 2026)

Target: `docs/designs/compiler-any-game/design.md`, Draft 3 (1359 lines). The FeatureRange is lines 1-1111 and the DetailedRange is lines 1112-1359.
Mode: consolidated, all five stages. Every reviewer started with no memory of the session. Background given to all reviewers: `docs/designs/engine-rework/north-star/{solarus,tuxemon,revisit}.md`.

| Stage | Reviewers | Report | Verdict |
|---|---|---|---|
| 5 Zoom out | zoom-out (A, B) | [zoom_out_report.md](zoom_out_report.md) | Changes needed: 9.0 sessions against a 7-session time box (1 Blocker) |
| 6 Comprehension | comprehension (A, B) | [comprehension_report.md](comprehension_report.md) | Not re-implementable as written (2 Blockers) |
| 7 Critics | design, structure, style | [critic_report.md](critic_report.md) | No Blockers; terms and pattern claims weak (19 Majors) |
| 8 Zoom out again | zoom-out | [intermediate_zoom_out_report.md](intermediate_zoom_out_report.md) | Rework the scope: answer the findings by cutting, not by adding spec |
| 9 Readiness | readiness, codebase, style | [implementation_readiness_report.md](implementation_readiness_report.md) | Not ready (3 Blockers; phases 0-3 close, phases 4-8 open) |

**Facts verified outside the reviewers:**
- **RPG Maker's page rule.** The rule "when several pages' conditions hold, the highest-numbered page is used" is confirmed by the official RPG Maker MZ/MV help (rpgmakerofficial.com, `MZ_help-en/01_09_03.html`). Answer 2a's precedent therefore holds, and the "(from memory)" mark at line 20 can be replaced by that citation. Critic N23 is closed.
- **Round name V2LF.** It is already taken (`sprints/queue.json:1175`), so Readiness B1 stands.
- **Flags and quests in `_mergePacks`.** `game-v2/core/content.js:146-153` skips a repeated flag and does not throw, so Comprehension M11 is answered. `content.js:185-190` throws when a `quests` key is already in an earlier pack, which confirms the mechanism behind M9 below.

**Counts after deduplication:** 6 Blockers (4 that hold under any scope, 2 that exist only under Draft 3's full scope), 25 Majors (19 that hold, 6 that go away if the scope is cut), 14 Nits.

## The one decision that changes everything

Draft 3 counts **9.0 sessions against a 7-session time box**. After both named fall-offs it still counts 8.0, and line 91 says the kill point "will probably be reached".

The two zoom-out passes (stages 5 and 8) show that much of what the other reviewers ask to be specified belongs to features that sit off Chapter 1's path. About 27 of the 76 raw Blockers and Majors attack those features. They are:

- the manifest and `- was:`;
- the general `searches` and `item-spots` readers, and the event-type table;
- `emptied:`, `takes` and `free`;
- the schema's `entries`, `pack` and `files` parts, and the engine half of `lift.schema`;
- the `pages.<ch>.json` side file;
- S2 and the `sign` kind;
- the fixture game;
- the browser takeover checks.

Stage 8 proposes a **smaller scope of about 6.25 sessions**. Phase 7, the page fit, becomes a 0.5 stretch, and the phases are renumbered in build order. That scope keeps every author answer, 1a to 7a, and G5 to G12, but it narrows the measures of G6, G7, G10, G11 and G12. Chapter 1's needs would end at 3.75 sessions instead of 4.75.

**What the smaller scope gives up:**
- reusable readers for searches and item spots;
- catching a removed id in a chapter that no save holds yet;
- a proof that the hand-over works on a second game (S2);
- an engine that reads `schema.json` itself;
- the full per-entry schema.

Each of these goes to Future Improvements with the trigger that brings it back.

**The author decides:** cut to the smaller scope, keep Draft 3 and accept the cost of all the spec below, or raise the time box. See Decision 1.

## Decisions for the author

These are choices only the author can make. Everything else in this report is editing work (see "Editing work" below).

1. **How big should Half 2 be?**
   - (a) Cut to the stage-8 scope, about 6.25 sessions plus a 0.5 stretch. These items go:
     - the manifest, `ids.py`, `mint` and `- was:`;
     - the phase 5 generalisation;
     - `emptied:`, `takes` and `free`;
     - the schema's `entries`, `pack` and `files` parts, and the engine half of `lift.schema`;
     - the fixture game;
     - S2 and `sign`, removed from Half 2 entirely;
     - the browser takeover checks.
   - (b) Keep Draft 3's scope and add all the spec, which is about a session of design work on top of 9.0.
   - (c) Raise the time box openly.

   *Recommendation: (a).* Each cut can be vetoed one at a time.
2. **Plan to 6 or to 7 sessions, and amend the record?** The record (`docs/design-records/engine-rework.md:29-30`) puts Half 1's kill point at the end of session 4. If Half 1 runs to that point, Half 2 has 6 sessions. The record also says "engine done" means every goal's measure passes, and Draft 3 already breaks G6's S2 clause.
   - (a) Plan to about 6, and add one amendment to the record that accepts the narrowed goal measures.
   - (b) Plan to 7 and accept the risk.

   *Recommendation: (a).*
3. **A renamed id in an old save: what happens?** `- was:` lets the compile pass, but nothing rewrites the kept saves, so a renamed reply or keepsake is silently lost from saves.
   - (a) Drop `- was:`. The compile stops on a lost id and the author decides each case.
   - (b) Build a real save upgrader in `store.js` later, on a card, as Tuxemon does.
   - (c) Keep it as it is and say plainly that renames are not carried into saves.

   *Recommendation: (a) now, with (b) as a Future Improvement.*
4. **The talk-box check once phase 7 falls off.** Without phase 7, the old Python model (22/29 columns) stays a hard error. Chapter 1's lines are written for the engine's box (28/37), so lines that fit the game would be refused.
   - (a) Turn the old model's failures into report warnings in row 2.5, and make phase 7 a stretch item.
   - (b) Keep phase 7 in the plan.
   - (c) Keep the hard error.

   *Recommendation: (a).*
5. **Answer 1a (a flag name as `begins`) departs from both studies.** Both studies ask for a declared progress value, not a flag name.
   - (a) Keep 1a, and record the departure and its reason: one card instead of three, and the Prologue already sets the flag.
   - (b) Reopen 1a.

   The reviewers disagree here (see D1). *Recommendation: (a).* Revisit Q1 already offered the story number with its cost.
6. **Where quest declarations live.**
   - (a) Keep Q9, so each quest is declared in the sheet of the chapter where it starts. Add the rule "a pack's `quests` holds only its own sheet's quests".
   - (b) Use one `story/quests.json` per game, the Tuxemon table. This removes the read of every sheet, the stop for a quest declared in two sheets, and the question of which sheet owns a quest.

   *Recommendation: (b).* It is the copied pattern and the simpler design. (a) is acceptable if the author prefers to keep Q9.
7. **Closing an exit in a later chapter (N4).**
   - (a) A blocking thing on the cell, labelled as an interim workaround.
   - (b) A condition on the exit, the Tuxemon gate 2 and Solarus doors pattern, which needs engine work.

   *Recommendation: (a) now, labelled. Put (b) in Future Improvements.*

## Blockers

### Blockers that hold under any scope

| # | Blocker | Sources |
|---|---|---|
| B1 | **The plan does not fit the time box.** It counts 9.0 against 7, or 6 if Half 1 overruns. With both fall-offs it is 8.0. The kill point is stated two ways (line 89 against line 1008), and the Risks row treats reaching it as the expected outcome. Fix through Decisions 1 and 2. Then state the kill point once, and rewrite the Risks row as a safety margin. | zoom 1; z2 IZ-1, IZ-5; comp M18; crit M9 |
| B2 | **How the stub Chapter 1 is compiled is not given.** The sources disagree: row 3.7, the fixture's `game.json` in row 4.4, and "a scratch copy" in row 4.10. The chapter id, the layout, the command and the helper are missing. Phase 3's `chapter.none` and `chapter.stub` break once row 4.2 requires chapters to be listed. Proposed shape: root is a scratch copy of `story/` plus the stub's files; content is a scratch copy of `game-v2/` whose `game.json` gains `C1` with `begins`; chapter id `C1`; one `compile.py` line; one helper in `tools/story/tests/helpers.py`. | comp B2, M21; ready M3, M4 |
| B3 | **The suite wiring breaks `node tests/run.mjs --v2`.** The new `lift.*` ids are never added to `tests/v2-status.json`, and `run.mjs:85-87` refuses to run with an unknown id. `tests/expected-failures.json` is ignored under `--v2` (`run.mjs:128`). `chapters.takeover` lacks the `lift.` prefix that `run.mjs:71` requires. Each row must register its ids, as row 0.3 does. Under the smaller scope there are fewer ids, and the expected-failure entry goes away (see E2). | ready B2, B3 |
| B4 | **Round name V2LF is taken** (`sprints/queue.json:1175`, verified; V2LF2 is at `:1203`). Pick a free round, check both `queue.json` and `sprints/ready/`, and use it everywhere: lines 679, 1200 and 1323. | ready B1 |

### Blockers that exist only under Draft 3's full scope

| # | Blocker | Sources |
|---|---|---|
| E1 | **The JSON key `kind` means two things in one setup entry.** It names the draft kind in phase 5's `drafts` and the thing kind in 8b's `"kind": "sign"`. This disappears if the `drafts` list and `sign` are cut. Otherwise rename one key. | comp B1 |
| E2 | **The browser takeover checks depend on an expected-failure entry the v2 suite ignores, and observe things `hook.js` does not expose** (the hint arrow, the light). Stage 8 cuts `chapters.quiet`, `chapters.takeover` and row 4.11, because step 927 and the Python mark tests already prove the hand-over. Otherwise use `suite.wait` or a `waiting` status, and plan hook additions as engine cards. | ready B2, M6; z2 IZ-4 |

## Majors

### Majors that hold under any scope

| # | Item | Sources |
|---|---|---|
| M1 | **The setup (`staging`) has no key list.** Add a table of the top-level keys, with type, meaning and the reader that uses each, and state that an unknown key is an error. Give `Ref`'s signature with one example. "Setup" is also used for the Python `STAGING`; write `STAGING` where the Python dict is meant. | comp M1; crit M14 |
| M2 | **The JSON shape of `schema.json` is not given.** Add a skeleton with one entry per kept part, and say whether `scene` is a verb. Row 6.3 must not delete `ABILITIES` and `FACINGS` (`data-check.mjs:40-41`). List the same parts in the glossary, in G12 and in the table. | comp M2; ready M11, M16; crit N13 |
| M3 | **The mark's scope is stated several ways.** The table at lines 574-589 must be the one definition, and D7, rule 3, line 672 and line 1009 should point to it. Define "already names the flag": the bare flag is the whole condition, or a top-level member of an all-of list. `not:<flag>` still gets the mark. The data checker uses the same rule. | crit M11; comp M9 |
| M4 | **Hand-over details are open.** Where `Sources.earlier` loads from: the committed packs under `--content`, and a missing pack stops the compile. Whether D11 compares spot names or resolved cells: cells. D11 also departs from the Tuxemon two-signs case, because of `actors.js:232-236`; say so. Duplicate flags are already fine (verified). | comp M10, M11, M12; crit M4, M13 |
| M5 | **Dependence on Half 1 is stated three ways.** Lines 1019 and 1191 say "none", but rows 0.2, 0.3, 4.9 and 4.10 edit Half 1's files, and `lift.chapters` waits for `tools/build.mjs`. For each phase, say what it reads or edits from Half 1 and what it waits for. | comp M22; crit M17; ready M2 |
| M6 | **The final `--emit` behaviour, and the byte gate before phase 2.** Today the default is `phaser` (`compile.py:721`). State the final command line. Row 0.1 runs `--emit engine` as a subprocess and waits while the old build is missing. Reviewers disagree about keeping `--emit engine` as an accepted no-op (see D4). | ready M1; zoom 12 |
| M7 | **Phase 4 and the card are not ordered, and the card's contents do not follow the card format.** Split into 4a (compiler rows, ended by the byte gate) and 4b (queue the card; on landing, apply the step-868 patch and any wait removal in one commit). List the card's files as `sprints/cards/v2-save-key/` has them, and give the queue entry in full. The stub pack for the `saves` check is the compiled one, copied into `assets/`. Cite anchors rather than line numbers, since they move by +2 after V2NS. | ready M7, M15, N1; z2 IZ-4 |
| M8 | **The quest declaration's fields are inconsistent.** It is unclear where `kind` and `chapter` come from in phases 2 and 3, and how a quest's `chapter` (`1`) relates to pack ids (`C1`). D4 says `pellas-knight` needs a `free` step, but the step table says it has no steps. Recommended answers: steps none, and `free` cut. Say whether `reward.gold` is ignored when `pays_gold` is false. Say how a quest's start is expressed. | comp M6, M7, M8, N14, N15; crit N15; z2 IZ-7 |
| M9 | **Missed until stage 8: where the record of a quest that spans two chapters lives.** `the-restless-crypt` is in `P.json`, which the byte gate freezes. If C1 writes its record again, row 4.3 stops the compile, or the load throws (`content.js:185-190`, verified). Add the rule "a pack's `quests` holds only its own sheet's quests", and make `chapter.cross` load P and the stub together. This disappears under Decision 6 (b). | z2 IZ-2 |
| M10 | **The old fit model becomes a hard error on Chapter 1 if phase 7 falls off** (see Decision 4). The two zoom-out passes disagree about whether that fall-off is harmless (see D2). | z2 IZ-3; zoom 1 |
| M11 | **Several pattern claims are wrong or missing.** The claim at lines 22-23 does not hold. 1a departs from both studies (Decision 5). The automatic mark is the design's own, or a build-time macro after `expand_behavior`. N4's proven pattern is option b (Decision 7). Q9 has no precedent (Decision 6). About a dozen mechanisms have no label. Under the smaller scope only these still need a label: the `begins` stops, `$hero`, D11 and the loot entry shape. The RPG Maker rule is now confirmed. | crit M1, M2, M3, M7, M8 |
| M12 | **Terms collide.** Each needs one meaning: "box" (write "time box" and "talk box"), "gate" (write "byte gate" for the test), "kind", "mark", "flags" (command-line options against story flags), and ids shared with other documents (N3, D7, D6, Alternative F: qualify them as "Draft 2's D7" or "Half 1's N3"). | crit M9, M10, M12, N1, N2; comp N1, N2; ready N11 |
| M13 | **Terms are undefined or borrowed without a pointer.** Among them: merge 2, V2NS and its folder, round, the card queue, `lift.*`, Qwen, hybrid rule, Pieces, landed, quoting (`quotable`, `kept`, `new`), `--books`, `srd`, `cols_wide`. Plan-row terms such as "the long-page check" against the page limit, `DELETE`, "the old box harness", `Ref` as Python data, DOORS.md and "Nobody home." also need defining (see M18). | crit M15; comp M13, M19, N5; ready M19, N12 |
| M14 | **The document's order and maps.** "Changed from Draft 2" comes before the glossary and the Overview; move it after Decisions. There is no map from R1-R8 and the critic items to sections. The "Why" legend leaves out Q and D. The open choice of how `lift.schema` reaches `buildHandlers` sits in the Technical Plan instead of Open Questions. | crit M16, M18, N16; comp M17; ready M18 |
| M15 | **`chapter.content` contradicts the fixed schema path.** Exempt `game-v2/core/schema.json`, or check only `game-v2/data/` and `game-v2/assets/`. | comp M20; ready M5 |
| M16 | **The data checker's `begins` rules and their tests do not match, and are partly built twice.** "Four checks" against five tests; no test for "no two packs name the same flag"; `.unset` covers two conditions; the row name is not given. Keep in the data checker only the checks across packs ("only later packs have `begins`"; "an earlier pack sets it"), each with its own test. The per-entry checks stay in the compiler, since no later pack is edited by hand. | ready M8; zoom 10; comp N11 |
| M17 | **The first-true list would be written in four places** (`FIRST_TRUE`, the mark function, the data checker, step 927). Reviewers disagree on whether this matters (see D3). Minimum fix: one sentence saying the compiler marks every list that has a `when` and does not read the set. | zoom 4; z2 |
| M18 | **The doors are not explained.** Row 3.6 (DOORS.md, "Nobody home.") has no basis in the Technical Plan. `begins.key`'s `*` is undefined. A door that opens onto an empty room is left to "the chapter's author", which names no actor and has no check behind it. Add a Doors paragraph and a PROVENANCE row, name the key, and add a Risks row naming Claude as the sheet writer. | crit M19; ready M20, M21; comp M13 |
| M19 | **The engine lists in `lift.schema` are checked by reading JavaScript source as text, and how the test reaches `buildHandlers` is undecided.** Under the smaller scope, defer the engine half and use a Python test meanwhile. Otherwise add small engine exports, or record the text reading as a known weak point. The reviewers differ on whether the engine should import `schema.json` now (see D5). | zoom 7; crit M6, M18; ready M12 |

### Majors that go away if the scope is cut (Decision 1 (a))

| # | Item | Sources |
|---|---|---|
| S1 | **The manifest and `- was:`.** The manifest is an index the pack already holds. `- was:` borrows the name of Tuxemon's migrations but migrates no save. Many rules are open: kinds, `file` and `section`, the first manifest, installing it, the `ids.py` CLI, the `- id:` form. The committed manifest under `game-v2/data/` also breaks WHERE.md. | zoom 5; comp M3, M4; crit M5; ready M9 |
| S2 | **The phase 5 generalisation.** `searches` and `item-spots` become draft kinds with one user each. The event-type table is hard to follow. `long_ok` still matches entries by their words. `searches.prefix` contradicts the flag naming rule. | zoom 2, 11; comp M15; ready M17 |
| S3 | **`emptied:`, `takes` and `free`.** These add new grammar with no pattern. The effect of `emptied:` is unspecified, and `takes` is not in the step table. | zoom 8; comp M5, M16; ready M10; z2 IZ-7 |
| S4 | **The fixture game, S2 and `sign`.** These are four fixtures where the sample game and the stub suffice, and the hand-over is proven twice. Row 8.11 names no files, `sample.play2` asserts a sound nothing can observe, and `sign` is stated as present at line 840. | zoom 3; ready M14, M22; crit N14 |
| S5 | **The schema's `entries` part.** It is a second copy of `validate`, and it is not known whether the field sets fit it without losing a check (lines 1343-1344). | zoom 6 |
| S6 | **Phase 7's `pages.<ch>.json` side file.** There is no contract for it, its rows are in the wrong order, and it can drift from the pack. If phase 7 is built as a stretch, `lift.fit` walks the compiled pack instead. | zoom 9; comp M14; ready M13 |

## Nits

| # | Nit | Sources |
|---|---|---|
| N1 | Phases are out of number order. Renumber in build order, and D14 and the note at line 71 can go. | zoom 13; crit N7 |
| N2 | Too much code-level detail. Move the read table, the step-927 check list and the test matrix to an appendix or the card folder. | zoom 14; z2 IZ-8 |
| N3 | Leftover options: `mint --write`; save-chapter rule 7; maps read from `<root>/tools/maps/places/` against "the folder is the game". | zoom 12 |
| N4 | Wrong counts: "five places" lists six rows (line 412); "five first-true lists" should be six. Unit-test count: 115 run, 3 skipped. | comp N3; crit N5; ready N4, N14 |
| N5 | The gate command path does not resolve from `tools/story/tests/` (line 1316). | comp N10; ready N3 |
| N6 | One test has two names (`story.play.P` / `play.P`); "one row per press"; `CK96A_BUILD` is described two ways. | comp N12, N13, N19 |
| N7 | Small undefined points: `chapter-2` and `chapter:<id>` conditions; the `--out` default; `.` in ids; stage numbers from 0 or 1; kinds wording; the chapter-to-script rule; blanking Python comments from Node; the folder of `PROLOGUE-SCRIPT-proof.md`; `items.<ch>.json`. | comp N4, N6-N9, N16-N18, N20; ready N6 |
| N8 | Row 4.3 should say "any list entry with an `id`" (`patches` carry ids). | ready N2 |
| N9 | Phase 2 leftovers: `conds.feature`, its docstring, and the `--owned` path. Row 3.4 is overloaded, and `dev/book-pics` is outside the definition of a game folder. All seven `- rowan:` lines are in `TALKS.md`. | ready N5, N7, N8 |
| N10 | Gate after every commit, not every row. The gate scene is "kept" here and "gone" earlier. The PROVENANCE "Why" values are inconsistent. | ready N9, N10, N13 |
| N11 | Citation fixes: Tuxemon pagination lines; behaviours expand at run time; NPC templates rather than mod `dict.update`; a better precedent for moving the setup; the Pokemon claim is too broad; the names-seam claim goes past the study; the Solarus id claim. Replace RPG Maker's "(from memory)" with the official help (verified). | crit N17-N20, N22-N25 |
| N12 | "A flag set once" is CinderKing's own property. Add a rule that nothing clears a `begins` flag. | crit N21 |
| N13 | Wording: "(run)" used before it is defined; dense paragraph at 591-597; vague "a few seconds"; answer citation forms; bold lead-ins cited as sections; the glossary repeats "game folder"; the "Done" line ignores the kill point. | crit N3, N4, N6, N8-N12, N26; ready N15 |
| N14 | `--emit engine` accepted and ignored. The reviewers disagree on whether to keep it (see D4). | zoom 12; z2 |

## Where reviewers disagree

| # | Point | One side | Other side | Synthesis |
|---|---|---|---|---|
| D1 | Ask the author again about 1a | Critic M1: yes, with the departure from both studies stated | z2: no, Revisit Q1 already offered the story number with its cost | Put to the author as Decision 5, with "record only" recommended |
| D2 | Is dropping phase 7 harmless? | zoom 1: yes, the old model is only stricter | z2 IZ-3: no, it refuses Chapter 1 lines that fit the engine's box | z2 is right on the effect. Decision 4 |
| D3 | First-true list in four places | zoom 4 (pass A only): a fifth copy; add a schema attribute | z2: overstated; the compiler marks every `when` list and never needs the set; a schema attribute would tie phase 4 to phase 6 | One sentence of explanation (M17). No schema attribute |
| D4 | `--emit engine` as an accepted no-op | zoom 12: remove it or make it an error | z2: keep it, since today's default is `phaser` and callers pass it | Keep it, and record the reason (N14) |
| D5 | Engine imports `schema.json` | Critic M6: do it now, as a lookup, not start-up validation | z2: right end state, but engine card work outside the time box; defer | Defer under Decision 1 (a) |
| D6 | What replaces the fixture game | zoom 3: the sample game only | z2: the sample game and `game-v2/data` | Both (z2) |
| D7 | Full setup schema | Comprehension M1: a full schema per key | z2: a table of the top-level keys is enough; the comparison test guards the move | Key table (M1) |
| D8 | Browser observations the hook lacks | Readiness M6, M14: plan hook cards | z2: cut the observations; the data-level tests cover them | Cut (E2) under Decision 1 (a) |

## Editing work (after the decisions)

Under Decision 1 (a):
1. Rewrite the phase table and the Detailed Plan to the stage-8 scope, in build order.
2. Move every cut item to Future Improvements, each with its trigger.
3. Rewrite the goal measures (Decision 2).
4. Fix B1-B4 and M1-M19.
5. Drop E1, E2 and S1-S6.
6. Take the Nits as convenient. N1 and N2 come free with the rewrite.

Under Decision 1 (b), all of B1-B4, E1-E2, M1-M19 and S1-S6 must be fixed.

## Recommended next step

1. The author answers Decisions 1-7. Decision 1 is the one that matters, and the others are mostly one line each.
2. Revise `design.md` to Draft 4 as described in "Editing work".
3. Re-run stages 7 and 9 once on Draft 4. Each stage allows one re-review.

## Traceability

Source codes: zoom = stage 5 (`zoom_out_report.md`, finding numbers); comp = stage 6 (`comprehension_report.md`, B/M/N ids); crit = stage 7 (`critic_report.md`, M/N ids); z2 = stage 8 (`intermediate_zoom_out_report.md`, IZ ids); ready = stage 9 (`implementation_readiness_report.md`, B/M/N ids).

| Consolidated | Raw findings |
|---|---|
| B1 | zoom 1; z2 IZ-1, IZ-5; comp M18; crit M9, N26 |
| B2 | comp B2, M21; ready M3, M4 |
| B3 | ready B2 (id prefix part), B3 |
| B4 | ready B1 |
| E1 | comp B1 |
| E2 | ready B2 (expected-failure part), M6; z2 IZ-4 |
| M1 | comp M1; crit M14 |
| M2 | comp M2; ready M11, M16; crit N13 |
| M3 | crit M11; comp M9 |
| M4 | comp M10, M11, M12; crit M4, M13 |
| M5 | comp M22; crit M17; ready M2 |
| M6 | ready M1; zoom 12 (part) |
| M7 | ready M7, M15, N1; z2 IZ-4 (part) |
| M8 | comp M6, M7, M8, N14, N15; crit N15; z2 IZ-7 |
| M9 | z2 IZ-2 (related: z2 IZ-6) |
| M10 | z2 IZ-3; zoom 1 (part) |
| M11 | crit M1, M2, M3, M7, M8 |
| M12 | crit M9, M10, M12, N1, N2; comp N1, N2; ready N11 |
| M13 | crit M15; comp M13, M19, N5; ready M19, N12 |
| M14 | crit M16, M18, N16; comp M17; ready M18 |
| M15 | comp M20; ready M5 |
| M16 | ready M8; zoom 10; comp N11 |
| M17 | zoom 4 |
| M18 | crit M19; ready M20, M21; comp M13 (doors part), N21 |
| M19 | zoom 7; crit M6, M18; ready M12 |
| S1 | zoom 5; comp M3, M4; crit M5; ready M9 |
| S2 | zoom 2, 11; comp M15; ready M17 |
| S3 | zoom 8; comp M5, M16; ready M10; z2 IZ-7 (part) |
| S4 | zoom 3; ready M14, M22; crit N14 |
| S5 | zoom 6 |
| S6 | zoom 9; comp M14; ready M13 |
| N1 | zoom 13; crit N7 |
| N2 | zoom 14; z2 IZ-8 |
| N3 | zoom 12 (part) |
| N4 | comp N3; crit N5; ready N4, N14 |
| N5 | comp N10; ready N3 |
| N6 | comp N12, N13, N19 |
| N7 | comp N4, N6, N7, N8, N9, N16, N17, N18, N20; ready N6 |
| N8 | ready N2 |
| N9 | ready N5, N7, N8 |
| N10 | ready N9, N10, N13 |
| N11 | crit N17, N18, N19, N20, N22, N23, N24, N25 |
| N12 | crit N21 |
| N13 | crit N3, N4, N6, N8, N9, N10, N11, N12, N26; ready N15 |
| N14 | zoom 12 (part); z2 (disagreement list) |
| — (for the record) | crit N27 (confirmed claims, no change) |
| — (folded into Decision 6) | z2 IZ-6 |
