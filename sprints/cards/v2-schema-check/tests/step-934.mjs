// step 934 (test/data-check.mjs: the schema check's warnings): node plans/v2-schema-check/tests/step-934.mjs (build folder)
// On the sample game: no `warn:` line and exit 0, with and without --strict. On a copy whose pack has an unknown verb: a `warn:`
// line naming the pack file and the path; exit 0 when the engine's SCHEMA_CHECK is 'warn', 1 when it is 'error'; with --strict, exit 1.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-934: ${msg}`); } };
const run = (content, ...more) => spawnSync(process.execPath, ['test/data-check.mjs', '--content', content, ...more], { encoding: 'utf8' });
const warns = (r) => (r.stdout || '').split('\n').filter((l) => l.startsWith('warn:'));
try {
  const SAMPLE = path.resolve('test/sample-game');
  const a = run(SAMPLE);
  must(a.status === 0, `the sample game fails the data check: ${(a.stdout || '').split('\n').filter((l) => l.startsWith('FAIL')).slice(0, 3).join(' | ')}`);
  must(warns(a).length === 0, `the sample game gives warn: lines: ${warns(a).slice(0, 3).join(' | ')}`);
  must(run(SAMPLE, '--strict').status === 0, 'the sample game fails with --strict');
  // a copy with one fault in its pack
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'step-934-'));
  fs.cpSync(SAMPLE, tmp, { recursive: true });
  const FILE = JSON.parse(fs.readFileSync(path.join(tmp, 'data/game.json'), 'utf8')).packs[0].file;
  const pf = path.join(tmp, FILE), pack = JSON.parse(fs.readFileSync(pf, 'utf8'));
  pack.start = [{ dance: 'jig' }].concat(pack.start || []);
  fs.writeFileSync(pf, JSON.stringify(pack));
  // without --strict the check follows the engine's SCHEMA_CHECK (core/schema-check.js): 'warn' passes, 'error' (since R2b, step 935)
  // fails, because the engine then refuses to load the pack (final review of the second refactor, finding 2)
  const { SCHEMA_CONFIG } = await import(new URL('file://' + path.resolve('core/schema-check.js')).href);
  const b = run(tmp), want = SCHEMA_CONFIG.SCHEMA_CHECK === 'error' ? 1 : 0;
  must(b.status === want, `without --strict and SCHEMA_CHECK '${SCHEMA_CONFIG.SCHEMA_CHECK}', a warning should exit ${want} (exit ${b.status})`);
  must(warns(b).length === 1 && warns(b)[0].includes(FILE) && warns(b)[0].includes('start[0]') && warns(b)[0].includes('dance'),
    `want one warn: line naming ${FILE}, start[0] and dance: ${JSON.stringify(warns(b))}`);
  const c = run(tmp, '--strict');
  must(c.status === 1, `with --strict a warning does not fail the check (exit ${c.status})`);
  fs.rmSync(tmp, { recursive: true, force: true });
} catch (e) { failed++; console.log(`FAIL step-934: threw ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
console.log(failed ? `step-934: ${failed} check(s) failed` : 'step-934: all checks pass');
process.exit(failed ? 1 : 0);
