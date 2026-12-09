// step 1000 (core/cond.js, core/schema.json: the condition seen:<id>; play notes 9 Dec #4, the author's pick "Rowan thinks"):
//   node plans/v2-cond-seen/tests/step-1000.mjs   (in the build folder; exit 0 = pass)
// seen:<id> holds when state.seen.ids holds <id> (a book chapter read to its end is book:<book>.<n>, pages/reader.js). The schema
// file's conditions list it, so the story compiler accepts it.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-1000: ${msg}`); } };
try {
  const { cond, parse } = await import(pathToFileURL(path.resolve('core/cond.js')).href);
  const st = (ids) => ({ flags: ['a-flag'], used: [], quests: {}, seen: ids === undefined ? {} : { ids } });
  const s = st(['book:book-hearth.8', 'help:arena']);
  must(cond('seen:book:book-hearth.8', s, {}) === true, 'seen:book:book-hearth.8 holds when seen.ids has it');
  must(cond('seen:book:book-hearth.7', s, {}) === false, 'seen:book:book-hearth.7 does not when it is missing');
  must(cond(['seen:help:arena', 'a-flag'], s, {}) === true, 'with another condition in a list');
  must(cond('not:seen:book:book-hearth.8', s, {}) === false && cond('not:seen:nope', s, {}) === true, 'not:seen: works');
  must(cond('seen:x', st(undefined), {}) === false, 'a state with no seen.ids: false, no throw');
  const p = parse('seen:book:book-hearth.8');
  must(p && p.form === 'seen' && p.id === 'book:book-hearth.8', `parse gives {form: 'seen', id} (got ${JSON.stringify(p)})`);
  must(cond('used:x', st([]), {}) === false && cond('a-flag', s, {}) === true, 'the other forms unchanged');
  const S = JSON.parse(fs.readFileSync(path.resolve('core/schema.json'), 'utf8'));
  must(Array.isArray(S.conditions) && S.conditions.includes('seen'), 'core/schema.json conditions lists "seen"');
} catch (e) { failed++; console.log('FAIL step-1000: ' + (e && e.stack || e)); }
if (failed) process.exit(1);
console.log('PASS step-1000');
