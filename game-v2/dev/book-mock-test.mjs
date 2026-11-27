// dev/book-mock-test.mjs - plays dev/book-mock.html (card CK-164 mock-up) in headless Chromium with real keys (tests/lib harness +
// driver). Run from anywhere: node game-v2/dev/book-mock-test.mjs   Screenshots (3x) go to board/designs/book-reader/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAME = path.resolve(HERE, '..');
const REPO = path.resolve(GAME, '..');
const SUITE = path.join(REPO, 'tests', 'lib');
const D = await import(pathToFileURL(path.join(SUITE, 'driver.mjs')).href);
const H = await import(pathToFileURL(path.join(SUITE, 'harness.mjs')).href);
const SHOTS = path.join(REPO, 'board', 'designs', 'book-reader');
fs.mkdirSync(SHOTS, { recursive: true });
// keys the driver does not list
D.KEYS.Tab = { key: 'Tab', code: 'Tab', keyCode: 9 };
D.KEYS.X = { key: 'x', code: 'KeyX', keyCode: 88, text: 'x' };

const server = await H.serve(GAME);
const browser = await D.launch({ width: 960, height: 720 });
const results = [];
// a phrase drawn on screen, maybe wrapped over rows
const seen = (s, phrase) => s.drawn.join(' ').replace(/\s+/g, ' ').includes(phrase);
const ok = (cond, what) => { results.push([!!cond, what]); console.log((cond ? 'ok   ' : 'FAIL ') + what); };
let page;
try {
  page = await D.openPage(browser, `http://127.0.0.1:${server.port}/dev/book-mock.html`);
  const ev = (js) => D.evaluate(page, `(() => { ${js} })()`);
  const st = () => ev('const b = window.__book; return {screen: b.screen, pick: b.pick, book: b.book, layout: b.layout, page: b.page, total: b.total, turning: b.turning, drawn: b.drawn, kinds: b.pageKinds, scale: b.scale};');
  const settle = () => D.waitFor(page, 'window.__book && !window.__book.turning', 3000);
  const key = async (k) => { await D.press(page, k); await D.wait(40); await settle(); await D.wait(40); };
  const shot = (name) => D.screenshot(page, path.join(SHOTS, name));

  const booted = await D.waitFor(page, 'window.__book && (window.__book.ready || window.__book.error)', 15000);
  const err = await D.tryEval(page, 'window.__book && window.__book.error', null);
  ok(booted && !err, 'boots' + (err ? ': ' + err : ''));
  if (!booted || err) throw new Error('did not boot');
  await D.wait(100);

  // Layout facts for the report: pages per book per layout; every row fits its width; no word is cut.
  const facts = await ev(`const out = {}; const b = window.__book;
    for (const L of ['spread', 'single']) out[L] = b.books.map((bk, i) => { const pg = b.paginate(i, L); const cols = L === 'spread' ? 17 : 35;
      const rows = pg.flatMap(p => p.rows); const over = rows.filter(r => r.col + r.text.length > cols).length;
      const words = rows.filter(r => r.ink !== '#8a4a1c').map(r => (r.cap || '') + r.text).join(' ').split(/\\s+/).filter(Boolean);
      const src = bk.chapters.flatMap(c => c.paras).join(' ').split(' ');
      return { pages: pg.length, textPages: pg.filter(p => p.kind === 'text').length, over, maxRows: Math.max(...pg.map(p => p.rows.length)), sameWords: words.join(' ') === src.join(' ') }; });
    return out;`);
  console.log('pages:', JSON.stringify(facts));
  for (const L of ['spread', 'single']) facts[L].forEach((f, i) => ok(f.over === 0 && f.maxRows <= 19 && f.sameWords, `${L}: book ${i + 1} lays out in ${f.pages} pages, every row within its width, 19 rows at most, every word kept whole and in order`));

  let s = await st();
  ok(s.scale === 3, 'shown at 3x in a 960x720 window: ' + s.scale);
  ok(s.screen === 'shelf' && s.drawn.includes('The bookshelf') && s.drawn.includes("A Child's History of Aldermoor"), 'starts on the bookshelf with the three titles');
  await shot('shelf.png');

  await key('Space');
  s = await st();
  ok(s.screen === 'book' && s.book === 0 && s.page === 0 && s.layout === 'spread', 'A opens A Child\'s History on its first spread');
  ok(s.drawn.includes('B: close   </>: turn') && s.drawn.includes('2 PAGES') && seen(s, 'The Star That Fell'), 'first spread: hint line, corner label, chapter title');
  ok(s.drawn.includes('2 / ' + s.total), 'page count on the right page: 2 / ' + s.total);
  await shot('spread-1.png');

  // A page-turn frame, slowed: reload with ?turnms=400, open, press Right and catch frame 1.
  await D.navigate(page, `http://127.0.0.1:${server.port}/dev/book-mock.html?turnms=400`);
  await D.waitFor(page, 'window.__book && window.__book.ready', 15000); await D.wait(100);
  await key('Space');
  await D.press(page, 'ArrowRight');
  const caught = await D.waitFor(page, 'window.__book.turnFrame === 1', 2000);
  ok(!!caught, 'a page turn shows its frames (caught frame 2 of 4)');
  await shot('page-turn.png');
  await settle();
  s = await st();
  ok(s.page === 2 && !s.drawn.includes('B: close   </>: turn'), 'Right turns to the next spread (pages 3-4); the hint is gone');
  await D.navigate(page, `http://127.0.0.1:${server.port}/dev/book-mock.html`);
  await D.waitFor(page, 'window.__book && window.__book.ready', 15000); await D.wait(100);
  await key('Space');

  // Forward to the end, and back.
  const total = (await st()).total;
  for (let i = 0; i < 10; i++) await key('ArrowRight');
  s = await st();
  const last = total - 1 - ((total - 1) % 2);
  ok(s.page === last, `Right stops at the last spread (page ${s.page + 1} of ${total})`);
  ok(seen(s, '(more chapters to come)'), 'the last page is the grey placeholder');
  await shot('spread-end.png');
  await key('ArrowLeft'); await key('ArrowLeft');
  s = await st();
  ok(s.page === last - 4, 'Left turns back two spreads');
  await shot('spread-mid.png');

  // Layout switch with Tab: the place is kept, the label changes.
  await key('Tab');
  s = await st();
  ok(s.layout === 'single' && s.drawn.includes('1 PAGE'), 'Tab switches to the single large page (label 1 PAGE)');
  ok(s.kinds[s.page] === 'text', 'the single page opens on a text page near the same place: page ' + (s.page + 1) + ' / ' + s.total);
  for (let i = 0; i < 10; i++) await key('ArrowLeft');
  s = await st();
  ok(s.page === 0, 'single: Left goes back to the title page');
  await key('ArrowRight');
  s = await st();
  ok(s.page === 1 && seen(s, 'The Star That Fell'), 'single: Right shows chapter 1 on one page');
  await shot('single-page.png');
  await key('Tab');
  s = await st();
  ok(s.layout === 'spread' && s.page === 0, 'Tab again: back to two pages, at the spread holding chapter 1');

  // Close with B (Escape), then X too; reopen another book.
  await key('Escape');
  s = await st();
  ok(s.screen === 'shelf' && s.pick === 0, 'B (Escape) closes the book back to the shelf');
  await key('ArrowDown'); await key('ArrowDown');
  s = await st();
  ok(s.pick === 2, 'Down twice picks The Hearth Book');
  await key('Space');
  s = await st();
  ok(s.screen === 'book' && s.book === 2 && seen(s, 'Why We Bury Our Dead'), 'A opens The Hearth Book');
  await shot('hearth-book.png');
  await key('X');
  s = await st();
  ok(s.screen === 'shelf', 'X closes it too');
  await key('ArrowUp'); await key('Space');
  s = await st();
  ok(s.book === 1 && seen(s, 'Reading a Trail'), 'opens The Warden\'s Book of the Greenway');
  await key('Escape');

  ok(page.errors.length === 0, 'no page errors' + (page.errors.length ? ': ' + page.errors.join(' | ') : ''));
} catch (e) {
  ok(false, 'test threw: ' + e.message);
} finally {
  await D.close(browser);
  await server.close();
}
const failed = results.filter((r) => !r[0]).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
