// step 792 (core/bookpages.js part 1): node plans/v2-book-reader/tests/step-792.mjs   (in the build folder; exit 0 = pass)
// chapterRows(chapter, L): a chapter as the rows the approved mock-up prints (dev/book-mock.js paginate, two pages), checked against
// assets/pages-expected.json (the mock-up's own output for the build's three books) and a few small cases.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-792: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-792: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rd = (rel) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8'));
const throws = (f, re) => { try { f(); return false; } catch (e) { return re.test(e && e.message); } };
try {
const M = await load('core/bookpages.js');
must(typeof M.chapterRows === 'function', 'core/bookpages.js must export chapterRows');
const L = rd('data/layouts.json').book, books = Object.entries(rd('data/story/P.json').texts).map(([id, v]) => ({id, ...v})), want = rd('plans/v2-book-reader/assets/pages-expected.json');   // the pack's books (data/books.json gone, 29 Nov)
const FIXED_28 = ['The Barrow Kings', 'The Dwarves of Karn Doruhl', 'Thornreach, the Kingdom of Roads', 'The Night of Ash', 'The Champion and the Mountain', 'The Gods and Their Days'];   // book 1 chapters changed by the playthrough fixes approved 28 Nov ("the book says" removed; story/drafts/PLAYTHROUGH-FIXES.md): not the mock-up's any more
books.slice(0, want.length).forEach((b, bi) => b.id === 'book-wardens-greenway' || b.chapters.forEach((ch, ci) => { if ((b.id === 'book-aldermoor' && FIXED_28.includes(ch.title)) || (b.id === 'book-hearth' && (ch.title === 'The Day of the Dead' || ci >= 3))) return;   // book 3: chapters 4-8 added 9 Dec (the author: "is too short"), not in the mock-up   // book 2: 12 chapters since 28 Nov, not the mock-up's
  const exp = want[bi].pages.filter((p) => p.kind === 'text' && p.ch === ci).flatMap((p) => p.rows);
  const got = M.chapterRows(ch, L);
  const at = exp.findIndex((r, i) => !same(r, got[i]));
  must(at < 0 && got.length === exp.length, `${b.id} "${ch.title}": ${exp.length} rows as the mock-up prints them (got ${got.length}; first difference at row ${at}: want ${JSON.stringify(exp[at])}, got ${JSON.stringify(got[at])})`);
}));
const T = (o) => ({text: '', col: 0, title: false, cap: null, ...o});
const small = {cols: 10, cap_cols: 3, indent: 2};
must(same(M.chapterRows({title: 'Bells and Moss', paras: ['Hello there old friend', 'Two more words']}, small),
  [T({text: 'Bells and', title: true}), T({text: 'Moss', title: true}), T({}), T({text: 'ello', col: 3, cap: 'H'}), T({text: 'there', col: 3}), T({text: 'old friend'}), T({text: 'Two more', col: 2}), T({text: 'words'})]),
  `a small chapter: the title centred-to-be in rows of 10, a blank row, the drop capital beside two rows that start 3 letters in, a later paragraph 2 letters in (got ${JSON.stringify(M.chapterRows({title: 'Bells and Moss', paras: ['Hello there old friend', 'Two more words']}, small))})`);
must(same(M.chapterRows({title: 'X', paras: ['A broken twig']}, small)[2], T({text: ' broken', col: 3, cap: 'A'})), 'a one-letter first word: the capital is the letter and the row starts with the space after it, as the mock-up does');
must(throws(() => M.chapterRows({title: 'Empty', paras: []}, small), /Empty/), 'a chapter with no paragraphs throws naming it');
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/bookpages.js'), 'utf8');
if (/^\s*import\b/m.test(src) || /\bwindow\.|\bdocument\.|\bPhaser\b|export default/.test(src)) must(false, 'core/bookpages.js imports nothing and uses no browser thing and no default export (D0)');
} catch (x) { failed++; console.log(`FAIL step-792: ${x && x.message}`); }
console.log(failed ? 'FAIL step-792' : 'PASS step-792'); process.exit(failed ? 1 : 0);
