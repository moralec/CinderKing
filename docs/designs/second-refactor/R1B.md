# R1b: the engine folder becomes `engine/`; the sample game stays inside it

The last step of the second refactor (PLAN.md stage 9, STEPS.md row 15). A move, no behaviour change.

**Why no design record.** The design-first skip "a change the operator has already specified in full": the author set its shape
on 1 Dec (his words: "so we will have an engine/ (we need a name) and game1/ game2/ etc? and we can ship just by building the
engine with a game", then "go ahead"); PLAN.md records it as decided (`engine/`, the sample to `sample-game/` at the root; decision 1 keeps the sample inside). The
author can object at the final test; nothing is pushed or merged before it. Its check is a fresh reviewer on the change itself.

## Decisions

1. **The move.** `git mv game-v2 engine`, and nothing else. The repo root then holds `engine/` and `cinderking/` (and the old
   `game/`, untouched). The sample game stays at `engine/test/sample-game/`, as the engine's test fixture: Solarus keeps its test
   quest inside the engine repository the same way (`tests/testing_quest`). The reason is the card runner: localAI copies only a
   card's `start_dir` (the engine) into its build folder, so a sample game outside the engine would be missing from every future
   card that tests on it. (The first draft moved it to `sample-game/` at the root; changed 2 Dec on that finding.)
2. **What follows the move (live paths).** Every place that runs or builds something: the engine's own sources, dev pages and
   review tests; `tests/` and `tests/lib/`; `tools/` (the story compiler's `--content`/defaults in its tests, `build.mjs` paths);
   `cinderking/package.json` (`ship` builds with `../engine` into `../engine/ship`); `board/designs/sample-coast/write_tmj.py`
   (its MAPS line); `sprints/v2pipe.sh` (W/ engine paths, `dest()`, the laid-out copy); every `sprints/queue.json` entry's
   `start_dir` (all are landed, and the next card must start in `engine/`); `sprints/cards/*/tests/*` that name `game-v2/` by path,
   rewritten only where a landed test would otherwise stop running in the pipeline's laid-out copy (their `test/sample-game` paths
   are inside the engine and keep working);
   docs that describe how to run things today: `docs/WHERE.md`, `engine/README.md`, `engine/test/review/README.md`,
   `tools/story/README.md`, `HANDOVER.md`, the project `MEMORY.md` and Claude's memory notes that name the paths.
3. **What does not change (history).** Design records, old design drafts, logs, finished cards' chunk pages and overviews, and
   `PROVENANCE.md` rows keep the path as it was when written. `docs/WHERE.md` gets one line: "`game-v2/` was renamed `engine/` on
   2 Dec (R1b); older records say game-v2".
4. **No compatibility link.** No `game-v2` symlink: a stale path should fail loudly, not keep working by accident.
5. **localAI.** None of its files name our paths (checked 2 Dec: no match for `CinderKing/game-v2` outside its worktrees). The
   queue's `start_dir` is ours. An inbox note tells localAI the new `start_dir`, for its record.
6. **The handheld.** The port's build path changes from `game-v2/ship` to `engine/ship` (`npm run ship` in `cinderking/`); it goes in
   the final report as something for the author to try.

## Checks (all must equal the pre-move run)

- `engine/ship/` from `npm run ship` in `cinderking/` and the sample build: same files, same bytes, apart from strings that are the
  path itself.
- v2 suite (`node tests/run.mjs --v2`), old suite, every landed card's step tests and the review tests in a laid-out copy, the story
  tests, data-check on both games, the boundary checks: the same results as the run just before the move.
- `git grep -n 'game-v2'` on live paths (decision 2) is empty.
