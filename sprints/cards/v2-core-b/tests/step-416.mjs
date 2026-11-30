// step 416 (core/cond.js): node plans/v2-core-b/tests/step-416.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-416: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-416: ${msg}`); } };
try {
const C = await load('core/cond.js');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
must(eq(C.parse('storm-night'), {form: 'flag', id: 'storm-night'}), 'a flag');
must(eq(C.parse('done:lost-things'), {form: 'done', id: 'lost-things'}), 'done:');
must(eq(C.parse('active:lost-things'), {form: 'active', id: 'lost-things'}), 'active:');
must(eq(C.parse('stage:lost-things:2'), {form: 'stage', id: 'lost-things', a: 2, b: 2}), 'stage:q:n');
must(eq(C.parse('stage:lost-things:1-3'), {form: 'stage', id: 'lost-things', a: 1, b: 3}), 'stage:q:a-b');
must(eq(C.parse('chapter-1'), {form: 'chapter', a: 1}), 'chapter-N');
must(eq(C.parse('not:storm-night'), {form: 'not', inner: {form: 'flag', id: 'storm-night'}}), 'not:');
must(eq(C.parse('has:brass-key'), {form: 'has', id: 'brass-key'}) && eq(C.parse('used:oak-shield'), {form: 'used', id: 'oak-shield'}), 'has:, used:');
must(eq(C.parse('armed'), {form: 'armed'}) && eq(C.parse('gold:15'), {form: 'gold', a: 15}), 'armed, gold:');
const V = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-b/assets/cond-vectors.json'), 'utf8'));
for (const b of V.bad) { let threw = false; try { C.parse(b); } catch (e) { threw = /unknown condition/.test(e.message); } must(threw, `parse(${JSON.stringify(b)}) must throw Error('unknown condition: ...')`); }
} catch (e) { failed++; console.log(`FAIL step-416: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/cond.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-416: core/cond.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-416' : 'PASS step-416'); process.exit(failed ? 1 : 0);
