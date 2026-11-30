// step 775 (pages/items.js part 1): node plans/v2-items-card/tests/step-775.mjs   (in the build folder; exit 0 = pass; about 20 s)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-775: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-775: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const dog = setTimeout(() => { console.log('FAIL step-775: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
let g = null;
try {
const {mkEngine, texts, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/engine.mjs')).href);
const I = await load('pages/items.js');
must(typeof I.openItems === 'function' && typeof I.openGear === 'function', 'pages/items.js must still export openItems and openGear');
const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
const row = (name, mark) => mark ? '  ' + name.padEnd(34 - 2 - mark.length) + mark : '  ' + name;
const listRows = (e) => texts(e).filter((t) => t.x === 20 && t.y >= 32 && t.y < 176).map((t) => t.str);
const pics = (e) => e.draw.live().filter((h) => h.kind === 'image').map((h) => [h.key, h.x, h.y]).sort((a, b) => a[2] - b[2]);
const e = await mkEngine(); e.state.hero.worn = {weapon: 'rapier'}; e.state.bag = {dagger: 1, 'potion-of-healing': 2, 'brass-key': 1};
const p = I.openItems(e); let closed = false; p.then(() => { closed = true; }); await flush();
must(e.input.top() && e.input.top().name === 'page:items', 'the mode "page:items" is pushed');
const want = ['>' + row('Rapier', 'E'), ' ' + row('Brass Key', ''), ' ' + row('Dagger', ''), ' ' + row('Potion of Healing', 'x2')];
must(same(listRows(e), want), `the rows: no headings, worn first with E at the right end, x2 for a count (want ${JSON.stringify(want)}, got ${JSON.stringify(listRows(e))})`);
must(texts(e).filter((t) => t.x === 20 && t.y >= 32 && t.y < 176).map((t) => t.y).join() === '32,48,64,80', `rows 16 apart (layouts.items.gap) (got ${texts(e).filter((t) => t.x === 20 && t.y >= 32 && t.y < 176).map((t) => t.y)})`);
must(!texts(e).some((t) => t.str === 'Worn' || t.str === 'Bag'), 'no "Worn" or "Bag" heading');
must(same(pics(e), [['ui:key', 28, 44], ['ui:potion', 28, 76]]), `the pictures beside their rows: the key (its own icon) and the potion (by kind) (got ${JSON.stringify(pics(e))})`);
const line = (k) => { const t = texts(e).find((t) => t.x === 14 && t.y === [197, 209, 221][k]); return t ? t.str : ''; };
must(line(0) === 'A: look  B: back' && line(1) === '' && line(2) === '', `the box says the keys "A: look  B: back" and nothing else (got ${JSON.stringify([line(0), line(1), line(2)])})`);
const press = async (k) => { e.input.press(k); await flush(); };
await press('down');
must(listRows(e)[1].startsWith('>') && line(0) === 'A: look  B: back', 'down moves the cursor to the next row; the box still says the keys');
must(!texts(e).some((t) => /^A: (wield|drink|wear|take off|read)$/.test(t.str) || / -> /.test(t.str)), 'no "A: wield" line and no compare line under the list any more');
await press('up'); await press('up');
must(listRows(e)[3].startsWith('>'), 'up from the first row wraps to the last');
await press('b'); must(closed && e.draw.live().length === 0 && texts(e).length === 0, 'B closes the page and frees everything, the pictures too');
// Gear: only what can be worn
const e2 = await mkEngine(); e2.state.hero.worn = {weapon: 'rapier'}; e2.state.bag = {dagger: 1, 'potion-of-healing': 2, 'brass-key': 1, shield: 1};
I.openGear(e2); await flush();
must(same(listRows(e2), ['>' + row('Rapier', 'E'), ' ' + row('Dagger', ''), ' ' + row('Shield', '')]), `Gear lists only what can be worn (got ${JSON.stringify(listRows(e2))})`);
must(same(pics(e2), [['ui:shield', 28, 60]]), `the shield's picture on Gear (got ${JSON.stringify(pics(e2))})`);
// a long bag: only the shown rows have pictures, and they follow the scrolling
const e3 = await mkEngine();
e3.state.bag = {'brass-key': 1, club: 1, dagger: 1, greatclub: 1, handaxe: 1, javelin: 1, 'light-hammer': 1, mace: 1, quarterstaff: 1, sickle: 1, spear: 1, 'potion-of-healing': 3};
I.openItems(e3); await flush();
must(listRows(e3).length === 9, `9 rows show (got ${listRows(e3).length})`);
const names = (e) => listRows(e).map((s) => s.slice(3).trim());
must(same(pics(e3), [['ui:key', 28, 28], ['ui:potion', 28, 156]]), `at first rows 1-9 show: the key's picture and the potion's (the 9th row) (got ${JSON.stringify(pics(e3))})`);
for (let i = 0; i < 10; i++) e3.input.press('down'); await flush();
must(names(e3)[0] === 'Dagger' && names(e3)[8] === 'Sickle', `after 10 downs (cursor on Sickle) the list shows Dagger .. Sickle (got ${JSON.stringify(names(e3))})`);
must(same(pics(e3), [['ui:potion', 28, 124]]), `the key's picture is gone and the potion's is beside its row, the 7th shown (got ${JSON.stringify(pics(e3))})`);
e3.input.press('down'); await flush();
must(same(pics(e3), [['ui:potion', 28, 108]]), `one more down scrolls: the potion's picture moves up a row (got ${JSON.stringify(pics(e3))})`);
e3.input.press('down'); await flush();
must(same(pics(e3), [['ui:key', 28, 28], ['ui:potion', 28, 156]]), `wrapping to the top brings the key's picture back (got ${JSON.stringify(pics(e3))})`);
must(e3.draw.live().filter((h) => h.kind === 'image').length === 2, 'no picture is left behind from an older drawing');
// an empty bag
const e4 = await mkEngine(); I.openItems(e4); await flush();
must(texts(e4).some((t) => t.str === 'Nothing here.'), 'an empty bag says "Nothing here."');
// the real game: the pictures are drawn beside the names, inside the panel
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/pics.mjs')).href);
g = await openReal(); await g.idle(10000);
await g.ev(`const e = __main.engine; e.state.hero.worn = {}; e.state.bag = {'brass-key': 1, 'potion-of-healing': 2, dagger: 1};
  const I = await import('/pages/items.js?t=' + Date.now()); window.__items = 'open'; I.openItems(e).then(() => { window.__items = 'closed'; }, (x) => { window.__items = 'threw ' + x.message; }); return 1;`);
await g.wait(500);
const shot = await PX.shot(g); const cream = [248, 248, 232];
const inPic = (y0) => { let n = 0; for (let y = y0; y < y0 + 16; y++) for (let x = 28; x < 44; x++) if (!PX.near(shot.at(x, y), cream, 20)) n++; return n; };
must(inPic(28) > 20, `the key's picture is drawn at [28, 28] beside its name (${inPic(28)} non-cream pixels)`);
must(inPic(60) > 20, `the potion's picture at [28, 60] (${inPic(60)} non-cream pixels)`);
must(inPic(44) < 4, `no picture beside the dagger (${inPic(44)} non-cream pixels)`);
const drawn = await g.ev('return __main.engine.text.drawn().map((t) => [t.text, t.x, t.y, t.w]);');
must(drawn.filter((t) => t[0] && t[2] < 176).every((t) => t[1] + t[3] <= 304), `every row inside the panel (${JSON.stringify(drawn.filter((t) => t[1] + t[3] > 304))})`);
must(drawn.some((t) => t[0] === 'A: look  B: back'), 'the keys line is drawn');
await g.press('Escape'); await g.wait(300);
must(await g.ev('return window.__items === "closed"'), 'Escape closes the page in the real game');
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-775: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/items.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-775: pages/items.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-775' : 'PASS step-775'); process.exit(failed ? 1 : 0);
