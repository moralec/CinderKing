// step 933 (hook.js: window.__game.warnings): node plans/v2-schema-check/tests/step-933.mjs (build folder)
// With a stand-in window and engine, installHook gives window.__game.warnings: equal to content.warnings, a fresh copy each read,
// and [] when the content has none. No browser.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-933: ${msg}`); } };
try {
  globalThis.window = {};
  const { installHook } = await import(pathToFileURL(path.resolve('hook.js')).href);
  const list = [{ file: 'data/story/S.json', path: 'start[0]', what: '"dance" is not a command of the schema' },
    { file: 'data/story/S.json', path: 'triggers[0].on', what: 'the trigger kind "sunrise" is not in the schema\'s triggers' }];
  const engine = { ready: true, content: { warnings: list } };
  installHook(engine);
  const g = globalThis.window.__game;
  must(g && 'warnings' in g, 'window.__game has no warnings');
  const w = g && g.warnings;
  must(Array.isArray(w) && JSON.stringify(w) === JSON.stringify(list), `warnings is ${JSON.stringify(w)}, want content.warnings`);
  if (Array.isArray(w) && w.length) {
    must(w !== list && w[0] !== list[0], 'warnings is not a copy');
    w[0].what = 'changed'; w.push({});
    must(list[0].what !== 'changed' && list.length === 2, 'changing what warnings gave changes the content');
    must(g.warnings.length === 2 && g.warnings[0].what === list[0].what, 'a second read is not fresh');
  }
  // none: content without warnings (loaded with no opts) and content with an empty list
  globalThis.window = {}; installHook({ ready: true, content: {} });
  must(JSON.stringify(globalThis.window.__game.warnings) === '[]', `with no content.warnings: ${JSON.stringify(globalThis.window.__game.warnings)}, want []`);
  globalThis.window = {}; installHook({ ready: true, content: { warnings: [] } });
  must(JSON.stringify(globalThis.window.__game.warnings) === '[]', 'with content.warnings [] the hook does not give []');
  must(globalThis.window.__game.ready === true, 'the hook\'s other parts are gone (ready)');
} catch (e) { failed++; console.log(`FAIL step-933: threw ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
console.log(failed ? `step-933: ${failed} check(s) failed` : 'step-933: all checks pass');
process.exit(failed ? 1 : 0);
