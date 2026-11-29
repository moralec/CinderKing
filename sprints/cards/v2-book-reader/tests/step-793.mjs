// step 793 (core/bookpages.js part 2): node plans/v2-book-reader/tests/step-793.mjs   (in the build folder; exit 0 = pass)
// paginate(book, L): a book as the pages of the approved two-page mock-up (endpaper and title, a picture page on the left of each
// chapter's opening spread, blank right pages where needed, text pages of 19 rows, the end page), against assets/pages-expected.json.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-793: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-793: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rd = (rel) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8'));
const throws = (f, re) => { try { f(); return false; } catch (e) { return re.test(e && e.message); } };
try {
const M = await load('core/bookpages.js');
must(typeof M.chapterRows === 'function' && typeof M.paginate === 'function', 'core/bookpages.js must export chapterRows (part 1) and paginate');
const L = rd('data/layouts.json').book, books = Object.entries(rd('data/story/P.json').texts).map(([id, v]) => ({id, ...v})), want = rd('plans/v2-book-reader/assets/pages-expected.json');   // the pack's books (data/books.json gone, 29 Nov)
books.slice(0, want.length).forEach((b, bi) => {
  if (b.id === 'book-wardens-greenway') return;   // book 2: 12 chapters since 28 Nov, not the mock-up's
  if (b.id === 'book-aldermoor') return;   // book 1: six chapters changed by the playthrough fixes approved 28 Nov; its pages are not the mock-up's
  if (b.id === 'book-hearth') return;   // book 3: "The Day of the Dead" changed 28 Nov ("the book says" removed); its pages are not the mock-up's
  const got = M.paginate(b, L), exp = want[bi].pages;
  const at = exp.findIndex((p, i) => !same(p, got[i]));
  must(at < 0 && got.length === exp.length, `${b.id}: ${exp.length} pages as the mock-up lays them out (got ${got.length}; first difference at page ${at + 1}: want ${String(JSON.stringify(exp[at])).slice(0, 200)}, got ${String(JSON.stringify(got[at])).slice(0, 200)})`);
});
const k = (pages) => pages.map((p) => p.kind + (p.ch === null ? '' : p.ch)).join(' ');
const small = {cols: 10, rows: 3, cap_cols: 3, indent: 2};
const ch = (t, n, pic) => ({title: t, paras: ['word '.repeat(n).trim()], ...(pic === undefined ? {} : {pic})});
must(k(M.paginate({title: 'B', chapters: [ch('One', 2), ch('Two', 9)]}, small)) === 'title text0 text0 text1 text1 text1 end', `no pictures: the title page, each chapter on fresh pages of 3 rows (its title, a blank row, then the text), the end (got ${k(M.paginate({title: 'B', chapters: [ch('One', 2), ch('Two', 9)]}, small))})`);
const pp = M.paginate({title: 'B', chapters: [ch('One', 2, null), ch('Two', 9, null)]}, small);
must(k(pp) === 'endpaper title pic0 text0 text0 blank1 pic1 text1 text1 text1 end', `with pictures: endpaper and title, each chapter's picture on a left page facing its first page, a blank right page before a chapter that would open on the left (got ${k(pp)})`);
must(pp.every((p) => Array.isArray(p.rows)) && same(pp[0].rows, []) && pp[0].ch === null && pp[2].ch === 0, 'every page has rows (empty but on text pages) and ch (null for the endpaper, title and end)');
must(throws(() => M.paginate({title: 'Nothing', chapters: []}, small), /Nothing/), 'a book with no chapters throws naming it');
} catch (x) { failed++; console.log(`FAIL step-793: ${x && x.message}`); }
console.log(failed ? 'FAIL step-793' : 'PASS step-793'); process.exit(failed ? 1 : 0);
