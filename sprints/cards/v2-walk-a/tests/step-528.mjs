// step 528 (systems/actors.js): node plans/v2-walk-a/tests/step-528.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-528: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-528: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-a/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset("../tests/fakes.mjs")).href);
const cast = JSON.parse(fs.readFileSync(asset("game/data/cast.json"), "utf8"));
const cam = {x: 0, y: 0, looks: []}, walls = new Set();
const fakeMap = {lookAt(px, py) { cam.looks.push([px, py]); cam.x = px - 160; cam.y = py - 120; }, toScreen: (px, py) => ({x: px - cam.x, y: py - cam.y}), solid: (x, y) => walls.has(x + "," + y) || x < 0 || y < 0 || x > 30 || y > 30};
const mkEngine = (extra) => Object.assign({config: {SCREEN: {W: 320, H: 240}, TILE: 16, WALK_MS: 200}, content: {cast}, screen: F.fakeScreen(asset("game")), draw: F.fakeDraw(), map: fakeMap}, extra);
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const {makeClock} = await load('core/clock.js');
const A = await load('systems/actors.js');
const hc = F.handClock(makeClock), engine = mkEngine({clock: hc.clock}), actors = A.createActors(engine);
must(typeof actors.walkTo === 'function', 'createActors(engine) returns walkTo()');
// a wall down the whole column x = 8 but for one gap at (8,10), where a coin lies (not solid)
for (let y = 0; y <= 30; y++) if (y !== 10) walls.add('8,' + y);
await actors.put('rowan', 5, 5, 'down');
await actors.setPlaces([{who: 'elder-maren', x: 5, y: 8, facing: 'down', pose: null}]);
await actors.setThings([{id: 'lost-coin', x: 8, y: 10, sprite: null, solid: false}]);
const before = cam.looks.length;
const res = await hc.run(actors.walkTo('rowan', 11, 5));
must(res.done && !res.error, `walkTo resolves when he arrives (${res.error ? res.error.message : res.done ? '' : 'never resolved'})`);
must(same([actors.where('rowan').x, actors.where('rowan').y], [11, 5]), `he ends on 11,5 (got ${JSON.stringify(actors.where('rowan'))})`);
const cells = [...new Set(cam.looks.slice(before).filter(([x, y]) => (x - 8) % 16 === 0 && (y - 8) % 16 === 0).map(([x, y]) => `${(x - 8) / 16},${(y - 8) / 16}`))];
must(!cells.some((c) => walls.has(c)) && !cells.includes('5,8'), `he never stands on a solid cell or on a person (cells: ${cells.join(' ')})`);
must(cells.includes('8,10'), 'a thing that is not solid does not block the way (he goes through the gap where the coin lies)');
must(res.ms >= 16 * 200 && res.ms <= 16 * 200 + 200, `the shortest way: 16 steps of WALK_MS through the gap, ${res.ms} ms by the clock`);
const r2 = await hc.run(actors.walkTo('rowan', 11, 5));
must(r2.done && !r2.error && r2.ms <= 20, 'walkTo the cell he is on resolves at once');
await actors.setPlaces([{who: 'elder-maren', x: 8, y: 10, facing: 'down', pose: null}]);
const r3 = await hc.run(actors.walkTo('rowan', 3, 5));
must(r3.done && r3.error && /no path/.test(r3.error.message) && /rowan/.test(r3.error.message), `a person standing in the gap blocks it: walkTo rejects with "no path" naming who (got ${r3.error ? r3.error.message : 'no error'})`);
await actors.setPlaces([]); await actors.setThings([{id: 'old-chest', x: 8, y: 10, sprite: null, solid: true}]);
const r4 = await hc.run(actors.walkTo('rowan', 3, 5));
must(r4.done && r4.error && /no path/.test(r4.error.message), 'a solid thing in the gap blocks it too');
must(same([actors.where('rowan').x, actors.where('rowan').y], [11, 5]), 'when there is no path he does not move');
// the real drawing layer: Rowan stands in the middle of the screen over the map, and a step moves the map under him
let st = null;
try {
  st = await B.openStage();
  await st.ev(`const e = __stage.engine; e.map = (await __stage.use('systems/map.js')).createMap(e); e.actors = (await __stage.use('systems/actors.js')).createActors(e);
    await e.map.load('brindlemere'); await e.actors.put('rowan', 43, 33, 'down'); return true;`);
  await st.wait(300);
  const ground = B.readPng(asset('game/assets/maps/brindlemere.png')), sheet = B.readPng(asset('game/assets/people/rowan-0.png'));
  const camX = 43 * 16 + 8 - 160, camY = 33 * 16 + 8 - 120;
  let shot = await st.shot(), body = 0, match = 0, n = 0;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (sheet.at(x, y)[3] > 200) { n++; if (B.near(shot.at(136 + x, 84 + y), sheet.at(x, y), 24)) match++; }
  must(n > 100 && match >= 0.8 * n, `in the browser Rowan's standing frame is drawn at 136,84 (feet on his tile, camera on him): ${match} of ${n} of his pixels match`);
  await st.ev(`__stage.p = __stage.engine.actors.step('rowan', 'down').then(() => 'done'); return true;`);
  await st.wait(80);
  const moving = await st.ev(`return __stage.engine.actors.where('rowan');`);
  const end = await st.ev(`return await __stage.p;`);
  await st.wait(150);
  shot = await st.shot(); let gm = 0, gn = 0;
  for (let sy = 5; sy < 240; sy += 17) for (let sx = 3; sx < 320; sx += 13) { if (sx > 120 && sx < 200 && sy > 70 && sy < 150) continue; gn++;
    const want = ground.at(camX + sx, camY + 16 + sy); if (B.near(shot.at(sx, sy), want, 24)) gm++; }
  must(end === 'done' && moving.y === 34, `a step in the browser resolves (got ${end}; where() during it: ${JSON.stringify(moving)})`);
  must(gn > 50 && gm >= 0.75 * gn, `after a step down the map has moved up 16 px under him (the camera follows): ${gm} of ${gn} sampled pixels match`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (e) { must(false, 'browser: ' + (e && e.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-528: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/actors.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-528: systems/actors.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-528' : 'PASS step-528'); process.exit(failed ? 1 : 0);
