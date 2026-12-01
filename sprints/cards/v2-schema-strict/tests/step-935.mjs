// step 935 (core/schema-check.js: the schema check stops the load): node plans/v2-schema-strict/tests/step-935.mjs (build folder)
// SCHEMA_CONFIG.SCHEMA_CHECK is 'error'; with the options start() gives the loader (main.js contentOptions()), a pack with an
// unknown verb throws a ContentError naming its file, and the sample game loads with no warning. Sample game only.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-935: ${msg}`); } };
const ROOT = path.resolve('test/sample-game');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
try {
  const { SCHEMA_CONFIG } = await import(pathToFileURL(path.resolve('core/schema-check.js')).href);
  const { contentOptions } = await import(pathToFileURL(path.resolve('main.js')).href);
  const { loadContent, ContentError } = await import(pathToFileURL(path.resolve('core/content.js')).href);
  must(SCHEMA_CONFIG.SCHEMA_CHECK === 'error', `SCHEMA_CONFIG.SCHEMA_CHECK is ${JSON.stringify(SCHEMA_CONFIG.SCHEMA_CHECK)}, want 'error'`);
  must(SCHEMA_CONFIG.SCHEMA_WARN_SHOW === 10, `SCHEMA_CONFIG.SCHEMA_WARN_SHOW is ${JSON.stringify(SCHEMA_CONFIG.SCHEMA_WARN_SHOW)}, want 10 (unchanged)`);
  const FILE = read('data/game.json').packs[0].file;
  const faulty = async (p) => { const d = read(p); if (p === FILE) d.start = [{ dance: 'jig' }].concat(d.start || []); return d; };
  let err = null;
  try { await loadContent(faulty, contentOptions()); } catch (e) { err = e; }
  must(err instanceof ContentError && err.file === FILE, `a faulty pack under the default gives ${err ? err.name + ': ' + err.message : 'no error'}`);
  const ok = await loadContent(async (p) => read(p), contentOptions());
  must(Array.isArray(ok.warnings) && ok.warnings.length === 0, 'the sample game does not load under the default');
} catch (e) { failed++; console.log(`FAIL step-935: threw ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
console.log(failed ? `step-935: ${failed} check(s) failed` : 'step-935: all checks pass');
process.exit(failed ? 1 : 0);
