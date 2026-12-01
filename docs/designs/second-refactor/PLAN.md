# The second refactor, end to end (R1 to R5, then R1b), run unsupervised

Written 1 Dec 2026 at the author's request. His words: "I need you to give me a plan end to end, so you can complete unsupervised this
refactor. It should include stages of planning, coding, reviews and testing. Upon any doubts we should prefer the approach taken by
the reference engines. This problem is well understood so you don't need my input. You can work until the end and then we test the
final result."

## Standing rules for the run

- **Doubts go to the reference engines.** Every open question in a design is decided by what Solarus or Tuxemon does, and the
  record says which (memory: north-star-engines). If the two differ, the simpler one for a data-only game folder wins.
- **Approval.** Each design record is closed only with the author's own words about that design (the design gate: an approval
  quote is never written for him, and his hand-over above is not a design approval). Once the four designs are ready he
  approves them in one line, or switches the gate off for the run (`gate off`). After that, nothing waits on him until the
  final test. (Amended 1 Dec: closing the records with the hand-over quote was refused as forging the approval.)
- **Who writes code.** Engine code goes through cards written by the local model on the GPU (the hybrid rule). Claude writes the
  step pages, reference diffs and tests, validated red then green before queueing. Claude writes content, the story compiler,
  tools and the suite. A step the local model fails twice is written by Claude, and the commit says so.
- **If the runner stays paused (the author, 1 Dec: "Mix").** Cards stay queued for the local model. If localAI's runner is still
  not live when every piece of work that needs no GPU is done, Claude applies the cards' own reference diffs in order, each
  step's test red before and green after, each commit saying "written by Claude: the runner was paused". A card the runner has
  already started is never applied by hand.
- **Same file, one after another.** Cards that touch the same file are chained: each one's READY marker is written by
  `v2pipe.sh` only after the previous card has landed and been copied back (memory: cards-same-file).
- **Branches.** Everything happens on `game-folder` and the branches after it. `main` is not touched, and nothing is pushed,
  until the author has tested the end result (memory: pushing).
- **The GPU is never idle while a card is ready.**

## Stages

| # | Stage | Planning | Coding | Review | Testing |
|---|---|---|---|---|---|
| 1 | **R1 finish** (game folder) | done | step 2 done; step 3 docs nearly done | review 1 done (14 findings) | step 2 suites (running): v2 suite, old suite, review/card tests, all equal to step 1; `ship/` hash-identical; commit |
| 2 | **V2CW** (cond.js warning) | done | GPU card (queued, waiting for the GPU) | after landing: read the diff | its step test plus the pipeline's regression; the esbuild warning gone |
| 3 | **Designs R2-R5** | drafts done | — | one fresh reviewer on R2-R4 (running); R5's own findings against R3/R4 folded in; every finding answered in its record; open questions decided by the reference engines; records closed | — |
| 4 | **R2** schema check | design | card, 6 steps (checker, content.js, config.js, main.js, hook.js, data-check) | an Opus review of the landed diff | step tests; suite plus new `lift.schema.clean`/`lift.schema.engine`; both games boot with 0 warnings; headless boot time logged |
| 5 | **R3** door conditions | design | card, 5 steps (tiled.js, passage.js, walk.js, schema.json, sample data); then Claude: compiler, `export_tmj.py`, `parseTmj` | Opus review | step tests; every CinderKing door with kept saves P-1..P-8; the sample's shut hall door by keys |
| 6 | **R4a** containers | design | card (behaviours/container.js, index.js, story.js, schema); then Claude: compiler writes `is: container`, recompile both packs | Opus review | the 7 containers give exactly the old script; `lift.compiler.gate` after the recompile; r52; kept saves |
| 7 | **R4b** people | design | card (talk.js, wander.js, story.js, people.js, walk.js, main.js, schema) | Opus review | every talk makes the same calls; wander 10,000 steps stays in zone; r17/r21/r22/r41/r42/r46/r51; 60 fps proxy (headless frame times) |
| 8 | **R5** sample chapter 2 | design | Claude: pack S2, compiler `sets`, the lamp room map, tests | fresh reviewer on the content | `lift.sample.chapter2` by keys; `lift.sample.play` with S2 listed; CinderKing unchanged |
| 9 | **R1b** rename and lift | short design (decided: `engine/`, sample to `sample-game/` at the root) | Claude: `git mv`, paths, queue `start_dir`, `v2pipe.sh`; localAI files are never edited (an INBOX message if they name our paths) | fresh reviewer | all suites; both builds hash-identical apart from paths |
| 10 | **Final** | — | — | one Opus review of the whole branch against main | full v2 suite, old suite, review/card tests, story tests, data check on both games, both builds, sample play, kept saves; a report for the author: what changed, what to test on the handheld (the port's build path after R1b), and the merge into main for his go |

R1b is last: it renames every engine path, so doing it while cards are queued would break their `touches` and `start_dir`.

## When something goes wrong

- **A card does not land:** read its run's `chunks.jsonl`. If the step page was unclear, rewrite it and re-run (`satisfies`). If
  it fails twice, Claude writes the step.
- **A regression in the pipeline:** stop the chain (no READY written), fix with a `fix: true` card or a Claude commit, rerun.
- **A test from a finished card is legitimately changed by a design:** add it to `sprints/v2-superseded.txt`, with the reason in
  that design's record.
- **The GPU is taken by others:** wait. Never touch another project's lease.
- **Anything that needs the author's eyes** (a new picture in the sample: R5's lamp room): it is made, kept within its cap
  ($0.50), and listed in the final report for his look.

## Progress

- 1 Dec ~17:30: localAI paused the sprint runner (operator's decision: only Meridian takes both cards; the runner moves to the
  door's queue). Cards are prepared and added to the queue without READY; they run when localAI says the new runner is live.
  Claude-side work (R1, R4a, the suite, R5's content that needs no new engine code) goes on meanwhile.

Logged in `logs/` per session and in each design record; this file's table gets a ✅ per stage as it closes.
