// dev/book-mock-test.mjs - plays dev/book-mock.html (card CK-164 mock-up) in headless Chromium with real keys (tests/lib harness +
// driver). Run from anywhere: node game-v2/dev/book-mock-test.mjs   Screenshots (3x) go to board/designs/book-reader/draft-*.png
// (book 1 is now the DRAFT of the full schoolbook, with a picture page opening each chapter; the earlier shots of the approved
// three-chapter mock-up are kept as they were).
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
  const st = () => ev('const b = window.__book; return {screen: b.screen, pick: b.pick, book: b.book, layout: b.layout, page: b.page, total: b.total, turning: b.turning, drawn: b.drawn, kinds: b.pageKinds, chs: b.pageChapters, pics: b.pics, scale: b.scale};');
  const settle = () => D.waitFor(page, 'window.__book && !window.__book.turning', 3000);
  const key = async (k) => { await D.press(page, k); await D.wait(40); await settle(); await D.wait(40); };
  const shot = (name) => D.screenshot(page, path.join(SHOTS, 'draft-' + name));
  // go forward (Right) until the spread starting at page p shows (two pages: p is even)
  const goTo = async (p) => { for (let i = 0; i < 80 && (await st()).page < p; i++) await key('ArrowRight'); return (await st()).page === p; };
  // the canvas's own pixels inside a box: how many are the reader's ink or title brown (the printed picture)
  const inked = (x, y, w, h) => ev(`const d = document.getElementById('screen').getContext('2d').getImageData(${x}, ${y}, ${w}, ${h}).data; let ink = 0, brown = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i] === 0x20 && d[i + 1] === 0x30 && d[i + 2] === 0x20) ink++; if (d[i] === 0x8a && d[i + 1] === 0x4a && d[i + 2] === 0x1c) brown++; }
    return {ink, brown, all: d.length / 4};`);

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

  await key('Space');
  s = await st();
  ok(s.screen === 'book' && s.book === 0 && s.page === 0 && s.layout === 'spread', 'A opens A Child\'s History on its first spread');
  ok(s.drawn.includes('B: close   </>: turn') && s.drawn.includes('2 PAGES') && s.kinds[0] === 'endpaper' && s.kinds[1] === 'title' && seen(s, "A Child's History"), 'first spread: plain endpaper on the left, the title page on the right, hint line, corner label');
  ok(s.drawn.includes('DRAFT'), 'the title page is marked DRAFT (grey)');
  await shot('title.png');

  // The pictures: every chapter opens on a spread with its picture on the LEFT page and its first text page on the right.
  const chapters = await ev('return window.__book.books[0].chapters.map(c => ({title: c.title, pic: c.pic}));');
  const lay = await ev(`const pg = window.__book.paginate(0, 'spread'); return pg.map(p => ({kind: p.kind, ch: p.ch ?? null}));`);
  const picAt = chapters.map((c, ci) => lay.findIndex(p => p.kind === 'pic' && p.ch === ci));
  ok(picAt.every((p, ci) => p >= 0 && p % 2 === 0 && lay[p + 1].kind === 'text' && lay[p + 1].ch === ci && !lay.slice(0, p).some(q => q.kind === 'text' && q.ch === ci)),
    `two pages: all ${chapters.length} chapters open with their picture on a left page and their first page on the right (picture pages ${picAt.map(p => p + 1).join(', ')})`);
  ok(lay.every((p, i) => p.kind !== 'blank' || i % 2 === 1), 'two pages: a blank page only ever fills a right page (before a chapter that would start on the left)');
  const lay1 = await ev(`const pg = window.__book.paginate(0, 'single'); return pg.map(p => ({kind: p.kind, ch: p.ch ?? null}));`);
  ok(chapters.every((c, ci) => { const p = lay1.findIndex(q => q.kind === 'pic' && q.ch === ci); return p > 0 && lay1[p + 1].kind === 'text' && lay1[p + 1].ch === ci; }) && !lay1.some(p => p.kind === 'blank'),
    'one page: each chapter\'s picture is the page just before it, no blank pages');
  const textPages = chapters.map((c, ci) => lay.filter(p => p.kind === 'text' && p.ch === ci).length);
  console.log('text pages per chapter (two pages):', chapters.map((c, ci) => `${c.title}: ${textPages[ci]}`).join('; '));

  // The picture spread of chapter 1, The Star That Fell: the print on the left page, the chapter on the right.
  ok(await goTo(picAt[0]), 'Right reaches the opening spread of chapter 1 (pages ' + (picAt[0] + 1) + '-' + (picAt[0] + 2) + ')');
  s = await st();
  const star = s.pics.find(p => p.src && p.src.endsWith('star-that-fell.png'));
  ok(star && star.x >= 5 && star.x + star.w <= 159 && star.w <= 140 && star.h <= 180, 'the Star picture is drawn on the left page, within 140 x 180: ' + (star ? `${star.w}x${star.h} at ${star.x},${star.y}` : 'not drawn'));
  ok(seen(s, 'The Star That Fell') && seen(s, 'ong ago, before anyone counted the years'), 'the right page holds the chapter title and its first lines');
  const pix = star ? await inked(star.x, star.y, star.w, star.h) : {ink: 0, brown: 0, all: 1};
  ok(pix.ink > pix.all * 0.15 && pix.brown > 50, `the canvas shows the print in the reader's inks (ink ${pix.ink}, brown ${pix.brown} of ${pix.all} pixels)`);
  await shot('picture-spread.png');

  // Every chapter has its own print now (no placeholders): each picture file is set and drawn on its spread's left page.
  ok(chapters.every(c => c.pic) && new Set(chapters.map(c => c.pic)).size === chapters.length, `all ${chapters.length} chapters name their own picture`);
  const drawnAll = [];
  for (let ci = 0; ci < chapters.length; ci++) {
    await goTo(picAt[ci]); const q = await st(); const d = q.pics.find(p => p.src === chapters[ci].pic);
    if (d && d.x >= 5 && d.x + d.w <= 159 && d.w <= 140 && d.h <= 180) drawnAll.push(ci);
  }
  ok(drawnAll.length === chapters.length, `every chapter's print is drawn on its left page within 140 x 180 (${drawnAll.length} of ${chapters.length})`);
  for (let i = 0; i < 80 && (await st()).page > picAt[0]; i++) await key('ArrowLeft');   // back to chapter 1's spread
  ok(await goTo(picAt[1]), 'Right reaches the opening spread of chapter 2');
  s = await st();
  const spires = s.pics.find(p => p.src && p.src.endsWith('spires-in-the-sand.png'));
  ok(spires && !seen(s, '(picture to come)') && seen(s, 'The Spires in the Sand'), 'chapter 2: its print, no placeholder');
  await shot('chapter-2-spread.png');
  // Two text spreads: the middle of chapter 2, and the middle of The Night of Ash.
  const textSpread = (ci) => lay.findIndex((p, i) => i % 2 === 0 && p.kind === 'text' && p.ch === ci && lay[i + 1]?.kind === 'text' && lay[i + 1].ch === ci);
  ok(await goTo(textSpread(1)), 'a spread of text on both pages in chapter 2 (pages ' + (textSpread(1) + 1) + '-' + (textSpread(1) + 2) + ')');
  s = await st();
  ok(s.pics.length === 0 && s.drawn.includes(`${textSpread(1) + 1} / ${s.total}`) && s.drawn.includes(`${textSpread(1) + 2} / ${s.total}`), 'both pages are text with their page counts');
  await shot('text-spread-1.png');
  const ash = chapters.findIndex(c => c.title === 'The Night of Ash');
  ok(await goTo(textSpread(ash)), 'a text spread in The Night of Ash (pages ' + (textSpread(ash) + 1) + '-' + (textSpread(ash) + 2) + ')');
  await shot('text-spread-2.png');
  await key('Escape'); await key('Space');

  // A page-turn frame, slowed: reload with ?turnms=400, open, press Right and catch frame 1.
  await D.navigate(page, `http://127.0.0.1:${server.port}/dev/book-mock.html?turnms=400`);
  await D.waitFor(page, 'window.__book && window.__book.ready', 15000); await D.wait(100);
  await key('Space');
  await D.press(page, 'ArrowRight');
  const caught = await D.waitFor(page, 'window.__book.turnFrame === 1', 2000);
  ok(!!caught, 'a page turn shows its frames (caught frame 2 of 4)');
  await settle();
  s = await st();
  ok(s.page === 2 && !s.drawn.includes('B: close   </>: turn'), 'Right turns to the next spread (pages 3-4: the first picture spread); the hint is gone');
  await D.navigate(page, `http://127.0.0.1:${server.port}/dev/book-mock.html`);
  await D.waitFor(page, 'window.__book && window.__book.ready', 15000); await D.wait(100);
  await key('Space');

  // Forward to the end, and back.
  const total = (await st()).total;
  for (let i = 0; i < Math.ceil(total / 2) + 2; i++) await key('ArrowRight');
  s = await st();
  const last = total - 1 - ((total - 1) % 2);
  ok(s.page === last, `Right stops at the last spread (page ${s.page + 1} of ${total})`);
  ok(seen(s, '(end of the draft)'), 'the last page is the grey end-of-draft note');
  await shot('end.png');
  await key('ArrowLeft'); await key('ArrowLeft');
  s = await st();
  ok(s.page === last - 4, 'Left turns back two spreads');


  // Layout switch with Tab: the place is kept, the label changes.
  await key('Tab');
  s = await st();
  ok(s.layout === 'single' && s.drawn.includes('1 PAGE'), 'Tab switches to the single large page (label 1 PAGE)');
  ok(s.kinds[s.page] === 'text', 'the single page opens on a text page near the same place: page ' + (s.page + 1) + ' / ' + s.total);
  for (let i = 0, n = s.page; i < n + 2; i++) await key('ArrowLeft');
  s = await st();
  ok(s.page === 0, 'single: Left goes back to the title page');
  await key('ArrowRight');
  s = await st();
  ok(s.page === 1 && s.kinds[1] === 'pic' && s.pics.some(p => p.src && p.src.endsWith('star-that-fell.png')), 'single: Right shows chapter 1\'s picture on its own page');
  await key('ArrowRight');
  s = await st();
  ok(s.page === 2 && seen(s, 'The Star That Fell'), 'single: Right again shows chapter 1 on one page');
  await shot('single-page.png');
  await key('Tab');
  s = await st();
  ok(s.layout === 'spread' && s.page === picAt[0], 'Tab again: back to two pages, at the spread holding chapter 1 (its picture spread)');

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
