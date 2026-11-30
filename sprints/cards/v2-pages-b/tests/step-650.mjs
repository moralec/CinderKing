// step 650 (pages/sheet.js): node plans/v2-pages-b/tests/step-650.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-650: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-650: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const S = await load('pages/sheet.js');
must(typeof S.openSheet === 'function', 'pages/sheet.js must export openSheet');
const e = await mkEngine(); e.state.gold = 15.75;
const p = S.openSheet(e);
must(p && typeof p.then === 'function', 'openSheet returns a promise');
let closed = false; p.then(() => { closed = true; });
for (let i = 0; i < 10; i++) await F.flush();
must(e.input.top() && e.input.top().name === 'page:sheet', `openSheet pushes the mode "page:sheet" (top is ${JSON.stringify(e.input.top() && e.input.top().name)})`);
must(e.hud.calls[0] === 'hide', `the HUD is hidden while the page is open (hud calls ${JSON.stringify(e.hud.calls)})`);
const live = e.draw.live();
must(live.every((h) => h.layer === 'page'), 'everything is drawn on the layer "page"');
const bg = live.find((h) => h.kind === 'rect' && h.x === 0 && h.y === 0 && h.w === 320 && h.h === 240);
must(bg && bg.colour === 0x203020, `a dark green rectangle over the whole screen first (layouts.sheet.back as a number) (got ${bg && bg.colour})`);
must(live.indexOf(bg) === 0, 'the background is drawn first');
const pn = live.find((h) => h.kind === 'box' && h.x === 5 && h.y === 5 && h.w === 310 && h.h === 230);
must(pn && pn.style && pn.style.fill === 0xf8f8e8 && pn.style.edge === 0x203020, `the cream panel at layouts.sheet.panel with layouts.parts.card (got ${JSON.stringify(pn && pn.style)})`);
const fr = live.find((h) => h.kind === 'box' && h.x === 13 && h.y === 13 && h.w === 66 && h.h === 66);
must(fr && fr.style.fill === 0x3a3430 && fr.style.edge === 0x203020, `the portrait's dark square with a 1 px frame: box at [13, 13, 66, 66] fill portrait_back, edge frame (got ${JSON.stringify(fr && fr.style)})`);
const face = live.find((h) => h.kind === 'image' && h.key === 'portrait:rowan:calm');
must(face && face.x === 14 && face.y === 14, `Rowan's calm portrait at layouts.sheet.portrait (got ${face && [face.x, face.y]})`);
must(face && live.indexOf(face) > live.indexOf(fr), 'the portrait is drawn over its square');
must(e.screen.calls.some((c) => c.url === 'assets/portraits/rowan-calm.png'), 'the portrait comes from cast.hero.portrait + "-calm.png"');
const name = find(e, /^Rowan, Ranger$/);
must(name && name.x === 92 && name.y === 16, `"Rowan, Ranger" (texts.sheet.title with the hero's name and class) at [92, 16] (got ${JSON.stringify(name)})`);
const lv = find(e, /^Level 1$/);
must(lv && lv.x === 92 && lv.y === 30, `"Level 1" at [92, 30] (got ${JSON.stringify(lv)})`);
const gold = find(e, /^15$/);
must(gold && gold.right && gold.x === 306 && gold.y === 30, `the gold rounded down ("15" for 15.75), right edge at W - 14 = 306, y 30 (got ${JSON.stringify(gold)})`);
must(!texts(e).some((t) => /15\.75|15\.7/.test(t.str)), 'the gold is never shown with its hundredths');
const coin = live.find((h) => h.kind === 'image' && h.key === 'ui:coin');
must(coin && coin.x === 306 - 12 - 11 && coin.y === 31, `the coin icon at [W - right - width(gold) - coin_dx, coin_y] = [283, 31] with 6 px letters (got ${coin && [coin.x, coin.y]})`);
e.input.press('a'); e.input.press('up'); await F.flush();
must(!closed && e.input.top().name === 'page:sheet', 'A and the arrows do not close the sheet');
e.input.press('b'); for (let i = 0; i < 5; i++) await F.flush();
must(closed, 'B closes the sheet: its promise resolves');
must(e.input.top() && e.input.top().name === 'walk', 'the page takes its mode off the input stack');
must(e.draw.live().length === 0 && texts(e).length === 0, `everything it drew is destroyed (left: ${e.draw.live().length} pictures, ${texts(e).length} texts)`);
must(e.hud.calls[e.hud.calls.length - 1] === 'show', 'back on the walking mode, the HUD is shown again');
// opened from another page: the HUD stays hidden when it closes
const e2 = await mkEngine(); e2.input.push({name: 'page:menu', press() {}});
const p2 = S.openSheet(e2); for (let i = 0; i < 10; i++) await F.flush(); e2.input.press('b'); await p2;
must(!e2.hud.calls.includes('show'), `closed over another page (the menu), the HUD is not shown (hud calls ${JSON.stringify(e2.hud.calls)})`);
must(e2.input.top().name === 'page:menu', 'and the menu is on top again');
} catch (e) { failed++; console.log(`FAIL step-650: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/sheet.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/sheet.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-650: pages/sheet.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-650' : 'PASS step-650'); process.exit(failed ? 1 : 0);
