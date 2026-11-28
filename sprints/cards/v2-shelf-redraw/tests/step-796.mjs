// step 796 (pages/reader.js part 2, the open book): node plans/v2-shelf-redraw/tests/step-796.mjs   (in the build folder; exit 0 = pass; about 40 s)
// Node with stand-ins on the build's data (a clock whose waits end at once), then the real game in headless Chromium: the bookshelf of
// Rowan's house, A, and the spreads compared with the approved mock-up's screenshots (draft-*.png) at every pixel, apart from the two
// marks of the mock-up itself (its grey "DRAFT" on the title page, its "2 PAGES" corner label).
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-796: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-796: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await Promise.race([p.then(() => 'resolved'), new Promise((ok) => setTimeout(() => ok('pending'), 1500))]); return false; } catch (e) { return re.test(e && e.message); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-shelf-redraw/assets', rel);
const dog = setTimeout(() => { console.log('FAIL step-796: the test froze (no answer in 150 s)'); process.exit(1); }, 150000);
let g = null;
try {
const {mkEngine, texts, rects, flush, toShelf} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-shelf-redraw/tests/engine.mjs')).href);
const R = await load('pages/reader.js');
const {paginate} = await load('core/bookpages.js');
const ids = ['book-aldermoor', 'book-wardens-greenway', 'book-hearth'];
const e = await mkEngine(); const W = e.text.width(' ');
const book1 = e.content.pack.texts['book-aldermoor'], pages1 = paginate(book1, e.content.layouts.book), total = pages1.length;
const cx = (x0, str) => x0 + Math.floor((154 - e.text.width(str)) / 2);   // centred on a page of 154 px starting at x0
const has = (str, x, y, ink, scale = 1) => texts(e).some((t) => t.str === str && t.x === x && t.y === y && (ink === undefined || t.ink === ink) && t.scale === scale);
const p = R.openBook(e, {shelf: ids}); let res = 'open'; p.then(() => { res = 'closed'; }); await flush();
e.input.press('a'); await flush();
// the first spread: the endpaper (left) and the title page (right)
let r = rects(e);
must(same(r.slice(0, 6), [[0, 0, 320, 240, '#181410', 1], [1, 1, 318, 226, '#4e1a10', 1], [2, 2, 316, 224, '#7a2e1e', 1], [315, 5, 1, 218, '#a89c7c', 1], [316, 6, 1, 218, '#d0c8a8', 1], [317, 7, 1, 218, '#a89c7c', 1]]),
  `the table, the book's cover in its colours, and the three page edges on the right (nothing read yet) (got ${JSON.stringify(r.slice(0, 6))})`);
must(same(r.slice(6, 14), [[5, 4, 154, 218, '#f8f8e8', 1], [157, 4, 2, 218, '#f0eedc', 1], [155, 4, 2, 218, '#e6e2c8', 1], [153, 4, 2, 218, '#d8d2b2', 1], [161, 4, 154, 218, '#f8f8e8', 1], [161, 4, 2, 218, '#f0eedc', 1], [163, 4, 2, 218, '#e6e2c8', 1], [165, 4, 2, 218, '#d8d2b2', 1]]),
  `the two pages, each shaded in three steps toward the spine (got ${JSON.stringify(r.slice(6, 14))})`);
must(same(r.slice(14), [[214, 88, 48, 1, '#8a4a1c', 1], [236, 86, 4, 5, '#8a4a1c', 1], [237, 87, 2, 3, '#f8f8e8', 1], [159, 3, 2, 220, '#a89c7c', 1]]), `the title page's ornament, then the spine over all (got ${JSON.stringify(r.slice(14))})`);
must(has("A Child's History", cx(161, "A Child's History"), 60, '#8a4a1c') && has('of Aldermoor', cx(161, 'of Aldermoor'), 70, '#8a4a1c'), `the title page: the title in brown, centred, in rows of 17 letters (texts ${JSON.stringify(texts(e))})`);
must(has('B: close   </>: turn', 6, 230, '#a89c84') && texts(e).length === 3, `and the hint under the book, nothing else (no page count on the endpaper or the title page) (texts ${JSON.stringify(texts(e).map((t) => t.str))})`);
must(e.screen.calls.some((c) => c.key === 'book:assets/books/star-that-fell.png' && c.url === 'assets/books/star-that-fell.png'), 'the chapters\' pictures are loaded when the book opens (key "book:" + src)');
// Right: chapter 1's opening spread, its picture on the left page
e.input.press('right'); await flush();
const img = e.draw.live().find((h) => h.kind === 'image');
must(img && img.key === 'book:assets/books/star-that-fell.png' && img.x === 17 && img.y === 17, `Right: chapter 1's picture centred on the left page (got ${JSON.stringify(img && [img.key, img.x, img.y])})`);
must(has('The Star That', cx(161, 'The Star That'), 12, '#8a4a1c') && has('Fell', cx(161, 'Fell'), 22, '#8a4a1c'), 'the chapter title in brown, centred on the right page');
must(has('L', 170, 43, '#8a4a1c', 2) && has('ong ago,', 170 + 3 * W, 42, '#203020') && has('before anyone', 170 + 3 * W, 52, '#203020') && has('counted the', 170, 62, '#203020'),
  `the drop capital at twice the size in brown, the two rows beside it 3 letters in, then the full rows (texts ${JSON.stringify(texts(e).slice(0, 8))})`);
must(has(`3 / ${total}`, cx(5, `3 / ${total}`), 210, '#7a6a54') && has(`4 / ${total}`, cx(161, `4 / ${total}`), 210, '#7a6a54'), `the page count at the foot of each page (texts ${JSON.stringify(texts(e).filter((t) => t.y === 210))})`);
must(!texts(e).some((t) => t.str === 'B: close   </>: turn'), 'the hint is only on the first spread');
// Right: the rest of chapter 1 facing a blank page; Right: chapter 2's opening spread: its picture, or a framed placeholder with its
// title until the picture exists
e.input.press('right'); await flush();
must(has(`5 / ${total}`, cx(5, `5 / ${total}`), 210) && !texts(e).some((t) => t.x > 160), `Right: chapter 1's second page on the left, a blank right page (chapter 2 opens on a spread of its own) (texts ${JSON.stringify(texts(e).filter((t) => t.x > 160))})`);
e.input.press('right'); await flush();
const c2 = book1.chapters[1];
if (c2.pic === null) {
  r = rects(e);
  must([[12, 17, 140, 180, '#a89c7c', 1], [13, 18, 138, 178, '#f8f8e8', 1], [15, 20, 134, 174, '#d0c8a8', 1], [16, 21, 132, 172, '#f0eedc', 1]].every((q) => r.some((x) => same(x, q))), `chapter 2 has no picture yet: a framed box of 140 x 180 on the left page (got ${JSON.stringify(r.filter((x) => x[2] >= 130))})`);
  must(has('The Spires in', cx(5, 'The Spires in'), 82, '#8c8474') && has('the Sand', cx(5, 'the Sand'), 92, '#8c8474') && has('(picture', cx(5, '(picture'), 112, '#8c8474') && has('to come)', cx(5, 'to come)'), 122, '#8c8474'),
    `holding its title in rows of 15, a gap, "(picture to come)", in grey, centred (texts ${JSON.stringify(texts(e).filter((t) => t.x < 160))})`);
} else {
  const im = e.draw.live().find((h) => h.kind === 'image');
  must(im && im.key === 'book:' + c2.pic.src && im.x === 5 + Math.floor((154 - c2.pic.w) / 2), `chapter 2's picture ${c2.pic.src} on the left page (got ${JSON.stringify(im && [im.key, im.x, im.y])})`);
}
must(has(`8 / ${total}`, cx(161, `8 / ${total}`), 210) && has('T', 170, 43, '#8a4a1c', 2), 'and chapter 2 starts on the right page');
// Left goes back; Right stops at the last spread
e.input.press('left'); await flush();
must(has(`5 / ${total}`, cx(5, `5 / ${total}`), 210), 'Left goes back a spread');
for (let i = 0; i < total; i++) { e.input.press('right'); await flush(); }
const last = total - 1 - ((total - 1) % 2);
r = rects(e);
must(same(r.slice(3, 6), [[4, 5, 1, 218, '#a89c7c', 1], [3, 6, 1, 218, '#d0c8a8', 1], [2, 7, 1, 218, '#a89c7c', 1]]), `at the end the three page edges are on the left (got ${JSON.stringify(r.slice(3, 6))})`);
must(pages1[last].kind === 'end' && texts(e).length === 0, `Right stops at the last spread (page ${last + 1} of ${total}: the plain end page, no words, no count) (texts ${JSON.stringify(texts(e).map((t) => t.str))})`);
e.input.press('left'); await flush();
must(has(`${last - 1} / ${total}`, cx(5, `${last - 1} / ${total}`), 210), 'Left from the end shows the spread before it');
// B: back to the shelf, the cursor on this book; then another book (no pictures: its title page on the left)
e.input.press('b'); await flush();
must(res === 'open' && has('The bookshelf', 22, 22) && has('▶', 14, 50), 'B closes the book back to the shelf, the cursor on the book it was');
e.input.press('down'); e.input.press('down'); e.input.press('a'); await flush();
must(has('The Hearth Book', cx(5, 'The Hearth Book'), 65, '#8a4a1c') && has('Why We Bury Our', cx(161, 'Why We Bury Our'), 12) && has('M', 170, 43, '#8a4a1c', 2) && has('2 / 6', cx(161, '2 / 6'), 210),
  `A opens The Hearth Book: a book without pictures has its title page on the left and chapter 1 on the right (texts ${JSON.stringify(texts(e).slice(0, 6))})`);
must(!e.draw.live().some((h) => h.kind === 'image'), 'and no picture');
e.input.press('b'); await flush(); e.input.press('b'); await flush();
must(res === 'closed' && e.draw.live().length === 0 && e.text.live().length === 0 && e.input.top().name === 'walk', 'B on the shelf closes the page, everything freed');
// a book opened alone ({text}): B closes it
const e2 = await mkEngine(); let r2 = 'open';
R.openBook(e2, {text: 'book-wardens-greenway'}).then(() => { r2 = 'closed'; }); await flush();
must(e2.input.top().name === 'page:book' && texts(e2).some((t) => t.str === "The Warden's" || t.str.startsWith("The Warden's")), `{text: id} opens that book at once (texts ${JSON.stringify(texts(e2).map((t) => t.str))})`);
e2.input.press('b'); await flush();
must(r2 === 'closed' && e2.input.top().name === 'walk' && e2.draw.live().length === 0, 'and B closes it (no shelf behind it)');
must(await rejects(R.openBook(await mkEngine(), {text: 'no-such-book'}), /no-such-book/), '{text} of a book the pack does not have rejects naming it');
// the real game, against the mock-up's screenshots
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-shelf-redraw/tests/pics.mjs')).href);
g = await openReal(); await g.idle(10000);
await toShelf(g);
const label = (x, y) => x >= 200 && y >= 228;                          // the mock-up's "2 PAGES"
const draft = (x, y) => label(x, y) || (x >= 214 && x < 264 && y >= 108 && y < 122);   // and its grey "DRAFT"
const compare = async (file, skip, what) => { await g.wait(300); const s = await PX.shot(g), m = PX.mock(asset(file)); const bad = [];
  for (let y = 0; y < 240; y++) for (let x = 0; x < 320; x++) if (!skip(x, y) && !PX.near(s.at(x, y), m.at(x, y), 12)) bad.push([x, y]);
  must(bad.length < 20, `${what} is the approved ${file} (${bad.length} pixels differ, e.g. ${bad.slice(0, 5).map(([x, y]) => `(${x},${y}) ${s.at(x, y).slice(0, 3)} vs ${m.at(x, y).slice(0, 3)}`).join('; ')})`); };
await g.press('Space'); await g.wait(600);
await compare('draft-title.png', draft, 'the first spread (endpaper, title page, hint)');
await g.press('ArrowRight'); await g.wait(600);
await compare('draft-picture-spread.png', label, 'chapter 1\'s opening spread with its picture');
await g.press('ArrowRight'); await g.wait(600); await g.press('ArrowRight'); await g.wait(600);
await compare('draft-placeholder-spread.png', c2.pic === null ? label : (x, y) => label(x, y) || x < 160, c2.pic === null ? 'chapter 2\'s opening spread (placeholder)' : 'chapter 2\'s first page');
const t1 = pages1.findIndex((pg, i) => i % 2 === 0 && pg.kind === 'text' && pg.ch === 1 && pages1[i + 1] && pages1[i + 1].kind === 'text' && pages1[i + 1].ch === 1);
for (let i = 6; i < t1; i += 2) { await g.press('ArrowRight'); await g.wait(600); }
await compare('draft-text-spread-1.png', label, `the text spread of chapter 2 (pages ${t1 + 1}-${t1 + 2})`);
await g.press('Escape'); await g.wait(400);
must((await g.texts()).includes('The bookshelf'), 'Escape (B) in the real game goes back to the shelf');
await g.press('Escape'); await g.wait(400);
must(await g.ev('return __main.engine.input.top().name === "walk"'), 'and Escape again closes it: Rowan walks again');
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-796: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/reader.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/reader.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-796: pages/reader.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-796' : 'PASS step-796'); process.exit(failed ? 1 : 0);
