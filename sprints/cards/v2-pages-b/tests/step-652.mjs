// step 652 (pages/sheet.js): node plans/v2-pages-b/tests/step-652.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-652: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-652: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const S = await load('pages/sheet.js');
const H = await load('core/hero.js');
must(typeof S.openSheet === 'function', 'pages/sheet.js must export openSheet');
const open = async (setup) => { const e = await mkEngine(); if (setup) setup(e); const p = S.openSheet(e); for (let i = 0; i < 10; i++) await F.flush(); return {e, p}; };
let {e, p} = await open();
const at = (str, x, y, soft) => { const t = texts(e).find((t) => t.str === str); must(t && t.x === x && t.y === y && (!soft || t.ink === '#587058'), `"${str}" at [${x}, ${y}]${soft ? ' in parts.soft' : ''} (got ${JSON.stringify(t)})`); };
at('ABILITY SCORES', 14, 100, true); at('ATTACK', 172, 100, true); at('DEFENSE', 172, 148, true);
const rows = ['STR 16 +3', 'DEX 14 +2', 'CON 15 +2', 'INT  9 -1', 'WIS 13 +1', 'CHA 11 +0'];
rows.forEach((r, j) => at(r, 14, 116 + 12 * j));
const d = H.derive(e.state.hero, e.content.items, e.content.srd.rules);
at(`Attack +${d.attack}`, 172, 116); at(`Damage ${d.damage}`, 172, 128); at(`Armor Class ${d.ac}`, 172, 164); at('Speed 30 ft', 172, 176);
at('B: back', 14, 201, true);
e.input.press('b'); await p;
// with the rapier, the leather armour and the shield worn the numbers are derive's
({e, p} = await open((e) => { e.state.hero.worn = {weapon: 'rapier', armor: 'leather-armor', shield: 'shield'}; e.state.hero.stats.dex = 9; }));
const d2 = H.derive(e.state.hero, e.content.items, e.content.srd.rules);
for (const s of [`Attack +${d2.attack}`, `Damage ${d2.damage}`, `Armor Class ${d2.ac}`, 'DEX  9 -1'])
  must(texts(e).some((t) => t.str === s), `with gear on, the sheet says "${s}" as derive does (drawn: ${JSON.stringify(texts(e).map((t) => t.str).slice(6))})`);
e.input.press('b'); await p;
// in the browser, with the real drawing layer: compared with the picture the author approved (ref-party.png, 640 x 480 = 2x)
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const st = await B.openStage();
try {
  await st.ev(`const P = await __stage.use('pages/sheet.js'); window.__closed = false; P.openSheet(__stage.engine).then(() => { window.__closed = true; });`);
  await st.wait(400);
  const ref = B.readPng(asset('ref-party.png')), shot = await st.shot();
  const pts = [[1, 1], [318, 238], [8, 120], [300, 60], [160, 90], [100, 192], [13, 40], [78, 40], [150, 51], [150, 65], [215, 66], [60, 230]];
  const bad = pts.filter(([x, y]) => !B.near(shot.at(x, y), ref.at(2 * x + 1, 2 * y + 1), 24));
  must(!bad.length, `the sheet differs from ref-party.png at ${bad.map(([x, y]) => `(${x},${y}) ${shot.at(x, y).slice(0, 3)} vs ${ref.at(2 * x + 1, 2 * y + 1).slice(0, 3)}`).join('; ')}`);
  const face = B.readPng(asset('game/assets/portraits/rowan-calm.png'));
  must(B.near(shot.at(14 + 32, 14 + 32), face.at(32, 32), 24), 'Rowan\'s portrait is drawn whole at [14, 14]');
  const words = await st.ev(`return __stage.engine.text.drawn().map((t) => t.text)`);
  for (const w of ['Rowan, Ranger', 'Level 1', 'ABILITY SCORES', 'STR 16 +3', 'Armor Class 12', 'Speed 30 ft', '0/300', '12/12'])
    must(words.includes(w), `"${w}" is drawn in the browser (drawn: ${JSON.stringify(words)})`);
  await st.press('Escape'); await st.wait(200);
  must(await st.ev('return window.__closed && __stage.top() === "walk" && __stage.engine.draw.drawn().length === 0'), 'Escape (B) closes the sheet and leaves nothing drawn');
  must(!st.errors.length, `no errors on the page: ${st.errors.join('; ')}`);
} finally { await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-652: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/sheet.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/sheet.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-652: pages/sheet.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-652' : 'PASS step-652'); process.exit(failed ? 1 : 0);
