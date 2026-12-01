# R2: the engine checks a game's data against the schema when it loads

Draft 2, 1 Dec 2026, after review 1 (`review-1.md`: 0 blockers, 6 should-fix, 4 nits, each answered in the record). Step R2 of
the second refactor (docs/BACKLOG.md). Record: docs/design-records/schema-check.md. Paths say `game-v2/`; after R1b read the
engine folder's new name. Line numbers are today's (branch `game-folder`).

## What and why

`game-v2/core/schema.json` says what the engine understands: the 24 commands with their needed and optional fields, the
condition forms, the trigger kinds, the map object kinds and the pages. Today only the tools read it: the story compiler
(`emit_engine.py`, `load_schema`, `validate`) and the data checker (`data-check.mjs`, `objects` only). The engine does not. So a
pack written by hand or by another tool, or a verb added to the engine without its schema line, shows up late or never:
- an unknown command throws only when its script runs (`systems/runner.js:34-36`);
- an unknown condition throws only when it is first tested (`cond.js:58`);
- **a trigger whose `on` is not a kind is never matched and never reported** (`story.js:361`, `if (t.on !== kind) continue`;
  the throw at `:354` is about the caller's argument, not the pack). It is silently dead, the strongest case for R2.

R2 has the loader read the schema and report, at load, what in the packs it does not list. **Warnings in R2; errors right after
(D4). Nothing on screen changes.** Both games give zero warnings today: step 1's `clean` test prints the counts it walked
(CinderKing's `P.json`: 346 commands with the east gate's two, 250 conditions; the sample's `S.json`: 10 and 12).

## Decisions

- **D1. Where: a pure module, `game-v2/core/schema-check.js`, called by the loader.** It exports `checkPack(pack, schema, file)`,
  which returns a list of `{ file, path, what }` and changes nothing, and `reportWarnings(list, log, show)`, which writes the
  console lines of D3 through the `log` it is given. No DOM and no fetch, so Node and the browser run the same code.
  `loadContent(getJson, opts)` calls `checkPack` on **each pack before the merge**, so a warning names its pack file. With
  `opts`, `content.warnings` is a list (empty when clean). **Without `opts` the key is absent**, and the result is deep-equal to
  today's: every existing caller and card test is untouched.
- **D2. What: the pack's scripts and conditions, by the schema's parts.** The script places are the compiler's `_scripts`
  (`emit_engine.py:2104-2127`) **plus `gates[].do`**, which the walk runs (`systems/walk.js:14-16, 453`) and `_scripts` misses:
  `start`, `scenes`, talks and replies (`do`, `then.do`), things' `says` and `choice`, triggers' `do`, gates' `do`, and nested
  `do`/`else`/`win`/`lose`/`choice[].do`.
  - `commands`: the first key is a known verb, every field is in `needs` or `may`, every `needs` field is there.
  - `pages`: an `open` names one. `triggers`: each trigger's `on` is one.
  - `conditions`: every `when`, `show`, `until` and `if` parses with the engine's own `cond.js parse`, and its form, through each
    `not:`, is listed.
  - Maps: nothing new. `tiled.js:117` already stops the load on an unknown object kind.
- **D3. Output: the console and the hook, never the screen.** One count line, then at most `SCHEMA_WARN_SHOW` lines (named in
  `config.js`). The full list is on `window.__game.warnings` (`hook.js`, a copy), which is how the suite reads the game (rule A10).
- **D4. Modes: `SCHEMA_CHECK = 'warn' | 'error'` in `config.js`, engine-wide.** In `'error'` the loader throws one `ContentError`
  naming the first warning's file and path and the count. R2 ships `'warn'` (the backlog's "warnings first"); a one-step card
  flips it to `'error'` (D9).

## Decisions taken by the reference-engine rule

The author's rule (1 Dec): an open question is decided by what Solarus or Tuxemon does; if they differ, the simpler one for a
data-only game folder.

- **D5. Runtime, at load, not only at build.** Both engines check when they load: Solarus checks each entity against
  `EntityData.cpp` (mandatory fields, types) when a map loads (solarus.md:492); Tuxemon builds every db row as a pydantic model
  in `db.load()` (tuxemon.md:205-219). Copied: the check is in the loader. **A departure, owned:** our own Tuxemon study advises
  "on a handheld, ship prebuilt, prevalidated packs and do no schema work at runtime" (tuxemon.md:667-670). We depart from that
  advice because both engines check at load, and because packs can be written by hand and skip the compiler. The cost is one pass
  over what is already parsed, with no library and no extra fetch: under 6 ms on the desktop for `P.json`, read included. The
  handheld is timed before merging (below). The build-time check comes free: `data-check.mjs` calls the same loader (step 7).
- **D6. Console and hook only.** Solarus writes load errors to its log (`Debug::error`, stderr and `error.txt`); Tuxemon writes
  its runtime warnings to its logger. Neither draws them on the game's screen. Copied: the console. The hook is ours (A10).
- **D7. No opt-out key per game.** Solarus has no switch. Tuxemon's `validate` is a loader argument, not a field of `mod.yaml`.
  The simpler of the two is Solarus's: no `game.json` key. The engine-wide mode (D4) is the only switch.
- **D8. `in-chapter` is listed in the schema as the engine names it.** Solarus's table names each kind as the engine names it,
  with no aliases. So `conditions` gains `in-chapter` (`cond.js:22-23` parses `chapter:<id>` to it). The compiler is unchanged:
  `conds.py` has no `chapter:<id>` and still refuses the text before it reaches the list.
- **D9. Warn becomes error right after R2.** The engines differ. Solarus refuses an entity missing a mandatory field (the map does
  not load). Tuxemon only warns at runtime on unknown actions (tuxemon.md, §8 gaps). The simpler for a game folder is Solarus's:
  one rule, bad data does not load. So the flip is a one-step card (`config.js`, `'error'`), queued as soon as R2 is merged and the
  suite on `main` shows zero warnings on both games (true today). It goes before R3.
- **D10. The drift test is in R2, written against what the engine exports.** Solarus's loader and its tools read one table. We
  cannot yet make the engine read it (a later item), so a test holds the two together. It is a Node suite line, `lift.schema.engine`:
  - **Commands, both ways.** `buildHandlers` (exported, `main.js:60`; it imports in Node) gives 23 keys. The rule: every schema
    command is a handler key or one the runner handles itself, `if` and `run` (`runner.js:26-29`; `choice` is both a runner
    case and a handler). Every handler key but `scene`, which is the helper `run` calls, is a schema command. Today this gives
    schema minus handlers = {`if`, `run`} and handlers minus schema = {`scene`}, so the test passes on its first run.
  - **Triggers, objects, pages, conditions: probes**, because they are an inline array (`story.js:353`), a `switch`
    (`tiled.js:74-118`) and an if-chain (`main.js:180-196`), with no list exported. `triggersFor` is called with each kind,
    `parseMap` with a small map holding one object of each type, the `open` handler on a stand-in engine with each page, and
    `parse` on one example text per form. Each must not throw "unknown", and one unlisted name must throw (the probe works).
    Probes test one way only: an engine name missing from the schema is found by its warning, not by this test. The later item
    (the engine reads the schema) closes that gap.

## The card (written after approval; one file per step, each with a Node test; numbers are the next free, 929 on)

| step | file | what | the step test checks |
|---|---|---|---|
| 1 | `core/schema-check.js` (new) | `checkPack` (D1, D2), `reportWarnings` | `clean`: both games give `[]`, and it prints the commands and conditions walked. `faults`: one of each fault (unknown verb, unlisted field, missing needed field, unknown page, unknown trigger `on`, unknown and malformed condition), each also inside `if.do`, `choice[].do`, `battle.win` and `gates[].do`, gives one warning naming file and path. `verb-gone`: a schema without `say` warns on every `say`. `untouched`: the pack is deep-equal after. `report`: a stand-in log gets the count line and at most `show` lines; an empty list writes nothing |
| 2 | `core/schema.json` | `in-chapter` in `conditions` (D8); the `note` says the loader reads the file | every form `parse` gives for a table of example texts is listed; the file still has `"schema": 1` and its five parts |
| 3 | `core/content.js` | `loadContent(getJson, opts)`: `opts.schema`, `opts.check`; per-pack check; `content.warnings`; `'error'` throws | `same`: without opts, deep-equal to today's on both games, no `warnings` key. `warn`: a faulty pack loads and `warnings` names its file. `error`: it throws `ContentError` with the file and the count |
| 4 | `config.js` | `SCHEMA_CHECK = 'warn'`, `SCHEMA_WARN_SHOW` | both exported, with these values |
| 5 | `main.js` | import the schema (`with { type: 'json' }`); export `contentOptions(config)`; pass it to `loadContent`; call `reportWarnings` | in Node: `contentOptions` gives the file's schema and `config.SCHEMA_CHECK`; `build.mjs --bundle-only` into a scratch folder succeeds and `dist/game.js` holds the schema |
| 6 | `hook.js` | `window.__game.warnings`, a copy of `content.warnings` | stand-in `window` and engine in Node, `installHook`: the list is equal, a copy, and `[]` when clean |
| 7 | `test/data-check.mjs` | pass the schema to `loadContent`; each warning a `warn:` line; `--strict` fails on one | run on both games: no `warn:`; on a faulty copy: a `warn:` line and exit 0, exit 1 with `--strict` |

**Then the flip card** (D9): one step, `config.js`, `'error'`. Test: a faulty pack throws under the default.

**Claude, after landing:**
- `tests/lift.mjs`, `lift.schema.engine` (D10, Node).
- `tests/lift.mjs`, `lift.schema.clean`, the browser check: both games boot with `__game.warnings` empty and no new console line,
  and a faulty pack overlaid gives the count line and the list.
- `lift.boundary` covers the new module.
- `tools/story/emit_engine.py`: `_scripts` visits `gates[].do` too (finding 2), with a Python test.

## How we know nothing changed

- **Data:** no file in `cinderking/` or the sample game changes.
- **Build:** every file of `ship/` and of the sample's build hashes as before **except `dist/game.js`**, which gains the module
  and the schema.
- **Tests:** the full v2 suite, the review tests and every landed card's step tests (run the `v2pipe.sh` way), the story tests,
  and `data-check.mjs` on both games give the baseline's results; the new suite lines pass.
- **Screen and console:** both games boot with `__game.warnings` empty, so nothing new is printed; the suite's screenshots match.
- **Handheld:** one boot on the RG40XXV, timed with the check and without it (the walk replaced by a no-op in a scratch build).
  Accepted if the check adds less than one frame (16 ms). The check runs only at boot, so the 60 fps walk is unaffected.

## Risks

- **A false warning** where the engine and the schema name a thing differently. `in-chapter` was the one found (D8). The drift
  test catches the next one for commands; for the rest, the warning itself shows it.
- **Same-file cards.** R2 lands first, before R3, R4a and R4b (the backlog's order); later cards are written on top of it.
  - `core/schema.json` (step 2): R4a step 4 and R4b step 6 add parts to it. R3 does not change it now (its draft 2).
  - `test/data-check.mjs` (step 7): R4a step 4.
  - `main.js` (step 5): R4b step 6.
  - `core/content.js`, `hook.js`, `config.js`: no other card queued.

  R4a may become compiler-only (no engine card), which would remove its two rows. R2 depends on nothing in R3 or R4.
- **Nobody reads the handheld's console.** The suite's zero-warning line and D9's flip are the real guard.
