// step 896 (pages/reader.js, the shelf inline): node plans/v2-inline-pages/tests/step-896.mjs (build folder)
// The bookshelf in the inline frame (board/designs/inline-all "The bookshelf", approved 29 Nov): the item screen's ground, panel and
// strip; "THE BOOKSHELF"; one row a book (cursor, little cover, title); the chosen book's line in the strip, as many rows as it needs
// (at most the strip's); no keys line (the author, 29 Nov: B is universal). A opens the book, B there goes back to the shelf, B closes.
// Self-contained: the words and the layout are set here as the card's data-proposal has them.
const STEP = 'step-896';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
const dog = setTimeout(() => { console.log(`FAIL ${STEP}: no answer in 150 s`); process.exit(1); }, 150000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(200); } };
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const words = () => g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'page').map((t) => ({s: t.text, x: t.x, y: t.y, w: t.w}))`);
const boxes = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page' && d.kind === 'box').map((d) => [d.x, d.y, d.w, d.h])`);
const pageParts = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page').length + __main.engine.text.drawn().filter((t) => t.layer === 'page').length`);
// every word inside the panel or inside the strip
const inside = (w, P, S) => [P, S].some(([x, y, bw, bh]) => w.x >= x && w.x + (w.w || 0) <= x + bw && w.y >= y && w.y + 8 <= y + bh);
const noKeys = (ws) => !ws.some((w) => /\bB\b|START|\bA:/.test(w.s));
const LAY = {"note": "the bookshelf inline (card V2IP, board/designs/inline-all 'The bookshelf'): the item screen's panel and strip, the capitals title, one row a book (cursor, its little cover, its title); the chosen book's line in the strip, up to three rows; no keys line", "ground": "#d0d8c0", "panel": [4, 4, 312, 170], "strip": [4, 178, 312, 58], "title": [12, 12], "cursor_x": 12, "icon_x": 24, "name_x": 38, "top": 34, "row": 16, "lines": [[12, 186], [12, 198], [12, 210]], "about_cols": 37};
const WORDS = {"shelf": "THE BOOKSHELF", "open": "", "hint": ""};
try {
  await g.ev(`const c = __main.engine.content; c.layouts.book.bookshelf = ${J(LAY)}; Object.assign(c.texts.book, ${J(WORDS)}); return 1`);
  const SHELF = ['book-night-watch', 'book-herbs-greenway'];
  const B = await g.ev(`const t = __main.engine.content.pack.texts; return ${J(SHELF)}.map((id) => ({title: t[id].title, blurb: t[id].blurb}))`);
  const base = await pageParts();
  await g.ev(`window.__BK = 'open'; __main.engine.pages.openBook(__main.engine, {shelf: ${J(SHELF)}}).then(() => { window.__BK = 'closed'; }, (x) => { window.__BK = 'threw ' + x.message; }); return 1`);
  await g.wait(800);
  must(await top() === 'page:book', `the shelf is the top mode (got ${await top()})`);
  const bx = await boxes();
  must(bx.some((b) => J(b) === J(LAY.panel)) && bx.some((b) => J(b) === J(LAY.strip)), `the panel ${J(LAY.panel)} and the strip ${J(LAY.strip)} are drawn (boxes ${J(bx)})`);
  let ws = await words();
  const at = (s) => ws.find((w) => w.s === s);
  must(at(WORDS.shelf) && at(WORDS.shelf).x === LAY.title[0] && at(WORDS.shelf).y === LAY.title[1], `"${WORDS.shelf}" at ${J(LAY.title)} (${J(at(WORDS.shelf))})`);
  B.forEach((b, i) => must(ws.some((w) => w.s === b.title && w.x === LAY.name_x && w.y === LAY.top + i * LAY.row), `"${b.title}" on row ${i} at x ${LAY.name_x}`));
  const cur = () => ws.find((w) => w.x === LAY.cursor_x && w.y >= LAY.top);
  must(cur() && cur().y === LAY.top, `the cursor on the first book (${J(cur())})`);
  const stripText = () => ws.filter((w) => LAY.lines.some(([x, y]) => w.x === x && w.y === y)).sort((a, b) => a.y - b.y).map((w) => w.s).join(' ');
  must(stripText() === B[0].blurb, `the strip holds the first book's line "${B[0].blurb}" (got "${stripText()}")`);
  must(noKeys(ws), `no keys line (words ${J(ws.map((w) => w.s))})`);
  const out = ws.filter((w) => !inside(w, LAY.panel, LAY.strip));
  must(out.length === 0, `every word inside the panel or the strip (out: ${J(out)})`);
  await press('down'); ws = await words();
  must(cur() && cur().y === LAY.top + LAY.row, `down: the cursor on the second book (${J(cur())})`);
  must(stripText() === B[1].blurb, `and the strip holds its line (got "${stripText()}")`);
  // the longest line of any book in the game fits the strip's rows
  const fit = await g.ev(`const m = await import('/core/textfit.js'); const all = Object.values(__main.engine.content.pack.texts).filter((b) => b && b.blurb);
    return all.map((b) => [b.blurb.length, m.rows(b.blurb, ${LAY.about_cols}, ${LAY.about_cols}, 0).length]).sort((a, b) => b[1] - a[1])[0]`);
  must(fit && fit[1] <= LAY.lines.length, `the longest book line fits ${LAY.lines.length} rows of ${LAY.about_cols} (${J(fit)})`);
  await press('a'); await g.wait(500);
  must(!(await words()).some((w) => w.s === WORDS.shelf), 'A opens the book (the shelf title is gone)');
  await press('b'); await g.wait(400); ws = await words();
  must(at(WORDS.shelf) && cur() && cur().y === LAY.top + LAY.row, 'B in the book goes back to the shelf, the cursor where it was');
  await press('b'); await g.wait(400);
  must(await g.ev('return window.__BK') === 'closed' && await top() === 'walk', `B closes the shelf (${await g.ev('return window.__BK')}, top ${await top()})`);
  must(await pageParts() === base, `nothing left drawn (page parts ${base} -> ${await pageParts()})`);
  const errs = typeof g.errors === 'function' ? await g.errors() : (g.errors || []);
  must(errs.length === 0, `no page errors (${errs.slice(0, 2).join('; ')})`);
} catch (x) { must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close();
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
