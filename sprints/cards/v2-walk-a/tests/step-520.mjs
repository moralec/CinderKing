// step 520 (core/tiled.js): node plans/v2-walk-a/tests/step-520.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-520: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-520: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-a/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const T = await load('core/tiled.js');
must(typeof T.parseMap === 'function', 'core/tiled.js must export parseMap');
const m = T.parseMap(tmj('brindlemere'));
must(m.id === 'brindlemere' && m.name === 'Brindlemere', `id and name come from the map's properties (got ${m.id}, ${m.name})`);
must(m.w === 64 && m.h === 44 && m.tile === 16, `Brindlemere r04 is 64 x 44 tiles of 16 px (got ${m.w} x ${m.h}, tile ${m.tile})`);
must(m.ground === '../../assets/maps/brindlemere.png' && m.over === '../../assets/maps/brindlemere-over.png', `ground and over are the image layers' paths as written (got ${m.ground}, ${m.over})`);
must(m.walk instanceof Uint8Array && m.walk.length === 64 * 44, 'walk is a Uint8Array of w * h numbers');
const n = (v) => m.walk.filter((k) => k === v).length;
must(m.walk[0] === 2 && m.walk[32] === 1 && n(4) === 11 && n(3) === 184, `walk holds the layer's numbers row by row (cell 0 solid, cell 32 walk, 11 doors, 184 water; got ${m.walk[0]}, ${m.walk[32]}, ${n(4)}, ${n(3)})`);
must(Object.keys(m.doors).length === 11, `eleven doors (got ${Object.keys(m.doors).length})`);
must(same(m.doors.rowan, {x: 43, y: 32, out: {x: 43, y: 33}, to: 'rowan-house#door', dir: null}), `doors.rowan is {x: 43, y: 32, out: {x: 43, y: 33}, to: 'rowan-house#door', dir: null} (got ${JSON.stringify(m.doors.rowan)})`);
must(m.doors.barn && m.doors.barn.to === null && m.doors.barn.dir === null, 'a door with no `to` has to: null (and dir: null when it has none)');
must(Object.keys(m.exits).length === 4, `four exits (got ${Object.keys(m.exits).length})`);
must(m.exits.east && same(m.exits.east.cells, [{x: 63, y: 3}, {x: 63, y: 4}]), `exits.east.cells is [{x: 63, y: 3}, {x: 63, y: 4}] (got ${JSON.stringify(m.exits.east)})`);
must(m.exits.north && same(m.exits.north.cells, [{x: 32, y: 0}, {x: 33, y: 0}]), `exits.north.cells is [{x: 32, y: 0}, {x: 33, y: 0}], row by row (got ${JSON.stringify(m.exits.north)})`);
must(m.blocks['east-gate'] && same(m.blocks['east-gate'].cells, [{x: 57, y: 11}, {x: 58, y: 11}]), `blocks['east-gate'].cells is [{x: 57, y: 11}, {x: 58, y: 11}] (got ${JSON.stringify(m.blocks)})`);
must(same(m.zones.wheat, [{x0: 15, y0: 2, x1: 19, y1: 7}, {x0: 36, y0: 2, x1: 50, y1: 8}]), `zones.wheat holds both fields as cell rectangles (got ${JSON.stringify(m.zones)})`);
must(same(m.spots['rowan-gate'], {x: 43, y: 35}) && Object.keys(m.spots).length === 6, `spots['rowan-gate'] is {x: 43, y: 35}, six spots (got ${JSON.stringify(m.spots)})`);
const r = T.parseMap(tmj('rowan-house'));
must(r.w === 14 && r.h === 11 && same(r.doors.door, {x: 7, y: 10, out: {x: 7, y: 9}, to: 'brindlemere#rowan', dir: null}), `Rowan's house: 14 x 11, its door {x: 7, y: 10, out: {x: 7, y: 9}, to: 'brindlemere#rowan', dir: null} (got ${r.w} x ${r.h}, ${JSON.stringify(r.doors.door)})`);
must(same(r.exits, {}) && same(r.blocks, {}) && same(r.zones, {}) && same(r.spots.bed, {x: 1, y: 4}), 'a room with no exits, blocks or zones has empty objects for them');
const noOver = tmj('rowan-house'); noOver.layers = noOver.layers.filter((l) => l.name !== 'over');
must(T.parseMap(noOver).over === null, 'a map with no over layer has over: null');
const dirDoor = tmj('rowan-house'); dirDoor.layers.find((l) => l.type === 'objectgroup').objects[0].properties.push({name: 'dir', type: 'string', value: 'down'});
must(T.parseMap(dirDoor).doors.door.dir === 'down', "a door's dir property is kept");
const noWalk = tmj('brindlemere'); noWalk.layers = noWalk.layers.filter((l) => l.name !== 'walk');
must(throws(() => T.parseMap(noWalk), /brindlemere/) && throws(() => T.parseMap(noWalk), /walk/), 'a map missing its walk layer throws an Error naming the map and "walk"');
const short = tmj('brindlemere'); short.layers.find((l) => l.name === 'walk').data.pop();
must(throws(() => T.parseMap(short), /walk/), 'a walk layer with the wrong number of cells throws naming "walk"');
const noGround = tmj('rowan-house'); noGround.layers = noGround.layers.filter((l) => l.name !== 'ground');
must(throws(() => T.parseMap(noGround), /ground/), 'a map missing its ground layer throws naming "ground"');
const odd = tmj('rowan-house'); odd.layers.find((l) => l.type === 'objectgroup').objects.push({name: 'pot', type: 'chest', x: 0, y: 0, width: 16, height: 16});
must(throws(() => T.parseMap(odd), /pot/), 'an object of an unknown type throws naming the object');
const noOut = tmj('rowan-house'); noOut.layers.find((l) => l.type === 'objectgroup').objects[0].properties = [];
must(throws(() => T.parseMap(noOut), /door/), 'a door without an out property throws naming the door');
} catch (e) { failed++; console.log(`FAIL step-520: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/tiled.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-520: core/tiled.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-520' : 'PASS step-520'); process.exit(failed ? 1 : 0);
