// step 801 (core/textfit.js: flush rows for pages): node plans/v2-small-fixes-a/tests/step-801.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import {execFileSync} from 'node:child_process';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-801: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-801: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const R = (...l) => l.map(([text, indent]) => ({text, indent: !!indent}));
try {
// D0 source check: a core file imports nothing, draws nothing
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/textfit.js'), 'utf8');
must(!/\bimport\b/.test(src) && !/\b(Phaser|window|document)\b/.test(src), 'core/textfit.js imports nothing and never touches Phaser, window or document');
must(!/export\s+default/.test(src), 'core/textfit.js has named exports only');
const T = await load('core/textfit.js');
must(typeof T.rows === 'function' && typeof T.fitPage === 'function', 'core/textfit.js still exports rows and fitPage');
const book = 'A small schoolbook with a cracked spine.';
// 1. the author's bug: a page's wrapped line started one letter in ("spine.", board/designs/small-fixes-1/book-reader.png)
let got = T.rows(book, 34, 34, 0);
must(same(got, R(['A small schoolbook with a cracked'], ['spine.'])), `rows(book blurb, 34, 34, 0): every row flush, indent false (got ${JSON.stringify(got)})`);
// 2. flush rows take the whole width: a following row may hold `cols` letters, not cols - 1
got = T.rows('Aaaa bbbb cccc ddd.', 9, 9, 0);
must(same(got, R(['Aaaa bbbb'], ['cccc ddd.'])), `rows("Aaaa bbbb cccc ddd.", 9, 9, 0): the second row holds 9 letters (got ${JSON.stringify(got)})`);
got = T.rows('Aaaa bbbb cccc ddddddd ee.', 9, 12, 1);
must(same(got, R(['Aaaa bbbb'], ['cccc ddddddd'], ['ee.'])), `rows(..., 9, 12, 1): the first row 9 letters, the rest 12, all flush (got ${JSON.stringify(got)})`);
// 3. each sentence still starts a row; a lower-case piece still joins the sentence before it; blank text is still []
got = T.rows('One two. Three four.', 37, 37, 0);
must(same(got, R(['One two.'], ['Three four.'])), `each sentence starts a row (got ${JSON.stringify(got)})`);
got = T.rows('Wait... what?', 37, 37, 0);
must(same(got, R(['Wait... what?'])), `"Wait... what?" is one row (got ${JSON.stringify(got)})`);
must(same(T.rows('', 37, 37, 0), []) && same(T.rows('   ', 37, 37, 0), []) && same(T.rows('...', 22, 29, 4), R(['...'])), 'blank text is [], "..." one row');
// 4. hang = true: exactly the talk box's rows as before (a long sentence goes on in indented rows, one letter shorter)
got = T.rows(book, 34, 34, 0, true);
must(same(got, R(['A small schoolbook with a cracked'], ['spine.', 1])), `rows(book blurb, 34, 34, 0, true): the old hanging rows (got ${JSON.stringify(got)})`);
got = T.rows('Aaaa bbbb cccc ddd.', 9, 9, 0, true);
must(same(got, R(['Aaaa bbbb'], ['cccc', 1], ['ddd.', 1])), `rows(..., 9, 9, 0, true): an indented row holds 8 (got ${JSON.stringify(got)})`);
got = T.rows('Aaaa bbbb cccc ddddddd ee.', 9, 12, 1, true);
must(same(got, R(['Aaaa bbbb'], ['cccc', 1], ['ddddddd ee.', 1])), `rows(..., 9, 12, 1, true) (got ${JSON.stringify(got)})`);
// 5. the talk box keeps its hanging rows: fitPage asks for them (the build's own measure)
const m = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/layouts.json'), 'utf8')).talk.measure;
let f = T.fitPage({name: 'Orwyn', text: 'Brindlemere has stood by its pond for three hundred years.', replies: [], face: true}, m);
must(same(f.rows, R(['Orwyn'], ['Brindlemere has stood by its'], ['pond for three hundred', 1], ['years.', 1])) && f.height === 78 && f.top === 158 && f.face === true && f.fits === true,
  `fitPage (Orwyn, with his face): rows, height and top as before (got ${JSON.stringify(f)})`);
f = T.fitPage({name: null, text: 'I had a bad night of it. The wind took my things clean across the village: my old oak shield, a moonpetal draught, and a little brass key.', replies: [], face: false}, m);
must(same(f.rows, R(['I had a bad night of it.'], ['The wind took my things clean across'], ['the village: my old oak shield, a', 1], ['moonpetal draught, and a little', 1], ['brass key.', 1])) && f.height === 69,
  `fitPage (narration, no face): rows and height as before (got ${JSON.stringify(f)})`);
// 6. the game's data still fits (books, chronicle pages, the talk pages)
try { execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), stdio: 'pipe'}); } catch (e) { must(false, `test/data-check.mjs fails: ${String(e.stdout || '').split('\n').filter((l) => /FAIL|fail|Error/.test(l)).slice(0, 3).join(' | ')}`); }
} catch (e) { failed++; console.log(`FAIL step-801: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-801' : 'PASS step-801'); process.exit(failed ? 1 : 0);
