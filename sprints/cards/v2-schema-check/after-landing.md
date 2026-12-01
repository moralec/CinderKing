# V2SC after landing: Claude's part (not the model's)

Design `docs/designs/schema-check/DESIGN.md` draft 2, "Claude, after landing" and D10. Do these on the branch V2SC landed on, after
`sprints/v2pipe.sh` has committed the card. Not applied yet. None of them changes the engine.

## 1. `tests/lift.mjs`: `lift.schema.engine` (Node, D10)

The drift test. It holds the schema file to what the engine really has. Commands are checked both ways, against `buildHandlers`
(`main.js`, exported, imports in Node). Triggers, objects, pages and conditions are checked by **probes**, because the engine keeps
them as an inline array (`core/story.js` `triggersFor`), a `switch` (`core/tiled.js` `parseMap`) and an if-chain (the `open`
handler), with no list exported. A probe checks one way only: each listed name is accepted, and one unlisted name is refused (which
proves the probe works). An engine name missing from the schema is found by the warning it causes, not by this test.

Add next to the other `lift.*` tests, with `{ browser: false }`:

```js
  suite.test('lift.schema.engine', 'the schema file and the engine agree: every command is a handler or the runner\'s own, every handler a command; each trigger kind, object kind, page and condition form the file lists is one the engine takes (design schema-check, D10)', async () => {
    const ENGINE = ctx.dir;   // the engine folder the suite runs (game-v2/)
    const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
    const S = JSON.parse(fs.readFileSync(path.join(ENGINE, 'core', 'schema.json'), 'utf8'));
    const { buildHandlers } = await imp('main.js');
    const { triggersFor } = await imp('core/story.js');
    const { parseMap } = await imp('core/tiled.js');
    const { parse } = await imp('core/cond.js');
    const bad = [];
    // commands, both ways: the runner handles if, run and choice itself (systems/runner.js runInPlace); scene is the helper run calls
    const RUNNER_OWN = ['if', 'run', 'choice'], NOT_COMMANDS = ['scene'];
    const stubPages = {};
    for (const k of ['openShop', 'openBuy', 'openSell', 'openLoot', 'openBook']) stubPages[k] = async () => {};
    const H = buildHandlers({ pages: stubPages, content: {}, state: {}, config: {} });
    const handlers = Object.keys(H);
    for (const c of Object.keys(S.commands)) if (!handlers.includes(c) && !RUNNER_OWN.includes(c)) bad.push(`the schema's command ${c} has no handler and is not the runner's own`);
    for (const h of handlers) if (!NOT_COMMANDS.includes(h) && !(h in S.commands)) bad.push(`the handler ${h} is not a command of the schema`);
    // triggers: each kind accepted, an unlisted one refused
    for (const k of S.triggers) { try { triggersFor({ triggers: [] }, k, null, {}); } catch (e) { bad.push(`triggersFor refuses the schema's trigger kind ${k}: ${e.message}`); } }
    { let threw = false; try { triggersFor({ triggers: [] }, 'no-such-kind', null, {}); } catch { threw = true; } if (!threw) bad.push('triggersFor accepts any kind: the probe proves nothing'); }
    // objects: a 4 x 4 map with one object of the kind parses; an unlisted kind is refused
    const map = (types) => ({ type: 'map', width: 4, height: 4, tilewidth: 16, tileheight: 16, properties: [{ name: 'id', type: 'string', value: 'probe' }],
      layers: [{ type: 'imagelayer', name: 'ground', image: 'g.png' }, { type: 'tilelayer', name: 'walk', width: 4, height: 4, data: Array(16).fill(1) },
        { type: 'objectgroup', name: 'things', objects: types.map((t, i) => ({ name: `o${i}`, type: t, x: 16, y: 16, width: 16, height: 16,
          properties: t === 'door' ? [{ name: 'out', type: 'string', value: '1,1' }] : [] })) }] });
    for (const t of S.objects) { try { parseMap(map([t])); } catch (e) { bad.push(`parseMap refuses the schema's object kind ${t}: ${e.message}`); } }
    { let threw = false; try { parseMap(map(['no-such-kind'])); } catch { threw = true; } if (!threw) bad.push('parseMap accepts any kind: the probe proves nothing'); }
    // pages: the open handler opens each; an unlisted one is refused
    for (const p of S.pages) { try { await H.open({ open: p, with: {} }); } catch (e) { bad.push(`the open handler refuses the schema's page ${p}: ${e.message}`); } }
    { let threw = false; try { await H.open({ open: 'no-such-page', with: {} }); } catch { threw = true; } if (!threw) bad.push('the open handler accepts any page: the probe proves nothing'); }
    // conditions: one example text per form parses to a listed form, and every listed form has an example
    const EXAMPLES = ['a-flag', 'done:q', 'active:q', 'stage:q:1', 'stage:q:1-2', 'chapter-2', 'chapter:c1', 'not:a-flag', 'has:i', 'used:t', 'armed', 'gold:5', 'hurt'];
    const seen = new Set();
    for (const t of EXAMPLES) { try { const f = parse(t).form; seen.add(f); if (!S.conditions.includes(f)) bad.push(`cond.js parses "${t}" to ${f}, which the schema does not list`); } catch (e) { bad.push(`cond.js refuses "${t}": ${e.message}`); } }
    for (const f of S.conditions) if (!seen.has(f)) bad.push(`the schema lists the form ${f}, which no example gives (add one to EXAMPLES)`);
    if (bad.length) throw new Error(bad.join('; '));
    return `${Object.keys(S.commands).length} commands (${handlers.length} handlers; the runner's own: ${RUNNER_OWN.join(', ')}), ${S.triggers.length} trigger kinds, ${S.objects.length} object kinds, ${S.pages.length} pages, ${S.conditions.length} forms: no drift`;
  }, { browser: false });
```

Checked 1 Dec in a scratch copy (the same body as a plain function): with V2SC applied it gives "24 commands (handlers 23, runner's
own if/run/choice), 5 trigger kinds, 6 object kinds, 3 pages, 12 forms: no drift". On the tree before V2SC it fails with one line,
`cond.js parses "chapter:c1" to in-chapter, which the schema does not list`, which is the gap step 930 closes. `ctx.dir` must be the
engine folder (it is, under `--game game-v2`). After R1b, the folder's new name. Re-checked on `second-refactor` (43e6f00) with V2SC applied.

## 2. `tests/lift.mjs`: `lift.schema.clean` (browser, D3)

Both games boot with no schema warning, and a faulty pack is reported. It needs the console's warnings, which the driver does not
keep today (it keeps only errors).

1.  `tests/lib/driver.mjs`, in `Runtime.consoleAPICalled` (`:119`): also keep `console.warn` lines, in a new list. Add `warnings: []` to
    the page object (`:106`) and, beside the `error`/`assert` branch, `else if (p.type === 'warning') page.warnings.push(<the same
    joined args>)`. `page.errors` is unchanged, so no other test sees a difference.
2.  The test, with `{ browser: false, timeout: 300000 }` like `lift.chapters.play` (it opens its own sessions):
    -   **CinderKing:** `Session.start(ctx.dir, { v2: true, data: loadV2(ctx.content), content: ctx.content })`, `await s.t.open()`,
        wait for `window.__game.ready`. `window.__game.warnings` is `[]`; no line of `s.page.warnings` starts with `schema check:`;
        `s.newErrors()` is empty.
    -   **The sample game:** the same, built first as `lift.sample.play` does (`tools/build.mjs --content SAMPLE --out <tmp>`, then
        `Session.start(out, { v2: true, page: 'index-bundle.html', data })`). The bundle holds the schema (V2SC step 932), so this also
        proves the handheld's path.
    -   **A faulty pack:** an overlay `{ '/data/story/P.json': <tmp copy of CinderKing's pack with `{ "dance": "jig" }` first in
        `start`> }`. Read the mode from `game-v2/core/schema-check.js` (import it, `SCHEMA_CONFIG.SCHEMA_CHECK`). In `'warn'` (V2SC alone): the game becomes ready;
        `window.__game.warnings` has one entry, file `data/story/P.json`, path `start[0]`; `s.page.warnings` has a line starting with
        `schema check: 1 warning`. In `'error'` (after V2SX): the game does not become ready, and a page error names
        `data/story/P.json` and `start[0]`.
    -   Return a note with the three results.

## 3. `lift.boundary`

Nothing to add: `engineFiles` (`tests/lift.mjs:122`) reads every `.js` under `game-v2/core/`, so `core/schema-check.js` is
scanned. Run `node tests/run.mjs --v2 --game game-v2 --content cinderking --only lift.boundary` once to confirm.

## 4. The compiler's gap: `gates[].do` (review 1, finding 2)

`tools/story/emit_engine.py` `_scripts` (`:2103-2127`) lists every script of a pack but not the gates' `do`, which the walk runs
(`game-v2/systems/walk.js` `gateSteps`). So `_all_commands` (flags set, `:2143`), the text collection (`:2217`) and the page-limit
check (`:2692`) skip the east gate's `[{cover: "ch1"}, {set-flag: "left-for-thornwood"}]`, and `validate` checks a gate's `until`
but never runs `script()` on its `do` (`:2604-2616`).

1.  In `_scripts`, after the triggers' loop:
    ```python
    for i, g in enumerate(pack.get("gates") or []):
        if g.get("do"):
            out.append((f"gates[{i}].do", g["do"]))
    ```
2.  In `validate`, in the gates' loop, after `cond(g.get("until"), P + ".until")`: `if g.get("do"): script(g["do"], P + ".do")`.
3.  A Python test in `tools/story/tests/test_schema.py`, beside `test_verb`: a pack whose gate `do` holds a verb the schema file does
    not list fails validation and names `gates[0].do[0]` (a scratch copy of the schema without `cover`, as `test_verb` does with
    `vista`, and the Prologue's sources, whose east gate uses `cover`).
4.  Check: `lift.compiler.gate` (the byte gate) still passes, so the committed `P.json` is unchanged; `lift.compiler.unit` passes;
    `python3 tools/story/emit_engine.py` on the Prologue reports no new error (the gate's flag is now seen as set, which can only
    remove an "unused flag" note).
