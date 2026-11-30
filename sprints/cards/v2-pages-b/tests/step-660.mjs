// step 660 (pages/reader.js): node plans/v2-pages-b/tests/step-660.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-660: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-660: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const R = await load('pages/reader.js');
const TF = await load('core/textfit.js');
for (const f of ['openBook', 'openCover']) must(typeof R[f] === 'function', `pages/reader.js must export ${f}`);
const e0 = await mkEngine();
must(await rejects(R.openCover(e0, {id: 'no-cover'}), /no-cover/), 'a cover not in covers.json rejects naming it');
const e = await mkEngine(); const cover = e.content.covers.covers[0];
const p = R.openCover(e, {id: 'prologue'}); let closed = false; p.then(() => { closed = true; });
for (let i = 0; i < 10; i++) await F.flush();
must(e.input.top() && e.input.top().name === 'page:cover', `openCover pushes the mode "page:cover" (top: ${JSON.stringify(e.input.top() && e.input.top().name)})`);
must(e.hud.calls[0] === 'hide', 'the HUD is hidden');
const live = e.draw.live();
const bg = live[0]; must(bg && bg.kind === 'rect' && bg.x === 0 && bg.y === 0 && bg.w === 320 && bg.h === 240 && bg.colour === 0x000000 && bg.layer === 'page', `first a black rectangle over the screen (layouts.cover.back) (got ${JSON.stringify(bg && [bg.kind, bg.x, bg.y, bg.w, bg.h, bg.colour])})`);
must(e.screen.calls.some((c) => c.kind === 'image' && c.key === 'cover:prologue' && c.url === 'assets/covers/prologue.png'), 'the cover\'s picture is loaded as "cover:<id>" from its "image"');
const img = live.find((h) => h.kind === 'image' && h.key === 'cover:prologue');
must(img && img.x === 32 && img.y === 24, `and drawn whole at layouts.cover.image [32, 24] (the 256 x 192 picture in the middle) (got ${img && [img.x, img.y]})`);
const band = live.find((h) => h.kind === 'rect' && h.x === 36 && h.y === 28 && h.w === 248 && h.h === 32);
must(band && band.colour === 0x1a2432 && band.alpha === 0.75 && live.indexOf(band) > live.indexOf(img), `a see-through band over the picture's top for the words (layouts.cover.band) (got ${JSON.stringify(band && [band.colour, band.alpha])})`);
const at = (str, x, y, ink) => { const t = texts(e).find((t) => t.str === str); must(t && t.x === x && t.y === y && t.ink === ink, `"${str}" at [${x}, ${y}] in ${ink} (got ${JSON.stringify(t)})`); };
at('PROLOGUE', 46, 32, '#e0b060'); at('A Small Place', 46, 46, '#f8f0e0'); at('Every road begins at home.', 14, 224, '#d8d0c0');
const strip = live.find((h) => h.kind === 'rect' && h.x === 4 && h.y === 218 && h.w === 312 && h.h === 20);
must(strip && strip.colour === 0x0a101a, 'the line\'s dark strip at layouts.cover.line.rect');
must(same(e.state.seen.covers, ['prologue']), `the cover is remembered as seen (state.seen.covers) (got ${JSON.stringify(e.state.seen.covers)})`);
const press = async (k) => { e.input.press(k); for (let i = 0; i < 5; i++) await F.flush(); };
await press('b'); await press('down');
must(!closed && img && !img.destroyed, 'B and the arrows do nothing on a cover');
await press('a');
must(img.destroyed && !bg.destroyed, 'A turns from the cover to its chronicle: the picture, band and words go, the black stays');
TF.rows(cover.chronicle[0], 35, 35, 0).forEach((r, i) => at(r.text, 20 + (r.indent ? 8 : 0), 40 + 12 * i, '#d8d0c0'));
await press('a');
const r2 = TF.rows(cover.chronicle[1], 35, 35, 0);
at(r2[0].text, 20, 40, '#d8d0c0');
must(!texts(e).some((t) => t.str === TF.rows(cover.chronicle[0], 35, 35, 0)[0].text), 'A turns to the next chronicle page');
await press('a');
must(closed, 'A after the last chronicle page closes the cover');
must(e.draw.live().length === 0 && texts(e).length === 0 && e.input.top().name === 'walk' && e.hud.calls[e.hud.calls.length - 1] === 'show', 'everything freed, the mode off, the HUD back');
// a cover with no chronicle: A closes it at once; seen once only
const e2 = await mkEngine(); delete e2.content.covers.covers[0].chronicle; e2.state.seen.covers = ['prologue'];
const p2 = R.openCover(e2, {id: 'prologue'}); for (let i = 0; i < 10; i++) await F.flush(); e2.input.press('a'); await p2;
must(same(e2.state.seen.covers, ['prologue']) && e2.draw.live().length === 0, 'with no chronicle, A closes at once; a cover seen before is not added twice');
// in the browser: the cover against the approved picture, then the bookshelf's three books
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const st = await B.openStage();
try {
  await st.ev(`const R = await __stage.use('pages/reader.js'); window.__closed = false; R.openCover(__stage.engine, {id: 'prologue'}).then(() => { window.__closed = true; });`);
  await st.wait(400);
  const shot = await st.shot(), ref = B.readPng(asset('cover.png')), pic = B.readPng(asset('game/assets/covers/prologue.png'));
  const bad = [[1, 1], [318, 2], [10, 120], [310, 120], [160, 2], [200, 221], [8, 226]].filter(([x, y]) => !B.near(shot.at(x, y), ref.at(2 * x + 1, 2 * y + 1), 24));
  must(!bad.length, `the cover differs from cover.png at ${bad.map(([x, y]) => `(${x},${y}) ${shot.at(x, y).slice(0, 3)} vs ${ref.at(2 * x + 1, 2 * y + 1).slice(0, 3)}`).join('; ')}`);
  const off = [[100, 100], [200, 150], [20, 180], [240, 120]].filter(([x, y]) => !B.near(shot.at(32 + x, 24 + y), pic.at(x, y), 16));
  must(!off.length, `the picture is drawn whole at [32, 24] (differs at ${JSON.stringify(off)})`);
  const w = await st.ev(`return __stage.engine.text.drawn().map((t) => t.text)`);
  must(w.includes('PROLOGUE') && w.includes('A Small Place') && w.includes('Every road begins at home.'), `the label, title and line are drawn (drawn ${JSON.stringify(w)})`);
  for (let i = 0; i < 3; i++) { await st.press('Space'); await st.wait(150); }
  must(await st.ev('return window.__closed && __stage.top() === "walk" && __stage.engine.draw.drawn().length === 0'), 'three A presses (cover, two chronicle pages) close it, nothing left drawn');
  for (const id of ['history-of-aldermoor', 'wardens-book', 'hearth-book']) {
    await st.ev(`const R = await __stage.use('pages/reader.js'); window.__closed = false; R.openBook(__stage.engine, {text: ${JSON.stringify(id)}}).then(() => { window.__closed = true; });`);
    await st.wait(200);
    const t0 = await st.ev(`return __stage.engine.text.drawn().map((t) => [t.text, t.x + t.w, t.y])`);
    must(t0.filter((t) => t[0]).every((t) => t[1] <= 312), `${id}: every text inside the panel (${JSON.stringify(t0.filter((t) => t[1] > 312))})`);
    await st.press('ArrowDown'); await st.wait(80); await st.press('Space'); await st.wait(150);
    const t1 = await st.ev(`return __stage.engine.text.drawn().map((t) => [t.text, t.x + t.w, t.y + t.h])`);
    must(t1.some((t) => t[0] === 'A: turn the page  B: close') && t1.filter((t) => t[0]).every((t) => t[1] <= 312 && t[2] <= 232), `${id}: its second chapter is read inside the panel (${JSON.stringify(t1)})`);
    await st.press('Escape'); await st.wait(100); await st.press('Escape'); await st.wait(150);
    must(await st.ev('return window.__closed && __stage.top() === "walk" && __stage.engine.text.drawn().length === 0'), `${id}: Escape twice (back to the chapters, then out) closes the book`);
  }
  must(!st.errors.length, `no errors on the page: ${st.errors.join('; ')}`);
} finally { await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-660: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/reader.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/reader.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-660: pages/reader.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-660' : 'PASS step-660'); process.exit(failed ? 1 : 0);
