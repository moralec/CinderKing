# Stage 9: Implementation readiness (DetailedRange 447-558)

Three reviewers in parallel, fresh contexts: egm-implementation-readiness, egm-codebase-details (standard: implementation-readiness-standard.md), egm-style.

## Readiness (egm-implementation-readiness)

1. **Blocker** (493-504). Phase 3 builds an adapter and 11 parts on an entity shape labelled "a sketch": per-kind fields, the `world` argument, `show` return, how walk/map combine answers, priority on a cell (gate+lock+fight on step; person vs thing vs counter on act, walk.js:225-266). **Fix:** appendix with per-kind JSON schemas, the `world` object, return types, a priority order.
2. **Blocker** (498-499, goal 89). No way for the engine to find a part file (esbuild bundles static imports only); patch.js is followed by walk/map edits, contradicting the goal. **Fix:** a dispatcher card first (`systems/parts/index.js`, static name→module map); goal = "one file + one registry line", or generate index.js from vocab.json.
3. **Blocker** (521-522). STAGING (emit_engine.py from :68) holds far more than placement (quests, spans, events, defeats, pays_gold, title, start, many draft readers) and the row conflicts with approved Piece 3 (key by key, byte-identical, depends on unlanded Piece 2). **Fix:** 5a = Piece 3 as approved (state Piece 2 in/waived); 5b = convert placement keys with a STAGING-key→kind table; list keys that stay sheet data.
4. **Major** (520, 346). Three vocab paths; no engine reading of it. **Fix:** one path; change load_vocab; one card that rejects unknown moments/parts.
5. **Major** (506-514). Phase order: Phase 4 checks need vocab (Phase 5) and on-disk entities (Phase 5); adapter kind per v1 list unstated. **Fix:** create vocab.json in Phase 2/3; state adapter kinds; Phase 4 checks run on the sample game until Phase 5.
6. **Major** (510-513). core.json first changes `_mergePacks` scalars, `chapters` (content.js:77), `_checkVersion`. **Fix:** core.json = `{pack:1, kinds}` only; its packs[] entry; whether `chapters` skips it.
7. **Major** (458-461). Guards unspecified (snapshot states and reading, screenshot checkpoints/tolerance/rng, herd stilling vs N6, which saves, "nothing dropped"). **Fix:** checkpoint = map + save file; snapshot fields from `window.__game` and `actors.at()`; pin rng via the hook or mask; save check = load, write back, deep-compare.
8. **Major** (463-464, 479). Sample game can't run: content.js paths, ship copies game-v2, run.mjs `--game` wants a built folder; needs all 11 fixed files + srd until Phase 2. **Fix:** layout `game-v2/test/sample/{data,assets}`; a build script (`tools/build.mjs --game --out`) copying engine + game data/assets, templating title, setting global name; exact run.mjs command.
9. **Major** (457). v2pipe.sh hard-codes CK (:4) and a /tmp path (:21); the runner's work folder `W` is outside the repo and its starting tree unchecked. **Fix:** name the second copy; `CK=${CK:-...}`; audit runner scripts' hard-coded paths.
10. **Major** (502, 552). Retirement incomplete: v2pipe.sh:12 skips only via `sprints/v2-superseded.txt`; v2pipe.sh:13 runs all 58 `test/review/r*.mjs`, many using `'rowan'` and CinderKing maps. **Fix:** retire via v2-superseded.txt + RETIRED-PINS.md; classify every test/review file engine vs game and when it moves.
11. **Major** (462, 82). Boundary check undefined: short ids; ~60 comments name Rowan; `game-v2/dev/` in neither column. **Fix:** id sets, case/literals/comments rule, min length or allow-list, scanned/excluded folders; a comment card if comments count.
12. **Major** (472-477). Phase 1 misses hook.js:239, data-check.mjs:58, `--global-name=CinderKing`; `SAVE_KEY` is an exported constant used in four modules; `save_key` vs `"save": 2`. **Fix:** add files; store API (e.g. `setSaveKey(key)` from main.js after loadContent); `"save_key": "cinderking.save"` with `"save"` staying the version.
13. **Major** (487-490). Moments API has no signatures, order, async rule, return values, unknown-moment rule; game.json systems field unspecified. **Fix:** `on(name, fn)`, `announce(name, ...args) -> Promise<result[]>`, registration order, first non-null wins; `"systems": [...]` with module/data map.
14. **Major** (524). Hand-added spots/zones in map-machine .tmj files can be lost on regeneration; compiler also reads tools/maps/places/*.json. **Fix:** name the source of truth; Tiled object type/name for zones.
15. **Major** (466). After Phase 0 the boundary check and sample game fail on purpose, but the pipeline runs the full suite after every card and `run.mjs --v2` needs ids in tests/v2-status.json. **Fix:** register ids; mark expected failures with the clearing phase.
16. **Major** (543-554). No named test cases for world.js, moments.js, parts, unknown kind, v2 required; no sample-game build command. **Fix:** list cases per new file (happy path + edges).
17. **Nit** (456, 541). "Answer 7" is N7, not branches; git row done. 18. **Nit** (498 vs 493). Card count understated. 19. **Nit** (516). vocab.json is an engine file in a "no cards" phase: say data files are Claude's.

Verdict: not ready; three Blockers (entity/parts contract and registry; Phase 5 vs Piece 3; guards, sample build, boundary rule, pipeline paths and retirement left to the implementer).

## Codebase details (egm-codebase-details)

All existing files the plan names exist; `npm run bundle`/`ship`, `run.mjs --v2 --game game-v2 --only story`, v2pipe.sh:4 CK= all real.

1. **Blocker** (526, 529-530, 549). The keys-only play-through and suite read the old pack lists directly: tests/play.mjs:132-335 (P.things, gates, locks, encounters), tests/data.mjs:203-241, tests/story.mjs:23, tests/lib/v2data.mjs:94, tests/lib/v2play.mjs:141, data-check.mjs:55. The Phase 5 guard breaks under its own change. **Fix:** rows moving each reader onto entities (or a world.js helper), landed before P.json is regenerated.
2. **Blocker** (463, 479, 545-551). No mechanism to run the engine on another folder: run.mjs:51 needs index.html; fixed paths in content.js:28/244/271, config.js:44-45, actors.js:163, parts.js:136, gains.js:64, itemcard.js:100; ship copies game-v2 (package.json:8); data-check ROOT fixed (:10). **Fix:** one mechanism (overlay game data/assets on engine files at build/serve), `--game` for ship and data-check; say which assets are the engine's (font, ui icons).
3. **Blocker** (516-527). The compiler still takes people, items, covers, quest lengths and SRD from an old Phaser build outside the repo: emit_engine.py:2581-2595 (`context_for`: build.world npcs/quest_items, quest_lengths, build.folder/data/srd); compile.py:715,734 `--build` defaults to CK96A in ~/Work/localAI; hard-coded game-v2 paths at emit_engine.py:317, 336, 1874, 2587-2598; compile.py:727 already has `--root`. **Fix:** engine emit reads from the game folder's own data; drop `--build` for `--emit engine`; decide `--root` vs a new `--game`.
4. **Blocker** (520 vs 522). load_vocab looks for `game-v2/src/core/vocab.json` (emit_engine.py:317-318; no src/). VOCAB_DEFAULT (36-43) also has triggers, objects, pages read by validate() (2242, 2309, 2422). **Fix:** seed vocab.json from VOCAB_DEFAULT + moments + parts; fix the path in the same row.
5. **Major** (510-513). core.json-first scalar override (content.js:120-137, 77, 71-73). **Fix:** core pack carries only pack, kinds, shared things; or merge kinds separately.
6. **Major** (510 vs 207, 525). Animal kinds in core.json (Phase 4) vs animals.json (Phase 5 and the line table). **Fix:** pick one home.
7. **Major** (497-501). Herds are in animals.json, not the pack; two owners (parts/herd.js and animals.js). Reuse core/herd.js `makeHerd` and tiled.js zones (99-105). **Fix:** adapter reads animals.json; one owner; multi-rectangle zone → area rule.
8. **Major** (472-479). Phase 1 misses hook.js:239, pages/gear.js:84, data-check.mjs:22/58/72, tests/lib/v2play.mjs:65/73, run.mjs:58 and index-bundle.html:20 (CinderKing global), emit_engine.py:45-47 (AUDIO/OVERLAYS id sets). **Fix:** add rows; hero id from `content.cast.hero.id` (cast.json:33; already used at main.js:79, 157, 350).
9. **Major** (475). Save key: `hasSave`, `writeSave`, `readSave` get no game data; SAVE_KEY exported (store.js:4) and used in title.js:166, menu.js:319, hook.js:391/396, main.js:374, r26-store.mjs, step-640/641/700/704/821/869. **Fix:** new signatures and every caller listed.
10. **Major** (462, 551). Boundary-check rules undecided (Zero-Decision Rule). Reuse data-check.mjs:86's comment/string blanker. **Fix:** id sources, comment rule, min length/stop list, allow-list file.
11. **Major** (458-461). Guards unspecified. Reuse tests/data.mjs:203-241 (per-map placed people/things/gates), harness.mjs `decodePng` (204), `t.shot` (308), `t.grab` (310), hook save/load (391-396).
12. **Major** (502). Retire step tests via sprints/v2-superseded.txt (v2pipe.sh:12); review tests r47, r48, r50 and `_game.mjs` pin today's shapes. **Fix:** v2-superseded.txt and test/review rows in Phases 3 and 5.
13. **Major** (500). story.js has ten placement exports (thingsOn, placesOn, entryFor, gateAt, gateFor, closedBlocks, lockFor, lightFor, patchesOn, encounterFor, 82-329); herds not in story.js; walk.js imports twelve. **Fix:** name each deletion and its card.
14. **Major** (478, 489, 491, 520-521). Shapes open: items.json sections field; game.json systems key; required files/version keys after FILES/VERSIONED go; sheet setup format and version 3 (emit_engine.py:11); ~20 STAGING emitter methods (782-1891). **Fix:** JSON examples; name methods that move.
15. **Major** (526-527). Person entities across packs collide (content.js:155-160). **Fix:** merge rule (join stands by id, like talks).
16. **Major** (543-554). No named cases for moments.js, world.js, parts; uncovered edges: `show` false (story.js:93), stand-in map without setPatches (walk.js:67-68), unknown kind, v1 refused.
17. **Major** (499). reach.js and hint.js pick the target and are not in Phase 3 (open question line 159). **Fix:** a reach.js row or say why it stays.
18-23. **Nits**: git row done, only the second copy remains (no .git/worktrees); run.mjs already has `--game` (21, 41, 47); changing CK also moves v2-landed/superseded and sprints/cards, line 3 comment says engine-v2, say how `W` gets the rework tree; reuse tools/maps/add_spots.py; `parts/talk.js` vs `systems/talk.js` naming; P.json v2 and the content.js card in one commit (content.js:229-231).

Verdict: not ready; four Blockers (guard breaks under its change; no second-game mechanism; compiler depends on an outside Phaser build; vocab path conflict). Phase order and guard idea are sound.

## Style (egm-style)

1. **Major** (449-450). Row owners unclear; some rows have none. **Fix:** "Qwen cards change engine files. Claude changes everything else." Tag every row (card)/(Claude).
2. **Major** (468, 483, 493, 506). Card counts don't match rows (Phase 2: 4 rows/"3"; Phase 3: 11+ /"9").
3. **Major** (456, 457, 541). "(N5)", "answer 7", "(N4)" mixed. **Fix:** N numbers everywhere.
4. **Major** (456). Vague git steps; no names or paths.
5. **Major** (489). "No guards" in main.js clashes with Phase 0 "guards" (tests). **Fix:** "remove the `if` checks for optional systems".
6. **Major** (476). "No name fallback" unclear. **Fix:** "remove the fallback to `'rowan'`".
7. **Major** (553). "One press per press". **Fix:** "each button press counts once, on the RG40XXV".
8. **Major** (546-547, 552). Jargon: "red on the tree and green with the reference", "after every landing", "less the retired ones". **Fix:** "Each card's step test fails on the current code and passes with the card's reference code"; "run all step tests except retired ones after each card is merged".
9-19. **Nits**: "the line" → engine/game boundary; `refresh` names; metaphors ("the hub gets thinner"); idioms ("on his word"); "(:4)" → "(line 4)"; verbless change cells; multi-clause cells (497, 502, 521, 523); heading 483; "no cards but one"; list maps and scratch folder (524, 537); asides (474, 498, 520).

Verdict: short and clear, every step names a file; fix owners, counts, references and three unclear phrases before handing to cards.
