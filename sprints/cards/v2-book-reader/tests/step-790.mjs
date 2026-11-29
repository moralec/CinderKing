// step 790 (data, for Claude: the story compiler is Python): node plans/v2-book-reader/tests/step-790.mjs   (in the build folder; exit 0 = pass)
// The build's data/books.json and the pack data/story/P.json hold the approved book 1 (12 chapters, word for word, a picture per chapter)
// in the reader's new shape; the other two books keep their text; the bookshelf opens the reader's shelf; the picture is in assets/books/.
// Then the compiler itself: `tools/story/compile.py P --emit engine` in the repo (CK_REPO, default /home/moralec/Work/CinderKing) must write
// exactly these two files, and the compiler's own tests must pass.
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import {execFileSync} from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-790: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const here = (rel) => path.resolve(process.cwd(), rel);
const rd = (rel) => { try { return JSON.parse(fs.readFileSync(here(rel), 'utf8')); } catch (e) { must(false, `${rel} is not valid JSON: ${e.message}`); return null; } };
const REPO = process.env.CK_REPO || '/home/moralec/Work/CinderKing';
try {
const want = rd('plans/v2-book-reader/assets/book-1.json'), before = rd('plans/v2-book-reader/assets/books-before.json');
const pack = rd('data/story/P.json');
// 29 Nov (design systems-before-ch1 piece 1): data/books.json is gone; the books are the pack's texts, read from their drafts
const books = pack && {list: Object.entries(pack.texts || {}).map(([id, v]) => ({id, ...v}))};
must(!fs.existsSync(here('data/books.json')), 'data/books.json is gone (the pack\'s texts are the books)');
// a chapter's picture: dev/book-pics/<slug>.png when it exists (each chapter's slug is its `pic` in assets/book-1.json: the names the
// pictures are painted under), copied to assets/books/<slug>.png and named with its size; null (a framed placeholder) while it is not there
const pngSize = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const picFor = (slug) => { const f = here('dev/book-pics/' + slug + '.png'); if (!fs.existsSync(f)) return null; const [w, h] = pngSize(f); return {src: 'assets/books/' + slug + '.png', w, h}; };
const FIXED_28 = ['The Barrow Kings', 'The Dwarves of Karn Doruhl', 'Thornreach, the Kingdom of Roads', 'The Night of Ash', 'The Champion and the Mountain', 'The Gods and Their Days'];   // book 1 chapters changed by the playthrough fixes approved 28 Nov ("the book says" removed; story/drafts/PLAYTHROUGH-FIXES.md): not the mock-up's any more
if (books) {
  const list = books.list || [];
  must(same(list.slice(0, 3).map((b) => b.id), ['book-aldermoor', 'book-wardens-greenway', 'book-hearth']), `the three books first, in order (28 Nov: Orwyn's library adds more after them) (got ${JSON.stringify(list.map((b) => b.id))})`);
  const b1 = list[0] || {};
  must(b1.title === want.title && b1.blurb === want.blurb && same(Object.keys(b1), ['id', 'title', 'blurb', 'chapters']), 'book 1 keeps its id, title and blurb');
  const ch = b1.chapters || [];
  must(ch.length === 12, `book 1 has the 12 approved chapters (got ${ch.length})`);
  want.chapters.forEach((w, i) => {
    const c = ch[i] || {};
    must(same(Object.keys(c), ['title', 'paras', 'pic']), `book 1 chapter ${i + 1} is {title, paras, pic} (got ${JSON.stringify(Object.keys(c))})`);
    must(c.title === w.title, `book 1 chapter ${i + 1} is "${w.title}" (got ${JSON.stringify(c.title)})`);
    if (FIXED_28.includes(w.title)) return;   // checked word for word against the draft by tools/story/tests (test_every_book_line_is_a_quote_of_its_draft)
    const bad = w.paras.findIndex((p, k) => !c.paras || c.paras[k] !== p);
    must(bad < 0 && c.paras.length === w.paras.length, `"${w.title}": ${w.paras.length} paragraphs, word for word as story/drafts/BOOK-1-childs-history.md (first difference at paragraph ${bad + 1}: ${JSON.stringify(c.paras && c.paras[bad])})`);
    const pw = picFor(w.pic);
    must(same(c.pic, pw), `"${w.title}": pic is ${JSON.stringify(pw)} (got ${JSON.stringify(c.pic)})`);
    if (pw) { const a = here(pw.src), d = here('dev/book-pics/' + w.pic + '.png');
      must(fs.existsSync(a) && fs.readFileSync(a).equals(fs.readFileSync(d)), `${pw.src} is a copy of dev/book-pics/${w.pic}.png`);
      must(pw.w <= 140 && pw.h <= 180, `${pw.src} fits the picture frame of 140 x 180 (it is ${pw.w} x ${pw.h})`); }
  });
  for (const k of [1, 2]) {
    const b = list[k] || {}, o = before.list[k];
    must(b.title === o.title && b.blurb === o.blurb && same(Object.keys(b), ['id', 'title', 'blurb', 'chapters']), `${o.id} keeps its title and blurb`);
    if (k === 1) continue;   // book 2 grew to its 12 approved chapters (author, 28 Nov): checked by the compiler's tests
    // the Hearth Book's "The Day of the Dead" lost "the book says" (28 Nov, the playthrough fixes' rule; its draft is the source now)
    const keep = (cs) => cs.filter((c) => !(o.id === 'book-hearth' && c.title === 'The Day of the Dead'));
    must(same(keep(b.chapters), keep(o.chapters.map((c) => ({title: c.title, paras: c.pages})))) && b.chapters.length === o.chapters.length, `${o.id}: its three chapters keep their text, each one paragraph, no pic (got ${JSON.stringify(b.chapters).slice(0, 160)})`);
  }
}
if (pack && books) {
  const shelf = (pack.things || []).find((t) => t.id === 'bookshelf');
  must(shelf && shelf.at === 'rowan-house#bookshelf' && same(shelf.says, [{do: [{open: 'book', with: {shelf: ['book-aldermoor', 'book-wardens-greenway', 'book-hearth']}}]}]),
    `the bookshelf opens the reader's shelf of the three books (got ${JSON.stringify(shelf && shelf.says)})`);
  must(!JSON.stringify(pack).includes('"text":"book-'), 'no book is opened alone any more (the shelf opens them)');
}
must(fs.existsSync(here('dev/book-pics/star-that-fell.png')) && fs.existsSync(here('assets/books/star-that-fell.png')), 'chapter 1\'s picture assets/books/star-that-fell.png is there');
// the compiler writes these same files
if (!fs.existsSync(path.join(REPO, 'tools/story/compile.py'))) must(false, `no compiler at ${REPO}/tools/story/compile.py (set CK_REPO)`);
else {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'v2br-790-'));
  let ok = true;
  try { execFileSync('python3', [path.join(REPO, 'tools/story/compile.py'), 'P', '--emit', 'engine', '--root', REPO, '--out', out], {stdio: 'pipe', timeout: 300000}); }
  catch (e) { ok = false; must(false, `compile.py P --emit engine failed: ${String(e.stdout || '').slice(-300)} ${String(e.stderr || '').slice(-300)}`); }
  if (ok) {
    const eq = (a, b) => fs.existsSync(a) && fs.readFileSync(a).equals(fs.readFileSync(b));
    must(!fs.existsSync(path.join(out, 'books.json')), 'compile.py P --emit engine writes no books.json any more');
    must(eq(path.join(out, 'P.json'), here('data/story/P.json')), 'compile.py P --emit engine writes exactly the build\'s data/story/P.json');
  }
  fs.rmSync(out, {recursive: true, force: true});
  try { execFileSync('python3', ['-m', 'unittest', 'discover', '-s', path.join(REPO, 'tools/story/tests')], {cwd: REPO, stdio: 'pipe', timeout: 600000}); }
  catch (e) { must(false, `the compiler's tests fail (python3 -m unittest discover -s tools/story/tests): ${String(e.stderr || '').split('\n').filter((l) => /^(FAIL|ERROR):/.test(l)).slice(0, 6).join('; ')}`); }
}
} catch (x) { failed++; console.log(`FAIL step-790: ${x && x.message}`); }
console.log(failed ? 'FAIL step-790' : 'PASS step-790'); process.exit(failed ? 1 : 0);
