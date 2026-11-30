// step 653 (pages/items.js): node plans/v2-pages-b/tests/step-653.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-653: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-653: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const I = await load('pages/items.js');
must(typeof I.openItems === 'function', 'pages/items.js must export openItems');
const fill = (e) => { e.state.hero.worn = {weapon: 'rapier'}; e.state.bag = {'potion-of-healing': 2, 'fathers-note': 1, torch: 1, dagger: 1, 'leather-armor': 1}; };
const e = await mkEngine(); fill(e);
const p = I.openItems(e); let closed = false; p.then(() => { closed = true; });
for (let i = 0; i < 10; i++) await F.flush();
must(e.input.top() && e.input.top().name === 'page:items', `openItems pushes the mode "page:items" (top: ${JSON.stringify(e.input.top() && e.input.top().name)})`);
must(e.hud.calls[0] === 'hide', 'the HUD is hidden');
const live = e.draw.live();
must(live.every((h) => h.layer === 'page'), 'everything on the layer "page"');
const box = (x, y, w, h) => live.find((b) => b.kind === 'box' && b.x === x && b.y === y && b.w === w && b.h === h);
must(box(8, 8, 304, 176) && box(8, 8, 304, 176).style.fill === 0xf8f8e8, 'the cream panel (parts.card) at layouts.items.panel [8, 8, 304, 176]');
must(box(4, 190, 312, 46) && box(4, 190, 312, 46).style.fill === 0xf8f8e8, 'the cream box for the lines at layouts.items.box [4, 190, 312, 46]');
const t = find(e, /^Items$/); must(t && t.x === 20 && t.y === 16, `the title "Items" (texts.menu.items) at [20, 16] (got ${JSON.stringify(t)})`);
const listed = () => texts(e).filter((x) => x.x === 20 && x.y >= 32 && x.y < 176).map((x) => x.str);
const want = [' Worn', '>Rapier', ' Bag', ' Dagger', " Father's Note", ' Leather Armor', ' Potion of Healing x2', ' Torch'];
must(same(listed(), want), `the list: a "Worn" heading and what is worn, a "Bag" heading and the bag by name, counts as " x2", the cursor on the first thing (not a heading) (got ${JSON.stringify(listed())})`);
const line = (i) => { const l = texts(e).find((x) => x.x === 14 && x.y === [197, 209, 221][i]); return l ? l.str : ''; };
must(line(0) === 'A: take off', `the first line says what A does: "A: take off" for worn gear (got ${JSON.stringify(line(0))})`);
const step = async (k, row, hint) => { e.input.press(k); await F.flush(); const cur = listed().find((s) => s.startsWith('>'));
  must(cur === '>' + row, `${k}: the cursor goes to "${row}" (got ${JSON.stringify(cur)})`); if (hint) must(line(0) === hint, `on "${row}" the line says ${JSON.stringify(hint)} (got ${JSON.stringify(line(0))})`); };
await step('down', 'Dagger', 'A: wield');
await step('down', "Father's Note", 'A: read');
await step('down', 'Leather Armor', 'A: wear');
await step('down', 'Potion of Healing x2', 'A: drink');
await step('down', 'Torch', 'Nothing to do with it.');
await step('down', 'Rapier', 'A: take off');
await step('up', 'Torch');
await step('up', 'Potion of Healing x2');
must(!closed, 'the arrows do not close the page');
e.input.press('b'); for (let i = 0; i < 5; i++) await F.flush();
must(closed, 'B closes the page (its promise resolves)');
must(e.draw.live().length === 0 && texts(e).length === 0, 'everything it drew is gone');
must(e.input.top().name === 'walk' && e.hud.calls[e.hud.calls.length - 1] === 'show', 'its mode is off the stack and the HUD shows again over the map');
// nothing carried, nothing worn
const e2 = await mkEngine();
const p2 = I.openItems(e2); for (let i = 0; i < 10; i++) await F.flush();
const l2 = texts(e2).filter((x) => x.x === 20 && x.y >= 32 && x.y < 176).map((x) => x.str);
must(same(l2, ['Nothing here.']), `an empty bag: the list has no rows and texts.items.empty is written at the list's corner, with no cursor (got ${JSON.stringify(l2)})`);
e2.input.press('down'); e2.input.press('a'); await F.flush();
must(same(e2.state.bag, {}) && e2.input.top().name === 'page:items', 'the arrows and A do nothing there');
e2.input.press('b'); await p2;
} catch (e) { failed++; console.log(`FAIL step-653: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/items.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/items.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-653: pages/items.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-653' : 'PASS step-653'); process.exit(failed ? 1 : 0);
