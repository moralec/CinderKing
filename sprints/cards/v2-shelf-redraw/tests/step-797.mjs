// step 797 (pages/reader.js part 3, the page turn): node plans/v2-shelf-redraw/tests/step-797.mjs   (in the build folder; exit 0 = pass; about 40 s)
// Node with stand-ins and the game's own clock on a time the test moves: the turning sheet frame by frame (the mock-up's four frames of
// 60 ms). Then the real game played with real keys: the bookshelf of Rowan's house, A, the page turn caught in flight, Right to the end,
// Left, B back to the shelf, another book, B, B, and Rowan walks again.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-797: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-797: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const dog = setTimeout(() => { console.log('FAIL step-797: the test froze (no answer in 150 s)'); process.exit(1); }, 150000);
let g = null;
try {
const {mkEngine, texts, rects, flush, toShelf, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-shelf-redraw/tests/engine.mjs')).href);
const R = await load('pages/reader.js');
const {makeClock} = await load('core/clock.js');
const hc = F.handClock(makeClock);
const e = await mkEngine({clock: hc.clock});
const total = (await load('core/bookpages.js')).paginate(e.content.pack.texts['book-aldermoor'], e.content.layouts.book).length;
R.openBook(e, {shelf: ['book-aldermoor', 'book-wardens-greenway', 'book-hearth']}); await flush();
e.input.press('a'); await flush();
const sheet = () => rects(e).filter((r) => r[4] === '#ece8d2');
const lines = () => rects(e).filter((r) => r[4] === '#d4ceb4');
const shadow = () => rects(e).filter((r) => r[4] === '#000000');
const count = (n) => texts(e).some((t) => t.str === `${n} / ${total}` && t.y === 210);
must(sheet().length === 0, 'no sheet before a turn');
e.input.press('right'); await flush();
must(same(sheet(), [[161, 3, 103, 220, '#ece8d2', 1]]), `Right, frame 1: the right page lifts: a sheet 103 px wide from the spine (got ${JSON.stringify(sheet())})`);
must(lines().length === 19 && same(lines()[0], [164, 15, 97, 1, '#d4ceb4', 1]) && same(lines()[18], [164, 195, 97, 1, '#d4ceb4', 1]), `with 19 faint rows of text (got ${JSON.stringify([lines().length, lines()[0], lines()[18]])})`);
must(rects(e).some((r) => same(r, [263, 3, 1, 220, '#a89c7c', 1])) && same(shadow(), [[264, 4, 3, 218, '#000000', 0.28]]), `its free edge dark, a shadow beyond it (got ${JSON.stringify(shadow())})`);
must(texts(e).some((t) => t.str === 'The Star That' && t.y === 12) && !count(3), 'under it: the new right page (chapter 1), the endpaper still on the left');
const r1 = rects(e), spine = r1[r1.length - 1];
must(same(spine, [159, 3, 2, 220, '#a89c7c', 1]), 'the spine is drawn over the sheet');
e.input.press('right'); e.input.press('b'); await flush();
must(e.input.top().name === 'page:book' && sheet().length === 1, 'keys do nothing while a page is in the air');
await hc.advance(60);
must(same(sheet(), [[161, 3, 51, 220, '#ece8d2', 1]]), `frame 2: 51 px, still on the right (got ${JSON.stringify(sheet())})`);
await hc.advance(60);
must(same(sheet(), [[108, 3, 51, 220, '#ece8d2', 1]]) && rects(e).some((r) => same(r, [108, 3, 1, 220, '#a89c7c', 1])) && same(shadow(), [[105, 4, 3, 218, '#000000', 0.28]]), `frame 3: over the spine, 51 px on the left, its free edge and shadow on the left (got ${JSON.stringify([sheet(), shadow()])})`);
await hc.advance(60);
must(same(sheet(), [[56, 3, 103, 220, '#ece8d2', 1]]), `frame 4: 103 px on the left (got ${JSON.stringify(sheet())})`);
await hc.advance(60);
must(sheet().length === 0 && lines().length === 0 && count(3) && count(4) && e.draw.live().some((h) => h.kind === 'image'), 'after 4 x 60 ms the turn is done: pages 3-4, the picture on the left');
must(!texts(e).some((t) => t.str === 'B: close   </>: turn'), 'and the hint is gone');
e.input.press('left'); await flush();
must(same(sheet(), [[56, 3, 103, 220, '#ece8d2', 1]]) && texts(e).some((t) => t.str === 'The Star That') && !e.draw.live().some((h) => h.kind === 'image'), `Left, frame 1: the left page lifts (103 px on the left); under it the title page's left side (the endpaper) and the old right page (got ${JSON.stringify(sheet())})`);
await hc.advance(60); must(same(sheet(), [[108, 3, 51, 220, '#ece8d2', 1]]), 'Left, frame 2');
await hc.advance(60); must(same(sheet(), [[161, 3, 51, 220, '#ece8d2', 1]]), 'Left, frame 3: over the spine to the right');
await hc.advance(60); must(same(sheet(), [[161, 3, 103, 220, '#ece8d2', 1]]), 'Left, frame 4');
await hc.advance(60);
must(sheet().length === 0 && texts(e).some((t) => t.str === 'B: close   </>: turn'), 'Left done: back on the first spread, with its hint');
e.input.press('left'); await flush();
must(sheet().length === 0, 'Left on the first spread does not turn');
// the real game, with real keys
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
g = await openReal(); await g.idle(10000);
await toShelf(g);
await g.press('Space'); await g.wait(600);
await g.ev(`const seen = []; window.__seen = seen; const t0 = performance.now();
  (async () => { while (performance.now() - t0 < 900) { for (const d of __main.engine.draw.drawn()) if (d.kind === 'rect' && d.y === 3 && d.h === 220 && d.w > 2 && !seen.includes(d.x + ':' + d.w)) seen.push(d.x + ':' + d.w);
    await new Promise((r) => setTimeout(r, 5)); } })(); return 1;`);
await g.press('ArrowRight'); await g.wait(1000);
const seen = await g.ev('return window.__seen;');
must(['161:103', '161:51', '108:51', '56:103'].every((s) => seen.includes(s)), `Right in the real game shows the four frames of the turning sheet (seen ${JSON.stringify(seen)})`);
let t = await g.texts();
must(t.includes(`3 / ${total}`) && t.includes('The Star That'), 'and lands on pages 3-4');
for (let i = 0; i < Math.ceil(total / 2) + 1; i++) { await g.press('ArrowRight'); await g.wait(350); }
t = await g.texts();
must(t.length === 0 || !t.some((s) => / \/ /.test(s)), `Right in the real game stops at the plain last page (texts ${JSON.stringify(t)})`);
await g.press('ArrowLeft'); await g.wait(500);
must((await g.texts()).some((s) => s === `${total - 2} / ${total}`), 'Left turns back');
await g.press('Escape'); await g.wait(400);
await g.press('ArrowDown'); await g.wait(200); await g.press('Space'); await g.wait(600);
t = await g.texts();
must(t.includes("The Warden's Book") && t.includes('B: close   </>: turn'), `Down and A open The Warden's Book of the Greenway (texts ${JSON.stringify(t)})`);
await g.press('ArrowRight'); await g.wait(500);
must((await g.texts()).includes('The Greenway'), 'Right turns its pages (to chapter 1)');
await g.press('Escape'); await g.wait(400);
must((await g.texts()).includes('The bookshelf'), 'Escape (B) closes it back to the shelf');
await g.press('Escape'); await g.wait(400);
const before = await g.ev('return JSON.stringify(__main.engine.state.at)');
await g.press('ArrowDown'); await g.wait(500);
const after = await g.ev('return JSON.stringify(__main.engine.state.at)');
must(await g.ev('return __main.engine.input.top().name === "walk"') && before !== after, `B on the shelf closes the page and Rowan walks again (${before} -> ${after})`);
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-797: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/reader.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/reader.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-797: pages/reader.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-797' : 'PASS step-797'); process.exit(failed ? 1 : 0);
