# Stage 7 re-review (Draft 2, Alternative F), FeatureRange 1-483

Three reviewers, fresh contexts. Previous findings: consolidated_review_report.md.

## Design (egm-design)

1. **Blocker** (50, 274-305). The compiler still holds CinderKing: ~20 `"who": "rowan"` outside STAGING (emit_engine.py:773, 836, 845, 1055, 1277, 1484, 1547, 1597, 1648, 1650, 2216, 2283); draft key `- rowan:` (1101, 1155; FOLLOW-UPS.md); one-off emitters chapel_candles (1616-1659) and cellar (810-866); setup keys `chapel`/`cellar`/`library`; "Rowan" in conds.py:169-177 and ~16 places in storytree.py. The Python boundary check fails day one (`chapel` is a map id). **Fix:** a compiler step "hero and feature emitters": who from cast.hero.id; `- rowan:` → `- hero:` (draft edit, no words changed); cellar/chapel as game-neutral draft kinds placed via sheet 3 setup; conds.py/storytree.py take the hero name; re-estimate Q1.
2. **Blocker** (61, 298-302). Removing the old build is far bigger than step 4: compile.py's Compiler reads b.npc (149, 170), b.quest (182-200), b.item (206), b.journal (211), b.world["closed"] (223), build.speakers() (424), emit_phaser.detect (492), the Phaser talkbox box measure (60), `{"kept": true}` strings (101-107; 5 in P sheet); and refuses any `new` quest (189). Neither the sample game's quest nor Chapter 1 quests can compile. **Fix:** list every build read and its new source; a quest schema in sheet 3; inline `kept` once before the byte-identical test; box constants from data/layouts.json; allow `new` quests; each as its own byte-identical step.
3. **Major** (69-70, 307-326, 178-182). Kinds mix say-builder inputs, pack fields and commands; `kind:` is read by nothing today (containers() 1563-1598; CONTAINERS.md:6); no emitter turns `kind: chest` into a thing; CUJ 2's crate sits in a cellar draft that doesn't use kinds. **Fix:** which draft kinds accept `kind:` and their fields; merge rule; how `open: loot` becomes says/do; the draft kind for the sample chest; `"$hero"` placeholder.
4. **Major** (333-340, 303-304). Sample game `story/` misses the script file, titles.json, flags.json; load_maps reads `<root>/tools/maps/places` and `<root>/game-v2/data/maps` (326, 336); hand-written golden pack is fragile. **Fix:** list those files; route all map sources through `--content`; write the hand pack in compiler output format or compare by meaning.
5. **Major** (374-377). `waiting` in v2-status.json does not stop a FAIL (run.mjs:131-148); new test files are not in PARTS (run.mjs:39); `engine.boundary.code` should wait until Phase 2. **Fix:** a `needs` capability per new id; register files; correct the phase.
6. **Major** (200-209). No positive contract for what a game folder must hold: game.json fields, FILES/VERSIONED and versions, asset naming (`<heroId>-<n>.png`, core/hero.js:249; portraits; ui icons), required text keys, accepted draft kinds and sheet version. **Fix:** a "What a game folder must hold" table; build the sample from it; data checker tests it.
7. **Major** (365-370). Kept-saves round trip is noisy: hook.load calls walk.enter, hook.save reseeds rng and stamps time (hook.js:389-405). **Fix:** assert readSave(...).dropped empty and state equals file minus `saved`, without enter; hook round trip as a looser second check.
8-14. **Nits**: data-check.mjs not scanned though it names rowan (22, 58); save functions' argument forms differ; vocab.commands vs main.js handlers drift test; `const rowan` variables (walk.js:225, 277, 413); map-machine overwrite risk row dropped (CUJ 2 needs a spot; mitigate with tools/maps/add_spots.py); sub-decision alternatives (compile vs load-time kinds; remove old build vs snapshot its world/journal; save_key vs derived); phase list before first use.

Previous items: B1 resolved; B2 partly (finding 2); B3 resolved as a rule (fails on compiler, finding 1); B4, B5, B6 resolved; M1 mostly; M2 partly (compiler); M3 resolved; M4 mostly; M5, M6 resolved; M7 resolved for shape; M8 partly; M9 partly; M10, M11 resolved; M12 mostly.

Verdict: the cut to F is right and the engine JS side is specific and checkable. But the compiler is half of what is lifted and is treated as path swaps; it holds the hero, per-feature emitters, and an old-build quest model that refuses new quests. Not ready: fix 1-2 and 3-6, re-estimate the time box.

## Structure (egm-structural)

Previous: Risks fixed; CUJ 5 fixed; Open Questions → Decisions fixed; heading placement partly; Alternative E fixed; Tiled alternative fixed; references mostly; path roots partly; saves folder fixed.

- **M1 Major** (25, 165-166, 191-196, 208, 309). "Game folder" defined two ways: glossary = data/ + assets/ (CinderKing's is game-v2/), but CUJ 4 and the line table add story/ and art/, and CinderKing's story/ is at repo root. **Fix:** "game folder" (data, assets) vs "game sources" (story, art); a two-row table of paths for CinderKing and the sample.
- **M2 Major** (339, 344, 374-377, 405-406). Phases and card counts used before definition (after 484). **Fix:** "Phases at a glance" in the Technical Plan.
- Nits: "What is weak" belongs in Risks (duplicates rows 1 and 6; "stop coding" limit lacks a row); glossary after first use, two entries unused; path-root rule needs extending; missing risks (bundle rename vs handheld launcher, boundary false matches / allow-list growth, shared browser storage, a security line); NFRs/Resources/Future placement and uneven rules; title says Alternative F but Alternatives lists A-E; uneven alternative format and missing load-time data root option; plain-text links at 470; stale status.

Verdict: outline clean, all required sections present, previous Majors fixed. Fix M1-M2; a light check afterwards is enough.

## Style (egm-style)

- **Major**: stale status (4-6); terms used before definition or never defined (kept save, golden test, fit check, the hook, the handheld/port, map machine, card machine) → move glossary after Overview and add them; several names for one thing (card pipeline/card machine/v2pipe.sh; his go/author says go; weeks vs sessions); unclear SAVE_KEY test list (380-381); one sentence carrying four ids and three phases (374-377).
- Nits: 15 small rewrites (128, 75, 181-182, 277-281, 303, 268-269, 317-318, 339, 365-370, 399, 405, 436-437, 22, 32-33, misc wording).

Verdict: prose mostly plain; fix Majors 1-5.
