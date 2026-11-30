// step 524 (systems/map.js): node plans/v2-walk-a/tests/step-524.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-524: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-524: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-a/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const T = await load('core/tiled.js');
const M = await load('systems/map.js');
must(typeof M.createMap === 'function', 'systems/map.js must export createMap');
const engine = {config: {SCREEN: {W: 320, H: 240}, TILE: 16}, content: {game: {maps: ['brindlemere', 'rowan-house']}, maps: {}},
  screen: F.fakeScreen(asset('game')), draw: F.fakeDraw()};
const map = M.createMap(engine);
for (const f of ['load', 'current', 'setBlocks', 'solid']) must(typeof map[f] === 'function', `createMap(engine) returns ${f}()`);
const p = map.load('brindlemere');
must(p && typeof p.then === 'function', 'load(id) returns a promise');
await p;
must(map.current() && map.current().id === 'brindlemere' && engine.content.maps.brindlemere === map.current(), 'after load, current() is the GameMap (loaded through content.js loadMap)');
const imgs = engine.screen.calls.filter((c) => c.kind === 'image');
must(imgs.some((c) => c.key === 'map:brindlemere' && c.url === 'assets/maps/brindlemere.png') && imgs.some((c) => c.key === 'map:brindlemere:over' && c.url === 'assets/maps/brindlemere-over.png'),
  `the ground picture is loaded as key "map:brindlemere" and the over picture as "map:brindlemere:over", from the map's paths (asked: ${JSON.stringify(imgs)})`);
const g = engine.draw.live().find((h) => h.key === 'map:brindlemere'), o = engine.draw.live().find((h) => h.key === 'map:brindlemere:over');
must(g && g.kind === 'image' && g.layer === 'ground', 'the ground picture is drawn whole with draw.image on the layer "ground"');
must(o && o.kind === 'image' && o.layer === 'over', 'the over picture is drawn whole with draw.image on the layer "over"');
const cur = map.current(); let bad = 0, first = '';
for (let y = 0; y < cur.h; y++) for (let x = 0; x < cur.w; x++) { const k = T.kindAt(cur, x, y), want = k === 'solid' || k === 'water';
  if (map.solid(x, y) !== want) { bad++; if (!first) first = `${x},${y} is ${k} but solid() says ${map.solid(x, y)}`; } }
must(bad === 0, `solid(x, y) agrees with the walk layer on every cell (solid and water are solid; walk and door are not): ${bad} cells differ, first ${first}`);
must(map.solid(-1, 3) === true && map.solid(64, 3) === true, 'outside the map is solid');
map.setBlocks(['east-gate']);
must(map.solid(57, 11) === true && map.solid(58, 11) === true && map.solid(57, 12) === false, 'a closed block makes its cells solid');
map.setBlocks([]);
must(map.solid(57, 11) === false, 'setBlocks([]) opens them again');
must(throws(() => map.setBlocks(['no-such-gate']), /no-such-gate/), 'setBlocks with a block the map lacks throws naming it');
map.setBlocks(['east-gate']);
await map.load('rowan-house');
must(map.current().id === 'rowan-house', 'load another map: current() is the new map');
must(g.destroyed && o.destroyed, "the last map's picture handles are destroyed");
must(engine.screen.freed.includes('map:brindlemere') && engine.screen.freed.includes('map:brindlemere:over'), "the last map's pictures are freed (screen.free)");
must(engine.draw.live().some((h) => h.key === 'map:rowan-house' && h.layer === 'ground'), "the new map's ground is drawn");
must(map.solid(7, 9) === false && map.solid(0, 0) === true, "solid() answers for the new map");
await map.load('brindlemere');
must(map.solid(57, 11) === false, 'loading a map starts with no closed blocks');
} catch (e) { failed++; console.log(`FAIL step-524: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/map.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-524: systems/map.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-524' : 'PASS step-524'); process.exit(failed ? 1 : 0);
