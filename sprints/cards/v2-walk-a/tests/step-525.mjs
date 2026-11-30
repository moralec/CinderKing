// step 525 (systems/map.js): node plans/v2-walk-a/tests/step-525.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-525: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-525: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-a/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const M = await load('systems/map.js');
const engine = {config: {SCREEN: {W: 320, H: 240}, TILE: 16}, content: {game: {maps: ['brindlemere', 'rowan-house']}, maps: {}},
  screen: F.fakeScreen(asset('game')), draw: F.fakeDraw()};
const map = M.createMap(engine);
for (const f of ['load', 'current', 'setBlocks', 'solid', 'lookAt', 'toScreen']) must(typeof map[f] === 'function', `createMap(engine) returns ${f}()`);
await map.load('brindlemere');
const pic = (k) => engine.draw.live().find((h) => h.key === k);
const at = (h) => `${h && h.x},${h && h.y}`;
map.lookAt(696, 536);
must(at(pic('map:brindlemere')) === '-536,-416' && at(pic('map:brindlemere:over')) === '-536,-416', `lookAt(696, 536) centres that point: both pictures move to -536,-416 (got ground ${at(pic('map:brindlemere'))}, over ${at(pic('map:brindlemere:over'))})`);
must(same(map.toScreen(696, 536), {x: 160, y: 120}) && same(map.toScreen(536, 416), {x: 0, y: 0}), `toScreen gives the point on the screen (got ${JSON.stringify(map.toScreen(696, 536))})`);
map.lookAt(10, 10);
must(at(pic('map:brindlemere')) === '0,0' && same(map.toScreen(10, 10), {x: 10, y: 10}), `the camera stops at the map's top-left edge (got ${at(pic('map:brindlemere'))})`);
map.lookAt(5000, 5000);
must(at(pic('map:brindlemere')) === '-704,-464', `the camera stops at the bottom-right edge: -704,-464 for a 1024 x 704 map (got ${at(pic('map:brindlemere'))})`);
map.lookAt(100.6, 300.4);
must(at(pic('map:brindlemere')) === '0,-180', `the camera moves in whole pixels (lookAt(100.6, 300.4) -> 0,-180; got ${at(pic('map:brindlemere'))})`);
await map.load('rowan-house');
map.lookAt(112, 88);
must(at(pic('map:rowan-house')) === '48,32' && at(pic('map:rowan-house:over')) === '48,32', `a map smaller than the screen (224 x 176) is centred: drawn at 48,32 (got ${at(pic('map:rowan-house'))})`);
map.lookAt(0, 0);
must(at(pic('map:rowan-house')) === '48,32' && same(map.toScreen(0, 0), {x: 48, y: 32}), 'and stays centred wherever it looks');
// the real drawing layer, in headless Chromium: the map is on the screen where the camera says
let st = null;
try {
  st = await B.openStage();
  await st.ev(`const e = __stage.engine, M = await __stage.use('systems/map.js'); e.map = M.createMap(e); await e.map.load('brindlemere'); e.map.lookAt(696, 536); return true;`);
  await st.wait(400);
  const shot = await st.shot(), ground = B.readPng(asset('game/assets/maps/brindlemere.png')), over = B.readPng(asset('game/assets/maps/brindlemere-over.png'));
  let n = 0, good = 0, firstBad = '';
  for (let sy = 6; sy < 240; sy += 13) for (let sx = 5; sx < 320; sx += 11) {
    const mx = 536 + sx, my = 416 + sy; if (over.at(mx, my)[3] !== 0) continue; n++;
    if (B.near(shot.at(sx, sy), ground.at(mx, my), 24)) good++; else if (!firstBad) firstBad = `screen ${sx},${sy} is ${shot.at(sx, sy).slice(0, 3)}, the map at ${mx},${my} is ${ground.at(mx, my).slice(0, 3)}`;
  }
  must(n > 100 && good >= 0.9 * n, `in the browser the ground picture is drawn with the camera at 536,416: ${good} of ${n} sampled pixels match (${firstBad})`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (e) { must(false, 'browser: ' + (e && e.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-525: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/map.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-525: systems/map.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-525' : 'PASS step-525'); process.exit(failed ? 1 : 0);
