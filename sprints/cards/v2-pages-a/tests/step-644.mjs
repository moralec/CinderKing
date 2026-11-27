// step 644 (pages/menu.js): node plans/v2-pages-a/tests/step-644.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-644: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-644: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const M = await load('pages/menu.js');
must(typeof M.openMenu === 'function', 'pages/menu.js must export openMenu');
const content = F.loadGame(asset('game'));
const opened = []; let closePage = null;
const page = (name) => (eng) => { opened.push(name); const mode = {name: 'page:' + name, press() {}}; eng.input.push(mode); return new Promise((r) => { closePage = () => { eng.input.pop(mode); closePage = null; r(); }; }); };
const mk = (over = {}) => { const input = F.fakeInput(); input.push({name: 'walk', press() {}});
  return {config: {SCREEN: {W: 320, H: 240}}, content: {...content, ...over}, screen: F.fakeScreen(asset('game')), draw: F.fakeDraw(), text: F.fakeText(), input, hud: F.fakeHud(),
    pages: {openSheet: page('sheet'), openGear: page('gear'), openItems: page('items'), openJournal: page('journal'), openSave: page('save')}}; };
const boxes = (e) => e.draw.live().filter((h) => h.kind === 'box' && h.layer === 'page');
const txt = (e) => e.text.live().filter((h) => h.layer === 'page' && h.str !== '');
const at = (e, s) => txt(e).find((h) => h.str === s);
let e = mk(), res = 'open'; const p = M.openMenu(e); must(p && typeof p.then === 'function', 'openMenu returns a promise'); p.then((v) => { res = v; });
await F.flush(); await F.flush();
must(e.input.top() && e.input.top().name === 'page:menu' && e.hud.calls[0] === 'hide', `openMenu pushes "page:menu" and hides the HUD (top ${JSON.stringify(e.input.top() && e.input.top().name)}, hud ${JSON.stringify(e.hud.calls)})`);
const B = boxes(e);
const card = (b) => b.style && b.style.fill === 0xf8f8e8 && b.style.edge === 0x203020;
must(B.some((b) => b.x === 236 && b.y === 3 && b.w === 81 && b.h === 84 && card(b)), `the entries' panel at [236, 3, 81, 84] in the card style (fill 0xf8f8e8, edge 0x203020) (boxes: ${JSON.stringify(B.map((b) => [b.x, b.y, b.w, b.h, b.style]))})`);
must(B.some((b) => b.x === 3 && b.y === 193 && b.w === 314 && b.h === 44 && card(b)), 'the help box at [3, 193, 314, 44] in the card style');
const want = [['>Party', 11], [' Gear', 25], [' Items', 39], [' Quest', 53], [' Save', 67]];
for (const [s, y] of want) { const h = at(e, s); must(h && h.x === 245 && h.y === y && h.opts.ink === '#203020', `the entry "${s}" at 245,${y} (gap 14) in #203020 (texts: ${JSON.stringify(txt(e).map((h) => [h.str, h.x, h.y]))})`); }
let help = at(e, 'Your character sheet.');
must(help && help.x === 12 && help.y === 202, 'the help line of the entry under the cursor at 12,202');
await F.keys(e.input, 'down', 'down');
must(at(e, '>Items') && at(e, 'What you carry.') && !at(e, 'Your character sheet.'), 'down moves the cursor and the help line follows');
await F.keys(e.input, 'up', 'up', 'up');
must(at(e, '>Save') && at(e, 'Save the game.'), 'up from the first entry wraps to the last');
await F.keys(e.input, 'down', 'down', 'down');
must(at(e, '>Items'), 'down from the last wraps to the first');
await F.keys(e.input, 'a');
must(same(opened, ['items']) && e.input.top().name === 'page:items', `A on Items opens engine.pages.openItems(engine) (opened ${JSON.stringify(opened)})`);
must(boxes(e).length === 0 && txt(e).length === 0, 'while the page is open the menu has freed what it drew');
await F.keys(e.input, 'b', 'down');
must(res === 'open' && same(opened, ['items']), 'keys while the page is open are not the menu\'s');
closePage(); await F.flush(); await F.flush(); await F.flush();
must(e.input.top().name === 'page:menu' && at(e, '>Items') && at(e, 'What you carry.') && boxes(e).length === 2, `when the page closes the menu is drawn again, the cursor on Items (texts: ${JSON.stringify(txt(e).map((h) => h.str))})`);
await F.keys(e.input, 'up', 'up', 'a'); must(opened[1] === 'sheet', 'A on Party opens engine.pages.openSheet'); closePage(); await F.flush(); await F.flush();
await F.keys(e.input, 'up', 'a'); must(opened[2] === 'save', 'A on Save opens engine.pages.openSave'); closePage(); await F.flush(); await F.flush();
await F.keys(e.input, 'up', 'a'); must(opened[3] === 'journal', 'A on Quest opens engine.pages.openJournal'); closePage(); await F.flush(); await F.flush();
await F.keys(e.input, 'b');
must(res === undefined && e.input.top().name === 'walk', 'B closes the menu');
must(e.draw.live().length === 0 && e.text.live().length === 0, 'closing frees everything');
must(e.hud.calls[e.hud.calls.length - 1] === 'show', 'and the HUD is shown again');
e = mk(); res = 'open'; M.openMenu(e).then((v) => { res = v; }); await F.flush(); await F.flush(); await F.keys(e.input, 'start');
must(res === undefined, 'START closes the menu too');
e = mk({layouts: {...content.layouts, menu: {...content.layouts.menu, entries: ['sheet', 'map']}}});
must(await rejects(M.openMenu(e), /map/), 'an entry with no word or no page rejects naming it');
must(e.input.top().name === 'walk' && e.draw.all.length === 0, '... before anything is pushed or drawn');
} catch (e) { failed++; console.log(`FAIL step-644: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/menu.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/menu.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default|from '\.\/(items|sheet|shop|title|reader)\.js'/.test(src)) { failed++; console.log('FAIL step-644: pages/menu.js must not use Phaser, window, document, a default export, or import another page (it opens pages through engine.pages)'); }
console.log(failed ? 'FAIL step-644' : 'PASS step-644'); process.exit(failed ? 1 : 0);
