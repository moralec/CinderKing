// step 544 (pages/parts.js): node plans/v2-walk-b/tests/step-544.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-544: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-544: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-b/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset("../tests/fakes.mjs")).href);
const json = (rel) => JSON.parse(fs.readFileSync(asset("game/" + rel), "utf8"));
const mkEngine = () => ({config: {SCREEN: {W: 320, H: 240}, TILE: 16}, content: {layouts: json("data/layouts.json"), cast: json("data/cast.json")}, screen: F.fakeScreen(asset("game")), draw: F.fakeDraw(), text: F.fakeText()});
const Bw = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const P = await load('pages/parts.js');
must(typeof P.list === 'function', 'pages/parts.js must export list');
const e = mkEngine();
const shown = () => e.text.live().filter((h) => h.visible && h.str !== '').map((h) => h.str);
const rows = ['Items', 'Gear', 'Sheet', 'Journal', 'Save', 'Quit'];
const L = P.list(e, [224, 16, 80, 48], rows);
for (const f of ['index', 'move', 'setRows', 'destroy']) must(typeof L[f] === 'function', `list returns ${f}()`);
must(L.index() === 0, 'the cursor starts on the first row');
must(same(shown().slice(0, 4), ['> Items', '  Gear', '  Sheet', '  Journal']), `visible defaults to rect height / gap (48 / layouts.parts.row 12 = 4 rows); the cursor's row starts with "> ", the others with "  " (shown: ${JSON.stringify(shown())})`);
const row = (s) => e.text.live().find((h) => h.str === s && h.visible);
must(row('> Items').x === 224 && row('> Items').y === 16 && row('  Gear').y === 28 && row('  Journal').y === 52 && row('> Items').layer === 'page', 'row i is written at (x, y + i * gap) on "page"');
must(shown().includes('v') && !shown().includes('^'), `a list longer than visible shows the "more below" arrow (layouts.parts.more_down) and no "more above" while at the top (shown: ${JSON.stringify(shown())})`);
const dn = row('v'); must(dn && dn.opts.right === true && dn.x === 304 && dn.y === 52, `the arrows are right-aligned at the rect's right edge: "^" on the first row, "v" on the last visible row (got ${dn && [dn.x, dn.y, dn.opts.right]})`);
L.move(1); must(L.index() === 1 && same(shown().slice(0, 4), ['  Items', '> Gear', '  Sheet', '  Journal']), `move(1) moves the cursor down (shown: ${JSON.stringify(shown())})`);
L.move(3); must(L.index() === 4 && same(shown().filter((s) => s.length > 1), ['  Gear', '  Sheet', '  Journal', '> Save']), `moving past the last visible row scrolls the list (shown: ${JSON.stringify(shown())})`);
must(shown().includes('^') && shown().includes('v'), 'scrolled in the middle: both arrows');
L.move(1); must(L.index() === 5 && shown().includes('> Quit') && !shown().includes('v') && shown().includes('^'), `at the end: no "more below" (shown: ${JSON.stringify(shown())})`);
L.move(1); must(L.index() === 0 && shown().includes('> Items') && !shown().includes('^'), `moving down from the last row wraps to the first, scrolled back to the top (shown: ${JSON.stringify(shown())})`);
L.move(-1); must(L.index() === 5 && shown().includes('> Quit'), 'moving up from the first row wraps to the last');
L.setRows(['One', 'Two']); must(L.index() === 1 && same(shown(), ['  One', '> Two']), `setRows replaces the rows, the cursor kept inside them; no arrows when all rows fit (shown: ${JSON.stringify(shown())})`);
const S = P.list(e, [10, 10, 80, 100], ['a', 'b', 'c'], {visible: 2, gap: 20});
must(e.text.live().some((h) => h.str === '  b' && h.y === 30) && e.text.live().some((h) => h.str === 'v' && h.visible), 'opts.visible and opts.gap replace the defaults');
S.destroy(); L.destroy(); must(e.text.live().filter((h) => h.str !== '').length === 0, 'destroy() removes every row and arrow');
const E = P.list(e, [0, 0, 80, 48], []); E.move(1); must(E.index() === 0, 'an empty list: index 0, move does nothing'); E.destroy();
// the real text in headless Chromium
let st = null;
try {
  st = await Bw.openStage();
  const got = await st.ev(`const e = __stage.engine, P = await __stage.use('pages/parts.js'); __stage.L = P.list(e, [224, 16, 80, 48], ['Items', 'Gear', 'Sheet', 'Journal', 'Save', 'Quit']);
    const a = e.text.drawn().filter((t) => t.layer === 'page').map((t) => t.text); __stage.L.move(-1); const b = e.text.drawn().filter((t) => t.layer === 'page').map((t) => t.text); return [a, b];`);
  must(got[0].includes('> Items') && got[0].includes('  Gear') && got[0].includes('v'), `in the browser the rows are drawn (text.drawn(): ${JSON.stringify(got[0])})`);
  must(got[1].includes('> Quit') && got[1].includes('^') && !got[1].some((t) => t === '> Items'), `in the browser up from the top wraps to the last row and scrolls (text.drawn(): ${JSON.stringify(got[1])})`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (x) { must(false, 'browser: ' + (x && x.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-544: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/parts.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-544: pages/parts.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-544' : 'PASS step-544'); process.exit(failed ? 1 : 0);
