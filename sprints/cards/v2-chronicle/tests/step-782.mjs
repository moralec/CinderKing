// step 782 (pages/reader.js openCover): node plans/v2-chronicle/tests/step-782.mjs   (in the build folder; exit 0 = pass; about 20 s)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-782: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-782: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-chronicle/assets', rel);
const dog = setTimeout(() => { console.log('FAIL step-782: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
let g = null;
try {
const {mkEngine, texts, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-chronicle/tests/engine.mjs')).href);
const R = await load('pages/reader.js');
const TF = await load('core/textfit.js');
must(typeof R.openBook === 'function' && typeof R.openCover === 'function', 'pages/reader.js must export openBook and openCover');
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
const press = async (e, k) => { e.input.press(k); await flush(); };
const e = await mkEngine(); const cover = e.content.covers.covers.find((c) => c.id === 'prologue'); const C = e.content.layouts.cover.chronicle;
// the pages the chronicle should make (the packing rule of the step)
const pages = []; { let page = [], y = 45; for (const s of cover.chronicle) { const h = TF.rows(s, 35, 35, 0).length * 12; if (page.length && y + h > 207) { pages.push(page); page = []; y = 45; } page.push(s); y += h + 6; } if (page.length) pages.push(page); }
must(pages.length >= 2 && pages.length < cover.chronicle.length, `(the prologue's ${cover.chronicle.length} sentences make ${pages.length} pages)`);
const p = R.openCover(e, {id: 'prologue'}); let closed = false; p.then(() => { closed = true; }); await flush();
const black = e.draw.live()[0], img = e.draw.live().find((h) => h.kind === 'image');
must(black && black.colour === 0x000000 && img && img.key === 'cover:prologue', 'the cover is drawn as before (black, the painting)');
await press(e, 'b'); await press(e, 'down'); must(!closed && !img.destroyed, 'B and the arrows do nothing on the cover');
await press(e, 'a');
must(img.destroyed && black.destroyed, 'the first A takes away the cover AND the black (the map shows through)');
const live = e.draw.live();
const veil = live[0]; must(veil && veil.kind === 'rect' && veil.x === 0 && veil.y === 0 && veil.w === 320 && veil.h === 240 && veil.colour === 0x0c1420 && veil.alpha === 0.9, `the veil over the screen, see-through (got ${JSON.stringify(veil && [veil.kind, veil.w, veil.h, veil.colour, veil.alpha])})`);
const rib = live.find((h) => h.kind === 'rect' && same([h.x, h.y, h.w, h.h], [12, 15, 18, 15]));
must(rib && rib.colour === 0xa03028 && rib.alpha === 1, 'the red ribbon');
const notch = live.filter((h) => h.kind === 'rect' && h.h === 1 && h.y >= 24 && h.y <= 29).map((h) => [h.x, h.y, h.w, h.h, h.colour]);
must(same(notch, C.notch.map((r) => [...r, 0x0c1420])) && live.indexOf(rib) < live.findIndex((h) => h.kind === 'rect' && h.y === 24 && h.h === 1), `the notch cut after the ribbon, in the veil's colour (got ${JSON.stringify(notch)})`);
const rule = live.find((h) => h.kind === 'rect' && same([h.x, h.y, h.w, h.h], [14, 42, 1, 166])); must(rule && rule.colour === 0xd8d8c8, 'the rule down the left');
const at = (str, x, y, ink) => { const t = texts(e).find((t) => t.str === str && t.x === x && t.y === y); must(t && (!ink || t.ink === ink), `"${str}" at [${x}, ${y}]${ink ? ' in ' + ink : ''} (got ${JSON.stringify(texts(e).find((t) => t.str === str))})`); };
at('Prologue', 38, 19, '#f8f8e8');
const want = (pg) => { const out = []; let y = 45; for (const s of pg) { const r = TF.rows(s, 35, 35, 0); r.forEach((row, k) => out.push([row.text, 25 + (row.indent ? C.indent : 0), y + 12 * k])); y += r.length * 12 + 6; } return out; };
const paras = () => texts(e).filter((t) => t.ink === '#e8e8d8').map((t) => [t.str, t.x, t.y]);
must(same(paras(), want(pages[0])), `page 1: the first sentences as paragraphs, a gap of 6 between them (want ${JSON.stringify(want(pages[0]).slice(0, 4))}, got ${JSON.stringify(paras().slice(0, 4))})`);
const disc = live.find((h) => h.kind === 'box' && same([h.x, h.y, h.w, h.h], [182, 219, 12, 12]));
must(disc && disc.style.fill === 0xd8d8c8 && disc.style.radius === 6, `the prompt's disc (got ${JSON.stringify(disc && disc.style)})`);
at('A', 184, 221, '#0c1420'); at('Continue...', 200, 221, '#a8b0b8');
await press(e, 'a');
must(same(paras(), want(pages[1])), `A: page 2 (got ${JSON.stringify(paras().slice(0, 2))})`);
must(e.draw.live().filter((h) => h.kind === 'rect' && h.w === 320 && h.h === 240).length === 1, 'one veil only (the page drawn again, not piled up)');
for (let i = 2; i < pages.length; i++) await press(e, 'a');
must(!closed, 'still open on the last page');
await press(e, 'a');
must(closed && e.draw.live().length === 0 && texts(e).length === 0 && e.input.top().name === 'walk' && e.hud.calls[e.hud.calls.length - 1] === 'show', 'A on the last page closes; everything freed; the HUD back');
// a cover with no chronicle closes on its first A
const e2 = await mkEngine(); e2.content.covers.covers[0].chronicle = []; const p2 = R.openCover(e2, {id: 'prologue'}); await flush(); e2.input.press('a'); await flush();
let c2 = false; p2.then(() => { c2 = true; }); await flush(); must(c2 && e2.draw.live().length === 0, 'an empty chronicle: A closes the cover at once');
// a cover with no heading uses its label
const e3 = await mkEngine(); delete e3.content.covers.covers[1].heading; R.openCover(e3, {id: 'ch1'}); await flush(); e3.input.press('a'); await flush();
must(texts(e3).some((t) => t.str === 'CHAPTER 1' && t.x === 38 && t.y === 19), 'a cover with no heading writes its label');
// the real game, Rowan in Brindlemere: the chronicle over the map, against the approved picture
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-chronicle/tests/pics.mjs')).href);
g = await openReal(); await g.idle(10000);
await g.ev(`const R = await import('/pages/reader.js?t=' + Date.now()); window.__c = 'open'; R.openCover(__main.engine, {id: 'prologue'}).then(() => { window.__c = 'closed'; }, (x) => { window.__c = 'threw ' + x.message; }); return 1;`);
await g.wait(500); await g.press('Space'); await g.wait(400);
const shot = await PX.shot(g), ref = PX.mock(asset('ck84-green-cover-and-page.png'), 2, 512, 0);
const pts = [[14, 20], [28, 18], [21, 29], [14, 100], [14, 180], [8, 100], [8, 200], [300, 212], [188, 220], [100, 214], [318, 30]];
const bad = pts.filter(([x, y]) => !PX.near(shot.at(x, y), ref.at(x, y), 30));
must(!bad.length, `the chronicle differs from the approved ck84 picture (x1.25) at ${bad.map(([x, y]) => `(${x},${y}) ${shot.at(x, y).slice(0, 3)} vs ${ref.at(x, y).slice(0, 3)}`).join('; ')}`);
const veilOnly = [11, 18, 29]; const blank = [[6, 60], [6, 120], [6, 180], [300, 60], [310, 100], [310, 140], [310, 180], [250, 212], [60, 212], [120, 214]];
must(blank.some(([x, y]) => !PX.near(shot.at(x, y), veilOnly, 3)), `the map shows through the veil (all ${blank.length} blank points are the veil over black)`);
const dr = await g.ev('return __main.engine.text.drawn().map((t) => [t.text, t.x, t.y, t.w]);');
must(dr.some((t) => t[0] === 'Prologue') && dr.some((t) => t[0] === 'Continue...'), 'the heading and "Continue..." are drawn');
must(dr.filter((t) => t[0]).every((t) => t[1] + t[3] <= 316), `every text on the screen (${JSON.stringify(dr.filter((t) => t[1] + t[3] > 316))})`);
for (let i = 0; i < pages.length; i++) { await g.press('Space'); await g.wait(200); }
must(await g.ev('return window.__c === "closed" && __main.engine.input.top().name === "walk"'), `Space through the ${pages.length} pages closes the chronicle`);
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-782: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/reader.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-782: pages/reader.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-782' : 'PASS step-782'); process.exit(failed ? 1 : 0);
