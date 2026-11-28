// step 795 (pages/reader.js part 1, the bookshelf): node plans/v2-shelf-redraw/tests/step-795.mjs   (in the build folder; exit 0 = pass; about 30 s)
// Node with stand-ins on the build's data, then the real game in headless Chromium: Rowan walks to the bookshelf of his house, A on it,
// and the shelf is compared with the approved mock-up's shelf.png at every pixel.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-795: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-795: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await Promise.race([p.then(() => 'resolved'), new Promise((ok) => setTimeout(() => ok('pending'), 1500))]); return false; } catch (e) { return re.test(e && e.message); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-shelf-redraw/assets', rel);
const dog = setTimeout(() => { console.log('FAIL step-795: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
let g = null;
try {
const {mkEngine, texts, rects, flush, toShelf} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-shelf-redraw/tests/engine.mjs')).href);
const R = await load('pages/reader.js');
must(typeof R.openBook === 'function' && typeof R.openCover === 'function', 'pages/reader.js exports openBook and still openCover');
const ids = ['book-aldermoor', 'book-wardens-greenway', 'book-hearth'];
const e0 = await mkEngine();
must(await rejects(R.openBook(e0, {shelf: ['book-aldermoor', 'no-such-book']}), /no-such-book/), 'a shelf naming a book the pack does not have rejects naming it');
must(e0.input.top().name === 'walk' && e0.draw.live().length === 0 && e0.text.live().length === 0, 'and nothing was pushed or drawn');
const e = await mkEngine();
const p = R.openBook(e, {shelf: ids}); let res = 'open'; p.then(() => { res = 'closed'; }); await flush();
must(e.input.top() && e.input.top().name === 'page:book', `the mode "page:book" is pushed (top ${JSON.stringify(e.input.top() && e.input.top().name)})`);
must(e.hud.calls[0] === 'hide', 'the HUD is hidden');
must(e.draw.live().every((h) => h.layer === 'page') && e.text.live().every((h) => h.layer === 'page'), 'everything is on the layer "page"');
const r = rects(e);
must(same(r.slice(0, 4), [[0, 0, 320, 240, '#181410', 1], [8, 8, 304, 224, '#8a4a1c', 1], [10, 10, 300, 220, '#f8f8e8', 1], [22, 33, 104, 1, '#d0c8a8', 1]]),
  `first the dark table, the brown frame, the paper and the rule under the heading (got ${JSON.stringify(r.slice(0, 4))})`);
const icon = (y, c, d) => [[25, y, 11, 14, d, 1], [26, y, 10, 13, c, 1], [26, y + 12, 10, 2, '#f8f8e8', 1], [26, y + 13, 10, 1, '#d0c8a8', 1], [27, y, 1, 12, d, 1], [30, y + 3, 4, 1, '#e8c070', 1]];
const wantIcons = [...icon(47, '#7a2e1e', '#4e1a10'), ...icon(71, '#2e5430', '#1a321c'), ...icon(95, '#8a5a1e', '#5a3810')];
must(same(r.slice(4), wantIcons), `then a book icon per book in its cover colours (layouts.book.icon, .covers) (got ${JSON.stringify(r.slice(4))})`);
const T = (str, x, y, ink) => ({str, x, y, ink, scale: 1});
const shelfTexts = (pick, about) => [T('The bookshelf', 22, 22, '#8a4a1c'), T('▶', 14, 50 + pick * 24, '#203020'), ...ids.map((id, i) => T(e.content.pack.texts[id].title, 40, 50 + i * 24, '#203020')),
  ...about.map((a, n) => T(a, 24, 136 + n * 10, '#7a6a54')), T('A: open', 24, 212, '#8c8474')].sort((a, b) => a.y - b.y || a.x - b.x);
must(same(texts(e), shelfTexts(0, ['A small schoolbook with a cracked', 'spine.'])), `the heading, the cursor on the first book, the three titles, the first book's line (its blurb in rows of 34 letters) and "A: open" (got ${JSON.stringify(texts(e))})`);
e.input.press('down'); await flush();
must(same(texts(e), shelfTexts(1, ["Your father's old warden's book.", 'Green leather, dusty along the', 'top. You have never really opened', 'it.'])), `Down: the cursor on the second book and its line (got ${JSON.stringify(texts(e).filter((t) => t.y === 74 || t.y >= 136))})`);
must(rects(e).length === 22, `the shelf is drawn once, not over the old one (${rects(e).length} rectangles)`);
e.input.press('up'); e.input.press('up'); await flush();
must(texts(e).some((t) => t.str === '▶' && t.y === 98) && texts(e).some((t) => t.y === 136 && t.str.startsWith('Sayings of Mother Hesk')), 'Up from the first book goes round to the last');
e.input.press('left'); e.input.press('right'); await flush();
must(res === 'open' && e.input.top().name === 'page:book', 'Left and Right do nothing on the shelf');
e.input.press('b'); await flush();
must(res === 'closed', 'B on the shelf closes it');
must(e.draw.live().length === 0 && e.text.live().length === 0 && e.input.top().name === 'walk' && e.hud.calls[e.hud.calls.length - 1] === 'show', 'and everything is freed, the mode off, the HUD back');
// the real game: A on the bookshelf of Rowan's house
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-shelf-redraw/tests/pics.mjs')).href);
g = await openReal(); await g.idle(10000);
await toShelf(g);
must(await g.ev('return __main.engine.input.top().name === "page:book"'), 'A on the bookshelf of Rowan\'s house opens the shelf page (no "Which book?" box)');
await g.wait(300);
const s = await PX.shot(g), m = PX.mock(asset('shelf.png')); const bad = [];
for (let y = 0; y < 240; y++) for (let x = 0; x < 320; x++) if (!PX.near(s.at(x, y), m.at(x, y), 12)) bad.push([x, y]);
must(bad.length < 20, `the shelf is the approved shelf.png (${bad.length} pixels differ, e.g. ${bad.slice(0, 5).map(([x, y]) => `(${x},${y}) ${s.at(x, y).slice(0, 3)} vs ${m.at(x, y).slice(0, 3)}`).join('; ')})`);
await g.press('ArrowDown'); await g.wait(200);
must((await g.texts()).includes('Green leather, dusty along the'), 'Down shows the second book\'s line in the real game');
await g.press('Escape'); await g.wait(400);
must(await g.ev('return __main.engine.input.top().name === "walk"'), 'Escape (B) closes the shelf: Rowan walks again');
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-795: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/reader.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/reader.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-795: pages/reader.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-795' : 'PASS step-795'); process.exit(failed ? 1 : 0);
