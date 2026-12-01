---
design: behaviour-pieces
status: approved
review: docs/designs/behaviour-pieces/review-1.md
opened-on: 2026-12-01
needs-design-because: 1. new modules (tools/story/pieces.py, game-v2/core/wander.js, systems/people.js, systems/converse.js) and 2. a changed data shape something else reads (a kind's `is` and `sprite_used`, the keepsakes table's `title`, a place's `face` and `walk`, cast.json `wander`; read by the story compiler, the engine and the data checker)
approved-by: operator
approved-on: 2026-12-01
approval-quote: "Approve and gate-off. I want you to work until the end unsupervised."
---

# R4a and R4b: behaviours as pieces (containers, then people)

Steps R4a and R4b of the second refactor (docs/BACKLOG.md). Full draft (draft 2, after review 1):
docs/designs/behaviour-pieces/DESIGN.md.

- **R4a, no card:** a container becomes a named piece of the game's sources (`is: "container"` in a kind, plus its fields). The
  story compiler expands it, in one function (`tools/story/pieces.py`), into exactly today's `says` script. This copies
  Tuxemon's behaviours, expanded in the compiler as the study advised, and Solarus's chest field list. The engine is unchanged.
  P, S and the golden output compile byte for byte.
- **R4b, one engine card, after R2 and R3:** a place may say `face: hero|keep` (Solarus NPC `subtype`) and
  `walk: {wander: <zone>}` (Tuxemon `char_wander`). A place is a spawn point, and a wanderer keeps its live cell (both engines).
  The talk moves to `systems/converse.js`. No game gets a wanderer; wandering is proven on a scratch game folder.

Draft 1's questions were settled by the author's reference-engine rule (1 Dec): every fork is decided by Solarus or Tuxemon,
and the simpler of the two wins for a data-only game folder (DESIGN.md, last section).

## Review findings

Findings 1-17 are from review-1.md. R5-1 to R5-3 are from the R5 drafter (docs/designs/sample-chapter-2/DESIGN.md).

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | R4a: with `is` and no `says`, the compiler's `validate`, `mark()` (begins flags), the line list (no repeated lines, fit), `_scripts`/conditions and the once-ids lint stop seeing the container | fixed | By the reference-engine rule (Tuxemon: expand in the compiler): the compiler expands `is: container` into today's `says` (D1), so every check sees it unchanged; no engine container piece |
| 2 | R4b: `walk.refresh` → `actors.setPlaces` sends a wanderer home after every script and talk | fixed | D7: a place is a spawn point (Solarus map load, Tuxemon `create_npc`); `people.apply` re-puts a wanderer only when new, changed or on entering; standing people as today |
| 3 | R4b: the sample wanderer is in the wrong room (Wren is in the hall) and breaks `lift.sample`, the hook's `places` and `idle` | fixed | D10: no wanderer in any game; proof by Node tests and a suite test `lift.wander` on a scratch copy of the sample (Solarus testing quest); hook gains `where`, `idle` false mid-step |
| 4 | The same-file statement is wrong (R3 does not change `story.js`; shared files are `walk.js`, `main.js`, `data-check.mjs`, `schema.json`) | fixed | Corrected list; card chain R2, R3, R4b (R4a has no card) |
| 5 | `lift.sample` and `storytree.py` read `says` | fixed | `says` is unchanged byte for byte (D3), so neither needs a change |
| 6 | The boundary check does not scan a new `game-v2/behaviours/` folder | fixed | No new folder: the pieces go in `core/` and `systems/`, which the scan reads (D8) |
| 7 | Layering: `core/story.js` would pull in engine-facing pieces; lookup by name covers one piece; no load-time home for unknown names | fixed | No run-time lookup by name; `story.js` imports nothing new; `wander.js` is pure core; `face`/`walk` are fixed-value fields checked by compiler and data checker (D8, D9); `is` names are checked by `kinds.py` |
| 8 | `talkTo(engine, who)` lacks `afterScript` and `firstPending` | fixed | `talkTo(engine, who, {afterScript, first})`; both in the recorded calls (D5, step 3) |
| 9 | R2's load check will not see `container.emptied` or `look` | fixed | No engine container fields exist (D1); `face`/`walk` hold no scripts, so `schema-check.js` needs no step (D9) |
| 10 | Two steps touch two files each | fixed | One file per step: R4b steps 6-9 split `main.js`, `hook.js`, `schema.json`, `data-check.mjs` |
| 11 | The compiler refuses `face`/`walk` on places (`emit_engine.py:2502`) | fixed | D9 and the after-card work: the check accepts them, values and zone checked |
| 12 | The wanderer can race the hero; `walk.busy()` misses hook scripts and New game; seed unnamed | fixed | D6: free check and step in one tick; waits on `walk.busy()`, `runner.running()` and the walk being the top mode; never onto the hero's next or faced cell; seed = FNV-1a of `<map id>#<who>` |
| 13 | Line numbers of `placesOn` and `entryFor` | fixed | `story.js:110-133`; `entryFor` is no longer cited |
| 14 | `mood` default `"calm"` (and `who`) in engine code | fixed | No engine container code; in `container_entry`, `who` and `mood` are needed arguments. The cellar reader's existing `calm` fallback is left as it is (moving it would change the sources) |
| 15 | Leave out the `if not:searched` block for an empty `look` and the `if used` block for an empty `emptied` | fixed | Named in D1, tested in R4a step 1 |
| 16 | `behaviours/talk.js` is confused with `systems/talk.js` | fixed | Named `systems/converse.js` |
| 17 | The opened chest could be had by copying `sprite_used`; the handheld test is not proof of the piece | fixed | The sample's opened picture is dropped from R4. A kind may give `sprite_used` (D2), which R5's locker uses. Proof of R4a is the byte gate, not the screen |
| R5-1 | R4a breaks `lift.sample.play`, which finds the chest by `open: loot` in `says` | fixed | `says` is unchanged byte for byte (D3) |
| R5-2 | R4b does not say the compiler copies `face`/`walk` from `staging.places` | fixed | D9: the setup's places are copied as written (`emit_engine.py:569`); the check at `:2502` accepts the fields |
| R5-3 | D9 has Wren wandering in the yard, but her only place is the hall | fixed | No one wanders in any game (D10). R5 gives Wren `face: keep` only |

## Deviations found while building

Card V2PE (`sprints/cards/v2-people/`, steps 940-948, R4b), written 1 Dec on top of V2SC (929-934), V2SX (935) and V2DU (936-939).
Doubts were settled by Solarus and Tuxemon, as the design says.

| # | Deviation | Why |
|---|---|---|
| 1 | `placesOn` adds `face` and `walk` only when the entry gives them; it writes no default (`face: "hero"`, `walk: null`). `systems/converse.js` takes `"hero"` when there is none, and `systems/people.js` treats a place with no `walk` as standing (step 941) | landed step 463 (card V2CE, `v2-core-e`) compares a place's object whole; with no new key today's places come back exactly as before. The same finding as card V2DU's step 936 for a door's `until` |
| 2 | The walk falls back to `actors.setPlaces` and talks at once when the engine has no `engine.people` (step 944) | the stand-in engines of review r17 and r21, card V2WB's step 540 and card V2DU's `_ways.mjs` make a walk without people; the same way step 916 kept a stand-in map without `setPatches` walking. The real game always has people (step 945) |
| 3 | `people.apply` still ends in `actors.setPlaces`, with a kept wanderer given at its live cell and facing; it first waits for every wanderer mid-step (step 943) | one drawing path (`systems/actors.js` stays drawing only, as its header says); `setPlaces` already removes whoever is not listed. Without the wait a wanderer could be put while its step animates. Solarus and Tuxemon both make people at map load and then move the live entity, which is what the kept cell is |
| 4 | `refresh(entering)`: the walk says when the map was just entered (`enter` calls `refresh(true)`); `people.apply` also treats a change of map id as entering (steps 943, 944) | D7 says a wanderer goes back to its spot on entering the map; `refresh` is called on many other occasions, so it has to be told. Detecting the map id as well covers a travel set-up that does not go through `enter` |
| 5 | Step 945's test is Node only: the order in `main.js` and a bundle build of the sample game holding the people, the talk and the seed | the runner's tests are Node with no browser (the card's rule). The real boot is covered by the 52 review tests and V2SC's tests in the laid-out run, and after landing by the suite (`lift.wander`, `lift.sample.play`) |
| 6 | Step 942's recorded calls come from frozen copies of both packs' talks (`talks-P.json`, `talks-S.json`), played through the old walk's A handler by `tests/_record-talks.mjs` before step 944: 86 cases, each talk alone under two pick rules, and a `turn` talk pressed three times. `first()` is checked as called once a press | the test may not read `cinderking/`; the frozen copy keeps the Prologue's every talk shape (moods, `skip`, `once`, `then`, `leave`, `turn`). The design asked for the recorded calls of every Prologue talk; these are they, as of 1 Dec |
| 7 | `core/schema.json` gains two parts, `places` and `cast` (not one), and `test_schema.py`'s `test_the_five_parts` is repaired in `after-landing.md` | D9 names the place fields and the cast's `wander`; they are separate files' fields. The compiler's unit tests are not in the runner's build folder, so the repair is Claude's after landing |
| 8 | `window.__game.where(who)` reads `actors.where` and returns a fresh `{x, y, facing}` (step 946) | the live cell is the actors' (the sprite's cell moves at the start of a step, as `actors.step` does), not the story's; `places` stays the story's |
| 9 | No tunable config object in the new files | there are no tunables: the pause comes from the game's `cast.json` (`wander.pause_ms`, required when anyone wanders) and the step time from `config.js` `WALK_MS`. Step 943's test checks that no time is written in `systems/people.js` |
| 10 | The data checker names a place `places.<i> (<who> at <at>)` | a pack's places have no id; the index finds it in the file and the person and spot say which it is |
| 11 | A wanderer's free cell also excludes any actor on it (`actors.at`), beside solid, door and exit (step 943) | Tuxemon's `char_wander` checks the tile is free of other characters too; without it two wanderers could share a cell |
| 12 | Steps are numbered 940-948 | the coordinator's numbering after V2DU (936-939) |
| 13 | `people.apply` is not `async`: with no wanderer mid-step it works the puts out at once and returns `actors.setPlaces`' own promise, starting the new loops in a `then` on it (step 943) | the first build (`async apply`, always waiting for the steps in progress) made each refresh a few microtasks longer, and review r45 (the item card) failed in the before/after run: after a page closes, the walk's HUD refresh crossed the page's two `hud.show(true)` and the HUD's level and XP bar were drawn twice. That race is the HUD's own (its stale check is one wait early), but the card changes no HUD; keeping the refresh's timing exactly as it was is the design-level fix. r45 passes three runs out of three after it |
| 14 | Every V2PE step test is self-contained: step 944 checks the walk without `engine.people` on this folder's own stand-ins instead of re-running review r17, r21 and V2WB's step 540; step 945 imports `main.js` in Node and builds the bundle only where the folder has esbuild | the runner's build folder holds only the card being run in `plans/` (and a bare checkout has no `node_modules`), so another card's fixtures are not there. `sprints/v2pipe.sh` runs r17, r21 and step 540 after landing, with every landed card's tests; they pass in the laid-out run before and after this card |
