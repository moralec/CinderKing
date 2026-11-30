// step 420 (core/textfit.js): node plans/v2-core-c/tests/step-420.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-420: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-420: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-c/assets/' + name), 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const T = await load('core/textfit.js');
must(typeof T.rows === 'function', 'rows must be exported');
must(eq(T.rows('Rats. Big ones, by the sound of it.', 22, 29, 4), [{text: 'Rats.', indent: false}, {text: 'Big ones, by the sound', indent: false}, {text: 'of it.', indent: true}]), 'the example of the page');
must(eq(T.rows('', 22, 29, 4), []), "rows('') is []");
// cases made with tools/story/fit.py, the build's own arithmetic
for (const c of asset('rows-vectors.json')) { const got = T.rows(c.text, c.cols, c.colsWide, c.besideRows);
  must(eq(got, c.rows), `rows(${JSON.stringify(c.text.slice(0, 40))}..., ${c.cols}, ${c.colsWide}, ${c.besideRows}) must be ${JSON.stringify(c.rows)} (got ${JSON.stringify(got)})`); }
const w = T.rows('aaaa bbbb cccc dddd', 9, 14, 1);
must(eq(w, [{text: 'aaaa bbbb', indent: false}, {text: 'cccc dddd', indent: true}]), `after besideRows rows the wide limit is used, minus 1 when indented (got ${JSON.stringify(w)})`);
const n = T.rows('aaaa bbbbb', 9, 9, 9);
must(eq(n, [{text: 'aaaa', indent: false}, {text: 'bbbbb', indent: true}]), `a continuation row holds one letter fewer (got ${JSON.stringify(n)})`);
const lw = T.rows('Unbelievablylongword here.', 5, 5, 5);
must(lw.length === 2 && lw[0].text === 'Unbelievablylongword', `a word longer than the row goes on its own row, uncut (got ${JSON.stringify(lw)})`);
const s = T.rows('Hello! Who goes there? Me.', 29, 29, 9).map(r => r.text);
must(eq(s, ['Hello!', 'Who goes there?', 'Me.']), `each sentence starts a row (got ${JSON.stringify(s)})`);
const q = T.rows('He said "Go." then left.', 29, 29, 9).map(r => r.text);
must(eq(q, ['He said "Go." then left.']), `a closing quote stays with its sentence, and a lower-case start joins back (got ${JSON.stringify(q)})`);
} catch (e) { failed++; console.log(`FAIL step-420: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/textfit.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-420: core/textfit.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-420' : 'PASS step-420'); process.exit(failed ? 1 : 0);
