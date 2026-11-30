// step 521 (core/tiled.js): node plans/v2-walk-a/tests/step-521.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-521: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-521: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-a/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const T = await load('core/tiled.js');
for (const f of ['parseMap', 'kindAt', 'doorAt', 'exitAt', 'zonesAt', 'placeOf']) must(typeof T[f] === 'function', `core/tiled.js must export ${f}`);
const m = T.parseMap(tmj('brindlemere')), r = T.parseMap(tmj('rowan-house'));
must(T.kindAt(m, 0, 0) === 'solid' && T.kindAt(m, 32, 0) === 'walk' && T.kindAt(m, 43, 32) === 'door' && T.kindAt(m, 16, 24) === 'water', `kindAt gives walk, solid, water, door from the walk layer (got ${T.kindAt(m, 0, 0)}, ${T.kindAt(m, 32, 0)}, ${T.kindAt(m, 43, 32)}, ${T.kindAt(m, 16, 24)})`);
must(T.kindAt(m, -1, 5) === 'solid' && T.kindAt(m, 64, 0) === 'solid' && T.kindAt(m, 3, 44) === 'solid' && T.kindAt(m, 3, -1) === 'solid', 'kindAt outside the map is solid');
must(T.doorAt(m, 43, 32) === 'rowan' && T.doorAt(m, 7, 8) === 'barn' && T.doorAt(m, 43, 33) === null, 'doorAt gives the door on that cell or null');
must(T.exitAt(m, 63, 4) === 'east' && T.exitAt(m, 0, 20) === 'west' && T.exitAt(m, 62, 4) === null, 'exitAt gives the exit holding that cell or null');
must(same(T.zonesAt(m, 16, 3), ['wheat']) && same(T.zonesAt(m, 50, 8), ['wheat']) && same(T.zonesAt(m, 30, 30), []), 'zonesAt gives the names of the zones holding the cell (edges included), [] for none');
const two = tmj('brindlemere'); two.layers.find((l) => l.type === 'objectgroup').objects.push({name: 'meadow', type: 'zone', x: 240, y: 32, width: 32, height: 32});
must(same(T.zonesAt(T.parseMap(two), 16, 3), ['wheat', 'meadow']), 'zonesAt lists every zone holding the cell, each name once');
must(same(T.placeOf(m, 'rowan'), {x: 43, y: 33, facing: 'down'}), `placeOf a door is its out cell facing away from the door (got ${JSON.stringify(T.placeOf(m, 'rowan'))})`);
must(same(T.placeOf(r, 'door'), {x: 7, y: 9, facing: 'up'}), `placeOf Rowan's house door is {x: 7, y: 9, facing: 'up'} (got ${JSON.stringify(T.placeOf(r, 'door'))})`);
must(same(T.placeOf(m, 'rowan-gate'), {x: 43, y: 35, facing: 'down'}), `placeOf a spot is its cell, facing down (got ${JSON.stringify(T.placeOf(m, 'rowan-gate'))})`);
must(throws(() => T.placeOf(m, 'nowhere'), /nowhere/), 'placeOf a name the map does not have throws naming it');
} catch (e) { failed++; console.log(`FAIL step-521: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/tiled.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-521: core/tiled.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-521' : 'PASS step-521'); process.exit(failed ? 1 : 0);
