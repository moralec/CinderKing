# Card V2SC: the engine checks a game's packs against the schema file when it loads (steps 929-934)

The second refactor, step R2 (docs/BACKLOG.md): design `docs/designs/schema-check/DESIGN.md`, draft 2, approved by the author on
1 Dec (record `docs/design-records/schema-check.md`). Written to draft 2's card table, with one deviation recorded there: the
two settings live at the top of `core/schema-check.js`, not in `config.js` (see below). Card V2SX (step 935,
`sprints/cards/v2-schema-strict/`) follows it and makes the check stop the load.

**Why.** `core/schema.json` says what the engine understands: the 24 commands with their needed and optional fields, the condition
forms, the trigger kinds, the map object kinds and the pages. The story compiler and the data checker read it; the engine did not.
So a pack written by hand or by another tool, or a verb added to the engine without its schema line, was found late or never: an
unknown command throws only when its script runs, an unknown condition only when it is first tested, and a trigger whose `on` is
not a kind is never matched and never reported (`core/story.js`, `if (t.on !== kind) continue`). This card has the loader read the
schema and list, at load, what in the packs it does not list. The warnings go to the console and `window.__game.warnings`, never to
the screen. **Nothing on screen changes:** both games load with no warning.

**What it copies.** Solarus `EntityData.cpp`: the loader checks each entity against one table of kinds and their fields, at load.
Tuxemon `db.py` models with `extra="forbid"`: a field the model does not name is reported, and one switch decides whether a failure
stops the load (here `SCHEMA_CONFIG.SCHEMA_CHECK`).

| step | files | what |
|---|---|---|
| 929 | `core/schema-check.js` (new) | `SCHEMA_CONFIG` at the top (`SCHEMA_CHECK: 'warn'`, `SCHEMA_WARN_SHOW: 10`); `checkPack(pack, schema, file, counts)`: the warnings `{file, path, what}` for a pack (commands, fields, pages, trigger kinds, condition forms; every script and condition of the pack, gates' `do` among them); `reportWarnings(list, log, show)`: one count line and at most `show` warnings |
| 930 | `core/schema.json` | `in-chapter` in `conditions` (the engine's name for `chapter:<id>`); the note says the loader reads the file |
| 931 | `core/content.js` | `loadContent(getJson, opts)`: with `opts.schema`, each pack is checked before the merge; `content.warnings`; with `opts.check === 'error'` the first is thrown as a `ContentError`. Without opts: as before, and no `warnings` key |
| 932 | `main.js` | the schema imported (`with { type: 'json' }`, so the bundle holds it); `contentOptions(cfg = SCHEMA_CONFIG)`; `start()` passes it to `loadContent` and hands `content.warnings` to `reportWarnings` with `console.warn` and `SCHEMA_CONFIG.SCHEMA_WARN_SHOW` |
| 933 | `hook.js` | `window.__game.warnings`: a fresh copy, `[]` when none |
| 934 | `test/data-check.mjs` | the loader's check with the schema; each warning a `warn:` line; `--strict` fails on one |

**The tests:** `tests/step-929.mjs` to `tests/step-934.mjs`, all Node, no browser, run from the build folder as
`node plans/v2-schema-check/tests/step-N.mjs`. They use the engine's own sample game (`test/sample-game/`) and packs made inside the
test; none reads a game folder outside the engine. Each chunk's `test` runs its own step's test and every earlier one. In short:

| step | passes when |
|---|---|
| 929 | `SCHEMA_CONFIG` is frozen, `SCHEMA_CHECK` is `'warn'` (or `'error'` once V2SX has landed), `SCHEMA_WARN_SHOW` a whole number above 0; the sample's pack gives `[]` (and the test prints the commands and conditions walked); each of five faults (unknown verb, unlisted field, missing needed field, unknown page, malformed condition) in each of seven places (`start`, `if.do`, `choice[].do`, `battle.win`, `gates[].do`, a scene, a trigger's `do`) gives exactly one warning with the pack file and the path; an unknown trigger kind and an unlisted condition form (also through `not:`) are reported; a schema without `say` warns on every `say`; the arguments are not changed; `reportWarnings` writes one count line and at most `show` warnings, nothing for none |
| 930 | every form `cond.js parse` gives for one example text of each form is listed, and each listed form has an example; `"schema": 1`, the five parts, no verb lost; the note names `schema-check` |
| 931 | without opts, no `warnings` key and today's keys; with opts the clean sample gives `[]` and the same content; a pack with two faults loads and gives two warnings naming it; with `'error'` it throws a `ContentError` with the file, the path and the count |
| 932 | `contentOptions()` gives the schema file and `SCHEMA_CONFIG.SCHEMA_CHECK`, and reads the mode of settings it is given; `start()`'s source passes it to `loadContent` and calls `reportWarnings(content.warnings, … console.warn …, SCHEMA_CONFIG.SCHEMA_WARN_SHOW)`; `build.mjs --bundle-only` builds and `dist/game.js` holds the schema |
| 933 | with a stand-in `window` and engine, `installHook` gives `warnings` equal to `content.warnings`, a fresh copy each read, `[]` with none |
| 934 | the sample game: exit 0, no `warn:` line, also with `--strict`; a copy with an unknown verb: one `warn:` line naming the file, `start[0]` and the verb, exit 0; with `--strict`, exit 1 |

**Fail, then pass** (run 1 Dec on a scratch copy of `game-v2/` as on branch `second-refactor` at 43e6f00, R1 committed, with the two cards copied in as `plans/`):
each step's test FAILS on the tree before its step and PASSES with its reference diff applied (`patch -p1`, the diffs in order,
each on top of the one before), and every earlier step's test still passes after each step. The whole is in `schema-check.diff`.

**Older tests** (run 1 Dec: every landed card's step tests not in `sprints/v2-superseded.txt`, and the 52 `test/review/r*.mjs`, the
way `sprints/v2pipe.sh` runs them, in a laid-out copy with CinderKing's data over the engine, before and after V2SC and V2SX): no
new failure. **Why the settings are not in `config.js`:** card V2BA's step 480 allows `config.js` only its first 11 names (and no
word `window` in it); design D4 put the two settings there, which broke that landed test. The coordinator's decision (1 Dec): keep
`config.js` frozen and put them in a named config at the top of their own file, the house rule for tunables. Recorded in the design
record under "Deviations found while building".

**Same-file rule** (memory: cards on the same file). V2SC lands first; the card chain is R2, R3, then R4b (R4a has no engine card).
R4b also changes `main.js` (its step 6), `hook.js` (7), `core/schema.json` (8) and `test/data-check.mjs` (9), the files of V2SC's
steps 932, 933, 930 and 934; R3's card may change `core/schema.json` too. Write or rebase those on top of V2SC. `core/content.js`:
no other card is open on it. V2SX changes `core/schema-check.js` after V2SC.

**After landing** (Claude, not the model): `after-landing.md` in this folder: two suite lines (`lift.schema.engine`,
`lift.schema.clean`) and the compiler's `_scripts` gap for gates.
