# The second refactor: report for the author (2 Dec)

Branch `second-refactor`, 66 commits on top of `main`. Nothing pushed; `main` untouched. **The merge into `main` waits for your go.**

## What changed

| Stage | What it does | Where |
|---|---|---|
| R1 | CinderKing's data and art moved out of the engine into `cinderking/`; the engine builds any game folder (`--content`) | design `game-folder` |
| R2 / R2b | Every story pack is checked against `engine/core/schema.json` when it loads; since R2b a pack with an unknown command, field, condition or trigger **does not load** (the error names file and path) | design `schema-check` |
| R3 | Doors, exits and blocks can carry `until` (a condition) and a `shut` line; the sample's hall door stays shut until the keeper is heard | design `door-conditions` |
| R4a | Compiler piece `is: container` (one line instead of the hand-written container shape); compiled packs byte-identical | design `behaviour-pieces` |
| R4b | People can `face` a direction and `walk: {wander: <zone>}` inside a zone; the talk flow moved to `systems/converse.js` unchanged | design `behaviour-pieces` |
| R5 | The sample game's chapter 2, "The Dark Lamp": pack S2, the lamp room (painted, $0.137), the stair door, the flask | design `sample-chapter-2` |
| R1b | `game-v2/` renamed **`engine/`**; the sample game stays inside it at `engine/test/sample-game` (the GPU runner copies only the engine folder, and Solarus keeps its test quest inside the engine the same way) | `R1B.md` |

The five engine cards were written by the local model on the GPU, every step first try; each landed file equals its reviewed
reference diff (V2DU lost one comment).

## Checks on the final tree

- v2 suite: 70 pass, 0 fail (48 waiting, 34 retired)
- old suite: 60 pass, 1 fail: `ui.layout.quest`, the same failure as on `main`
- every landed card test and review test in a laid-out copy: 247 pass, 0 fail
- story compiler tests: 227 OK; CinderKing's packs recompile byte for byte
- data-check: all good on CinderKing and the sample; 0 schema warnings on both games
- both builds work; the 8 kept saves load (lift suite 23/23)
- final Opus review (`final-review.md`): approve with fixes, no blockers. Its three should-fix items are done: `npm run bundle`
  in `engine/` works again; data-check now fails a pack the engine would refuse (before, it said "all good"); the leftover
  `game-v2/` folder is gone (its screenshots kept in `engine/dev/shots`).

## Please try on the handheld

1. **The build path changed:** `npm run ship` in `cinderking/` now writes **`engine/ship`** (was `game-v2/ship`). Point the
   Powerboat port there and play the Prologue a little: walking, talking, a door, a save and a reload.
2. The sample game, if you want to see the new pieces: `node engine/build.mjs --content engine/test/sample-game --out <dir>`.
   The lamp room picture is `engine/test/sample-game/assets/maps/sample-lamp.png`.

## Your decisions

- **Merge `second-refactor` into `main`?** Only on your go.
- **A lit-lamp picture** for the sample's lamp room (a second painting, about $0.15): go or no-go. The words no longer claim the
  painted lamp is lit.
- **R5's words are placeholder** (the design said so); rewrite them whenever you like, the compiler's house rules still hold.

## Worth knowing

- R1b went ahead without a design record, under the skip "a change the operator has already specified in full" (your 1 Dec
  words); its check was the pre-move comparison plus the final review. One change from the plan: the sample game did **not**
  move to the root, for the runner reason above.
- R1's file moves landed in the plan's own commit (786fa7d), not a separate one.
- R3's data-check half rode in card V2PE's commit, because the runner built on it.
- Three finished cards' tests were repaired for later stages, same checks: step-927 and step-948 (R5's second sample pack),
  step-934 (data-check now follows the engine's error mode).
- Nits from the final review, left for later: old one-off scripts under `board/designs/` still read `game-v2/`; two stale
  compiler reports name it; a wanderer rebuilds its zone set at each pause (not per frame); two people can share a cell in a rare
  case, and the hero can step into a cell a wanderer is leaving (visual only); an entry can turn a `once` kind into a container
  without an error; the unbundled dev page needs a recent browser (the bundle and the handheld are unaffected).
- localAI was told about the new `start_dir` (inbox, delivered).
