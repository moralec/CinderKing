# Stage 7: Critic review (design, structure, style) on FeatureRange 1-446

Three reviewers in parallel, fresh contexts. Standard for design and structure: feature-spec-standard.md.

## Design (egm-design)

1. **Blocker** (277-283). Person entities break with a second chapter: `places` is a flat list by `who` with no id (story.js:110-133); `_mergePacks` joins id-less lists (content.js:154-163), but an entity `orwyn` in Chapter 1 would throw "already in an earlier pack" (content.js:159). Gates, locks, lights, encounters, herds have no ids today. "First true entry" runs across records (story.js:153-168), so order between entities and packs matters. **Fix:** entity merge rule (a later pack extends an entity, e.g. appends stands; or per-chapter person entities with derived ids); id-minting for id-less records; compiler rejects collisions; line 283 becomes "the merged list keeps today's order across records and packs; the by-map index keeps it."
2. **Blocker** (306-332 vs walk.js:446-524). One `step` moment cannot reproduce walk order: door, exit gate (also supplies `to`, :457-462), door beside wall, block gate, occupant, the step, then the encounter roll; `fought` stops running-on (:530). No rule for several parts on one cell, whether "blocked" stops others, listener order; same gap for `act` with look + loot. **Fix:** split into `before-step` (veto) and `after-step` (script; reports a fight); pack-order listeners, first non-empty wins, fixed part order per kind; say whether exits and `to` stay outside the gate part; a guard comparing handler order per step on frozen vs rework.
3. **Major** (89-90, 306-316). esbuild IIFE bundle (package.json:7) cannot load a part named only in data; a code registry line is needed. `show` has no draw layer (patch = ground art, light = overlay, herd = actors, sprite = spot), so the first new drawing part edits map.js/gfx. **Fix:** name the registry (e.g. `systems/parts/index.js`); goal = "one file + one registry line + one word-list line"; typed `show` return `{layer, image, at, solid}`; say where part runtime state lives.
4. **Major** (281-282, 421). Saves also hold `seen.firsts` keyed `person:<id>`/`thing:<id>` (walk.js:112-118) and `xp_first` is keyed by person/thing; kinds could re-pay first-time XP. **Fix:** `xp_first` category per kind (default thing, built-in person); list `seen.firsts` among save-held keys; kept-save check: A on a seen entity gives no XP.
5. **Major** (54-55, 189-212). How a second game is chosen is unspecified (content.js:28, :271; ship copies fixed folders; bundle global `CinderKing`). **Fix:** a data root at build/serve time; loader uses `root + 'game.json'`; ship/serve take a game folder; generic global name; sample game location consistent with WHERE.md.
6. **Major** (82-83, 216, 360). Boundary check fails day one (built-in kind names, short ids, SRD names) and the hand table already misses hook.js:239, the bundle global and index-bundle.html. **Fix:** matching rule (string literals, min length, comments ignored), allow-list for engine vocabulary, scanned dirs; the check, not the table, is the record.
7. **Major** (80-81, 351-364). Baselines "from the frozen version" need tools that don't exist there (no tests/saves/, no fixture), herd-stilling needs code, N6 forbids frozen changes; no common form for comparing old-shape and entity data. **Fix:** capture baselines on the rework branch's first commit (identical to frozen) via a test-only hook reporting what is drawn and blocked per map; name checkpoints and saves; herd-still switch in that commit.
8. **Major** (379-412). Cheaper alternatives missing: (a) kinds as a compiler macro, pack shape unchanged; (b) a registry of lookups without merging lists; (c) names out alone. E rejected only by quote. B rejected for rewriting walk.js, yet this design moves ~200 of its 567 lines. **Fix:** add (a)-(c) with why each falls short; justify why thinning is safer than B, or admit similar risk.
9. **Major** (68-76, 416-425). No risks section. Missing: all game work stops (N8) with no time box or kill criterion; riskiest thinning cards go to the local model (approved design limits cards to one or two files); 69 stand-in tests may be retired losing coverage; spots/zones moved into Tiled files may be overwritten by the map machine; "kind" clashes with animals.json `kinds`. **Fix:** Risks table with time box, card-size cap, no retirement without named replacement coverage, rebuilt-map check, rename (e.g. `breeds`).
10. **Major** (194-198). CUJ 5 contradicts N6. **Fix:** delete or rewrite as "noted in feedback/, fixed on the rework branch".
11. **Major** (263, 289-301). `doors` (P.json:4127) and `shelves` not placed; lock depends on doors (story.js:222-238); patches refer to another entity by block name (emit_engine.py:150). **Fix:** list every remaining pack key as stays/moves; an id-reference field checked by the data checker.
12. **Nit** (3-12). Stale status/how-made note.
13. **Nit** (341-349). content.js:229 hard-checks version `=== 1`; say compiler and loader switch in one card and the branch is playable at every phase boundary.
14. **Nit** (418-420). Cite DESIGN.md §7.5 for the 1 MB budget; measure P.json before/after.

Verdict: not ready. Direction sound; entity model breaks at the second chapter and step/act dispatch is unspecified; both headline goals depend on missing pieces (registry + draw layers, game-folder selection).

## Structure (egm-structural)

1. **Major**. No Risks and Mitigations section; risks are scattered (68-76, 154-162, 351-364, 422) and several unstated (two code paths during the adapter, retired stand-in tests, moment timing, card size for the local model, flaky pixel screenshots). Predecessor has a table (systems-before-ch1:254-266). **Fix:** add a Risk / Handling / Caught-by table after Alternatives.
2. **Major** (194-198). CUJ 5 contradicts N6.
3. **Major** (109-152; echoes 4, 10-12, 103-104, 124-126). Open Questions keeps superseded assumptions beside the answers; N4's assumption (merge into engine-v2) contradicts its answer (main). **Fix:** replace with "## Decisions (the author, 30 Nov)", one line each; update status; "(decision N1/N3)" in Non-Goals.
4. **Nit** (414-446). Additional Resources and Future Improvements are H3 under NFRs and sit before the plan; uneven horizontal rules. **Fix:** promote to H2, move to the end.
5. **Nit** (410-412). Alternative E lacks pros/cons.
6. **Nit** (261-284, 318-332). Missing alternative: entities as Tiled objects; no alternative to announced moments (one dispatcher).
7. **Nit** (41, 135, 150, 423, 433-434). Unresolvable references: memory cards-same-file, the hybrid rule, Phase 3 before definition, unlinked pick numbers, "answer 1" means brainstorm's.
8. **Nit** (34-62). Inconsistent path roots. **Fix:** state paths are relative to game-v2/ unless top-level; write systems/ paths in full.
9. **Nit** (358). "Every save in the folder": name `tests/saves/` (new).

Verdict: revise. Main gaps: no Risks section, unreconciled Open Questions.

## Style (egm-style)

1. **Blocker** (4, 10-11, 109-137, 124-125, 194-198, 369). Status and body out of date and self-contradictory (see structure 3, design 10). **Fix:** status "Draft. N1-N8 answered 30 Nov. Branches cut 30 Nov. No engine code changed."; fold answers in; fix CUJ 5.
2. **Major** (22-26 vs 64-66). "Those four things" vs five listed changes.
3. **Major** (28, 146, 373, 408). "When the author is happy" and "better code" vague. **Fix:** "merge once every Goals measure passes and the author says go."
4. **Major** (throughout). Overloaded words: "line" (speech / code / boundary), "words" (vocab file / story text), "thing" (the list / any object), `enter` (moment / trigger). **Fix:** speech/line/boundary; "names file" vs words; "object" in the glossary; note the two `enter`s.
5. **Major**. Undefined project terms (card, cards-same-file, pick N, Piece N, engine rule 5, hybrid rule, Qwen vs "the local model", A, the handheld, first true entry). **Fix:** glossary entries; one name for the model.
6. **Major** (58-62, 121-123, 274-280, 336-339, 418-420). Sentences over 40 words. **Fix:** one fact per sentence.
7. **Major** (91). "One press per press" not checkable. **Fix:** "each button press acts exactly once, checked on the device."
8. **Major** (22, 24). "The engine is close", "a clean edge" vague. **Fix:** "Most of the engine is already game-neutral. Four things are missing"; "a checked boundary".
9-17. **Nits**: unsupported judgements (391, 406, 420); "worked out (again)" → "rebuilt"; line 26 "one project with" → "includes the pack refactor"; 89-90 agreement; 63 "we"; 135 subject; 171 phrasing; 312 frame return; 410-412 Alternative E.

Verdict: fix 1-3 before review, then 4-8.
