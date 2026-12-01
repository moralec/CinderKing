# Card V2SX: the schema check stops the load (step 935)

The second refactor, step R2, design `docs/designs/schema-check/DESIGN.md` draft 2 (approved 1 Dec), decision D9. **Queue only
after card V2SC (`sprints/cards/v2-schema-check/`, steps 929-934) has landed and is merged, and the suite on `main` shows no
schema warning on either game.** Both games give none today.

**Why.** V2SC made the loader check every pack against `core/schema.json`, in `'warn'` mode. Solarus and Tuxemon differ on what a
broken entity does: Solarus refuses it (the map does not load), Tuxemon only warns at runtime on unknown actions. The author's rule
takes the simpler one for a game folder that is only data: Solarus's. So from this step a pack that breaks the schema stops the
load with a `ContentError` naming its file and the path, as the loader's other errors do. Nothing on screen changes for a game
that is clean.

| step | files | what |
|---|---|---|
| 935 | `core/schema-check.js` | `SCHEMA_CONFIG.SCHEMA_CHECK: 'error'`, and its comment says why (D9) |

**The test:** `tests/step-935.mjs` (Node, no browser), run from the build folder as `node plans/v2-schema-strict/tests/step-935.mjs`:
`SCHEMA_CONFIG.SCHEMA_CHECK` is `'error'` and `SCHEMA_WARN_SHOW` still 10; with `contentOptions()` (`main.js`, V2SC step 932) a sample-game pack with an unknown verb throws a
`ContentError` naming its file; the sample game loads with no warning.

**Fail, then pass** (run 1 Dec on a scratch copy with V2SC's six diffs applied): FAILS before (`SCHEMA_CHECK` is `'warn'`, no
error), PASSES with the reference. V2SC's six step tests still pass after it (step 929's test takes `'warn'` or `'error'`).
`config.js` is not touched (card V2BA's step 480 holds it to its first names).
