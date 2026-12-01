// step 932 (main.js: the schema goes to the loader): node plans/v2-schema-check/tests/step-932.mjs (build folder)
// contentOptions() gives the schema file and SCHEMA_CONFIG.SCHEMA_CHECK (core/schema-check.js); start() passes it to loadContent and
// hands content.warnings to reportWarnings with console.warn and SCHEMA_CONFIG.SCHEMA_WARN_SHOW; the bundle builds and holds the schema.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-932: ${msg}`); } };
try {
  const SCHEMA = JSON.parse(fs.readFileSync(path.resolve('core/schema.json'), 'utf8'));
  const { SCHEMA_CONFIG } = await import(pathToFileURL(path.resolve('core/schema-check.js')).href);
  const main = await import(pathToFileURL(path.resolve('main.js')).href);
  must(typeof main.contentOptions === 'function', 'main.js does not export contentOptions');
  if (typeof main.contentOptions === 'function') {
    const o = main.contentOptions();
    must(o && JSON.stringify(o.schema) === JSON.stringify(SCHEMA), 'contentOptions().schema is not core/schema.json');
    must(o && o.check === SCHEMA_CONFIG.SCHEMA_CHECK, `contentOptions().check is ${JSON.stringify(o && o.check)}, want SCHEMA_CONFIG.SCHEMA_CHECK`);
    must(main.contentOptions({ SCHEMA_CHECK: 'error' }).check === 'error', 'contentOptions does not read the mode from the settings it is given');
  }
  const src = fs.readFileSync(path.resolve('main.js'), 'utf8');
  must(/loadContent\([^;]*contentOptions\([^;]*\)\s*\)/.test(src), 'start() does not pass contentOptions(...) to loadContent');
  must(/reportWarnings\(\s*content\.warnings\s*,[^;]*console\.warn[^;]*SCHEMA_CONFIG\.SCHEMA_WARN_SHOW\s*\)/.test(src), 'start() does not hand content.warnings to reportWarnings with console.warn and SCHEMA_CONFIG.SCHEMA_WARN_SHOW');
  must(!/fetch\([^)]*schema/.test(src), 'main.js fetches the schema (it must import it)');
  // the bundle builds, with the schema inside; only where esbuild is found as build.mjs finds it ($ESBUILD, else node_modules):
  // the runner's build folder has no node_modules, and the landing pipeline's laid-out run, which has it, checks the bundle
  const esb = [process.env.ESBUILD, path.resolve('node_modules/.bin/esbuild')].find((f) => f && fs.existsSync(f));
  if (!esb) console.log('step-932: no esbuild here; the bundle part is skipped (checked after landing)');
  else {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'step-932-'));
    const r = spawnSync(process.execPath, ['build.mjs', '--content', 'test/sample-game', '--bundle-only', '--out', out], { encoding: 'utf8' });
    must(r.status === 0, `build.mjs --bundle-only fails: ${(r.stderr || r.stdout || '').split('\n').slice(0, 3).join(' | ')}`);
    const js = path.join(out, 'dist', 'game.js');
    must(fs.existsSync(js) && /needs:\s*\[\s*"quest",\s*"to"\s*\]/.test(fs.readFileSync(js, 'utf8')), 'dist/game.js does not hold the schema');
    fs.rmSync(out, { recursive: true, force: true });
  }
} catch (e) { failed++; console.log(`FAIL step-932: threw ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
console.log(failed ? `step-932: ${failed} check(s) failed` : 'step-932: all checks pass');
process.exit(failed ? 1 : 0);
