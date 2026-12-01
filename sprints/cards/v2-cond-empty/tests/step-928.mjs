// step 928 (core/cond.js: no comparison with a new empty list): node plans/v2-cond-empty/tests/step-928.mjs (build folder)
// cond() keeps its behaviour (null, undefined and [] are true; a list needs every condition), its source has no `=== []`, and
// esbuild bundles it with no warning.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { spawnSync } from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-928: ${msg}`); } };
try {
  const src = fs.readFileSync(path.resolve('core/cond.js'), 'utf8');
  must(!/===\s*\[\s*\]/.test(src), 'core/cond.js still compares with a new empty list (=== [])');
  const { cond } = await import(pathToFileURL(path.resolve('core/cond.js')).href);
  const state = (flags) => ({ flags: flags.slice(), bag: [], quests: {}, gold: 0, hp: 10 });
  const s0 = state([]), s1 = state(['x']), s2 = state(['x', 'y']);
  must(cond(null, s0) === true, 'cond(null) is not true');
  must(cond(undefined, s0) === true, 'cond(undefined) is not true');
  must(cond([], s0) === true, 'cond([]) is not true');
  must(cond(['x'], s1) === true && cond(['x'], s0) === false, 'a list of one flag does not follow the flag');
  must(cond(['x', 'y'], s2) === true && cond(['x', 'y'], s1) === false, 'a list of two does not need both');
  const esb = [process.env.ESBUILD, path.resolve('node_modules/.bin/esbuild')].find((f) => f && fs.existsSync(f));
  if (esb) {
    const r = spawnSync(esb, [path.resolve('core/cond.js'), '--bundle', '--format=esm', '--log-level=warning'], { encoding: 'utf8' });
    must(r.status === 0, `esbuild does not bundle core/cond.js: ${(r.stderr || '').split('\n')[0]}`);
    must(!/equals-new-object|is always false/.test(r.stderr || ''), 'esbuild still warns about core/cond.js');
  }
} catch (e) { failed++; console.log(`FAIL step-928: threw ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
console.log(failed ? `step-928: ${failed} check(s) failed` : 'step-928: all checks pass');
process.exit(failed ? 1 : 0);
