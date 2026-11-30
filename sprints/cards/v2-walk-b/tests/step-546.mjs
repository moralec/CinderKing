// step 546 (pages/hud.js): node plans/v2-walk-b/tests/step-546.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-546: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-546: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-b/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset("../tests/fakes.mjs")).href);
const json = (rel) => JSON.parse(fs.readFileSync(asset("game/" + rel), "utf8"));
const Hero = await load("core/hero.js");
const mkEngine = () => ({config: {SCREEN: {W: 320, H: 240}, TILE: 16}, content: {layouts: json("data/layouts.json"), cast: json("data/cast.json"), items: {}, srd: {rules: json("data/srd/rules.json")}},
  state: {hero: {name: "Rowan", cls: "Ranger", level: 1, xp: 0, hp: null, stats: {str: 16, dex: 14, con: 15, int: 9, wis: 13, cha: 11}, worn: {}}, gold: 15},
  map: {current: () => ({id: "brindlemere", name: "Brindlemere"})}, screen: F.fakeScreen(asset("game")), draw: F.fakeDraw(), text: F.fakeText()});
const hud = (e) => ({boxes: e.draw.live().filter((h) => h.kind === "box" && h.layer === "hud"), rects: e.draw.live().filter((h) => h.kind === "rect" && h.layer === "hud"),
  icons: e.draw.live().filter((h) => h.kind === "image" && h.layer === "hud"), texts: e.text.live().filter((h) => h.layer === "hud")});
const rectAt = (e, x, y) => hud(e).rects.filter((r) => r.x === x && r.y === y);
const Bw = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const Hd = await load('pages/hud.js');
const e = mkEngine(), h = Hd.createHud(e);
await h.refresh();
let H = hud(e);
must(H.boxes.some((b) => b.x === 4 && b.w === 112) && H.icons.some((i) => i.key === 'ui:heart'), 'the left panel is still drawn (part 1)');
must(H.boxes.some((b) => b.x === 228 && b.y === 4 && b.w === 88 && b.h === 34), `the right panel: as wide as the longer of the place's name and the gold (text.width) plus pad (22), its right edge 4 px from the screen's (320): [228, 4, 88, 34] for "Brindlemere" (boxes: ${JSON.stringify(H.boxes.map((b) => [b.x, b.y, b.w, b.h]))})`);
must(H.icons.some((i) => i.key === 'ui:pin' && i.x === 233 && i.y === 9) && H.icons.some((i) => i.key === 'ui:coin' && i.x === 233 && i.y === 23), `the pin ("ui:pin") at panel x + 5, y 9; the coin ("ui:coin") at panel x + 5, y 23 (icons: ${JSON.stringify(H.icons.map((i) => [i.key, i.x, i.y]))})`);
const nm = H.texts.find((t) => t.str === 'Brindlemere'), gd = H.texts.find((t) => t.str === '15');
must(nm && nm.x === 244 && nm.y === 8 && nm.opts.ink === '#f8f8e8', `the place's name (engine.map.current().name) at panel x + 16, y 8 in inks.text (got ${nm && JSON.stringify([nm.x, nm.y, nm.opts])})`);
must(gd && gd.x === 244 && gd.y === 22 && gd.opts.ink === '#f8e070', `the gold at panel x + 16, y 22 in inks.gold (got ${gd && JSON.stringify([gd.x, gd.y, gd.opts])})`);
e.state.gold = 1234.7; e.map.current = () => ({id: 'rowan-house', name: 'Your house'}); await h.refresh(); H = hud(e);
must(H.texts.some((t) => t.str === '1234') && H.texts.some((t) => t.str === 'Your house'), 'gold is shown as a whole number; the name follows the map');
must(H.boxes.some((b) => b.x === 234 && b.w === 82), `the panel follows the longer text ("Your house", 60 px + 22 -> [234, 4, 82, 34]) (boxes: ${JSON.stringify(H.boxes.map((b) => [b.x, b.w]))})`);
must(H.boxes.length === 2 && H.icons.length === 4, 'one refresh: two panels, four icons');
h.show(false); must(hud(e).boxes.length === 0 && hud(e).texts.length === 0, 'show(false) removes both panels');
// the real drawing layer in headless Chromium, against the approved picture (board/designs/screen-320/ref-hud-top.png, at 3.2x)
let st = null;
try {
  st = await Bw.openStage();
  const texts = await st.ev(`const e = __stage.engine; e.map = (await __stage.use('systems/map.js')).createMap(e); await e.map.load('brindlemere'); e.map.lookAt(696, 536);
    e.hud = (await __stage.use('pages/hud.js')).createHud(e); await e.hud.refresh(); return e.text.drawn().filter((t) => t.layer === 'hud').map((t) => t.text);`);
  await st.wait(300);
  must(texts.includes('Brindlemere') && texts.includes('15') && texts.includes('1'), `in the browser the HUD writes the level, the place and the gold (text.drawn(): ${JSON.stringify(texts)})`);
  const shot = await st.shot(), ref = Bw.readPng(asset('ref-hud-top.png')), refAt = (x, y) => ref.at(Math.round(x * 3.2 + 1.6), Math.round(y * 3.2 + 1.6));
  const pts = [['the heart', 12, 12, 30], ['the heart', 11, 11, 30], ['the heart', 13, 13, 30], ['the HP bar', 50, 12, 30], ['the HP bar', 100, 12, 30],
    ['the star', 12, 26, 30], ['the star', 11, 25, 30], ['the XP bar', 80, 27, 30], ['the XP bar', 100, 27, 30], ['the panel', 60, 20, 45], ['the panel', 60, 6, 45]];
  for (const [what, x, y, tol] of pts) must(Bw.near(shot.at(x, y), refAt(x, y), tol), `${what} at ${x},${y} looks as in ref-hud-top.png (screen ${shot.at(x, y).slice(0, 3)}, picture ${refAt(x, y).slice(0, 3)})`);
  let coin = false; for (let y = 22; y < 31; y++) for (let x = 200; x < 316; x++) if (Bw.near(shot.at(x, y), [0xe8, 0xb8, 0x30], 30)) coin = true;
  must(coin, 'the coin is drawn in the top right panel');
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (x) { must(false, 'browser: ' + (x && x.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-546: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/hud.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-546: pages/hud.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-546' : 'PASS step-546'); process.exit(failed ? 1 : 0);
