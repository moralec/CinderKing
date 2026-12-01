// step 930 (core/schema.json: in-chapter among the conditions): node plans/v2-schema-check/tests/step-930.mjs (build folder)
// Every form core/cond.js parse gives, for one example text of each, is in the schema's conditions (design schema-check D8: the
// schema names a form as the engine names it, so `chapter:<id>` is in-chapter); the file keeps "schema": 1 and its five parts, and
// the note names the loader as a reader.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-930: ${msg}`); } };
try {
  const S = JSON.parse(fs.readFileSync(path.resolve('core/schema.json'), 'utf8'));
  const { parse } = await import(pathToFileURL(path.resolve('core/cond.js')).href);
  must(S.schema === 1, `"schema" is ${JSON.stringify(S.schema)}, must be 1`);
  for (const k of ['commands', 'conditions', 'triggers', 'objects', 'pages']) must(k in S, `the part ${k} is missing`);
  must(S.commands && Object.keys(S.commands).length >= 24, `commands has ${S.commands && Object.keys(S.commands).length} verbs, want at least today's 24 (none lost)`);
  const EXAMPLES = ['a-flag', 'done:q', 'active:q', 'stage:q:1', 'stage:q:1-2', 'chapter-2', 'chapter:c1', 'not:a-flag', 'has:i',
    'used:t', 'armed', 'gold:5', 'hurt'];
  const seen = new Set();
  for (const t of EXAMPLES) {
    let q; try { q = parse(t); } catch (e) { must(false, `parse("${t}") throws: ${e.message}`); continue; }
    seen.add(q.form);
    must(S.conditions.includes(q.form), `parse("${t}") gives the form ${q.form}, which the schema's conditions do not list`);
  }
  for (const f of S.conditions) must(seen.has(f), `the schema lists the form ${f}, which no example text gives (the test's table is short)`);
  must(new Set(S.conditions).size === S.conditions.length, 'a form is listed twice');
  must(/schema-check/.test(S.note || ''), 'the note does not say the loader reads the file (core/schema-check.js)');
} catch (e) { failed++; console.log(`FAIL step-930: threw ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
console.log(failed ? `step-930: ${failed} check(s) failed` : 'step-930: all checks pass');
process.exit(failed ? 1 : 0);
