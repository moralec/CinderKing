---
design: schema-check
status: approved
review: docs/designs/schema-check/review-1.md
opened-on: 2026-12-01
needs-design-because: 1. a new module (game-v2/core/schema-check.js), 2. a changed data shape something else reads (loadContent gains options and content.warnings; window.__game.warnings; schema.json gains the condition form in-chapter), 3. crosses the engine/game boundary for every later game (what the loader accepts)
approved-by: operator
approved-on: 2026-12-01
approval-quote: "Approve and gate-off. I want you to work until the end unsupervised."
---

# R2: the engine checks a game's data against the schema when it loads

Step R2 of the second refactor (docs/BACKLOG.md). The loader reads `game-v2/core/schema.json` and reports, at load, every command,
field, condition form, trigger kind and page in a game's packs that the schema does not list. Warnings to the console and the hook
in R2, errors from the next one-step card; nothing on screen changes. Both games give zero warnings today. Full draft:
docs/designs/schema-check/DESIGN.md (draft 2).

Every open question was decided by the reference-engine rule (the author, 1 Dec), each decision naming what it copies. The check
runs in the loader because Solarus (`EntityData.cpp` at map load) and Tuxemon (pydantic in `db.load()`) both check at load. This
departs from our Tuxemon study's handheld advice, and the design says so and gives the reason.

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | The trigger claim is wrong: a pack trigger with an unknown `on` is silently never matched (`story.js:361`), not thrown | fixed | "What and why" says so, as the strongest case for R2; step 1 `faults` has an unknown `on` |
| 2 | The walk misses `gates[].do` (the east gate's two commands; 346, not 344) | fixed | D2 adds gates' `do`; step 1 `faults` nests a fault there; the compiler's `_scripts` fix is in Claude's after-landing list |
| 3 | The drift test fails on its first run: `if` and `run` are runner built-ins, not handlers; triggers, objects and pages have no exported list | fixed | D10: commands checked both ways against `buildHandlers` (imports in Node, 23 keys), with `if`/`run` as runner built-ins and `scene` as not a command; triggers, objects, pages and conditions by probes. Checked today: it passes |
| 4 | The Tuxemon handheld warning is cited as "heeded" while the design does runtime schema work | fixed | D5: runtime, at load, as both reference engines do; stated as a departure from the study's advice, with the reason and the handheld timing |
| 5 | Steps 4 and 5 have browser tests; card steps are Node-only | fixed | `reportWarnings` is pure, in step 1; `main.js` step tested in Node (`contentOptions`, bundle builds); `hook.js` with a stand-in `window`; browser checks moved to `lift.schema.clean` (Claude) |
| 6 | Same-file list too short: `data-check.mjs` (R4a step 4), `main.js` (R4b step 6), the schema file (R4a, R4b) | fixed | Risks lists them; R2 lands first; R3 no longer touches the schema (its draft 2); R4a may become compiler-only, and R2 depends on nothing in R3/R4 |
| 7 | Without opts, `content.warnings` must be absent, or the `same` check fails | fixed | D1 and step 3 `same`: absent without opts, a list with them |
| 8 | Question 3's alternative argued wrongly; prefer listing `in-chapter` | fixed | D8: `in-chapter` listed as the engine names it (Solarus names kinds as the engine does); `conds.py` still refuses `chapter:<id>` |
| 9 | "(scratch walk, 1 Dec)" cannot be reproduced | fixed | Step 1 `clean` prints the counts; "What and why" cites it |
| 10 | Paths should note R1b | fixed | Header line: after R1b read the engine folder's new name |

## Deviations found while building

| # | What | Why | Decided by |
|---|---|---|---|
| 1 | `SCHEMA_CHECK` and `SCHEMA_WARN_SHOW` (D3, D4) live in a frozen `SCHEMA_CONFIG` at the top of `game-v2/core/schema-check.js`, not in `config.js`. So card V2SC has six steps (929-934, no `config.js` step), and card V2SX (step 935) flips `SCHEMA_CONFIG.SCHEMA_CHECK` to `'error'` in that file | Card V2BA's landed step 480 lets `config.js` export only its first 11 names (and no word `window` in it); D4's two names broke it in the regression run (1 Dec). A finished card's test is not edited or superseded for this. The house rule puts a module's tunables in a named config at the top of its own file | the coordinator, 1 Dec |
