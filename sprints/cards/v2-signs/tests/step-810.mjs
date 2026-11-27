// step 810 (data: the signs' spots on the Brindlemere map): node plans/v2-signs/tests/step-810.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import {execFileSync} from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-810: ${msg}`); } };
try {
let t = null;
try { t = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/maps/brindlemere.tmj'), 'utf8')); } catch (e) { must(false, `data/maps/brindlemere.tmj is not valid JSON: ${e.message}`); }
if (t) {
  const tiled = await import(pathToFileURL(path.resolve(process.cwd(), 'core/tiled.js')).href);
  let m = null; try { m = tiled.parseMap(t); } catch (e) { must(false, `the map does not parse: ${e.message}`); }
  if (m) {
    must(m.spots['crossroads-sign'] && m.spots['crossroads-sign'].x === 36 && m.spots['crossroads-sign'].y === 31, `spot "crossroads-sign" on cell 36,31 (got ${JSON.stringify(m.spots['crossroads-sign'])})`);
    must(m.spots['notice-sign'] && m.spots['notice-sign'].x === 55 && m.spots['notice-sign'].y === 19, `spot "notice-sign" on cell 55,19 (got ${JSON.stringify(m.spots['notice-sign'])})`);
    for (const s of ['maren-door', 'pond-bench', 'reeds', 'north-grass', 'magpie-nest', 'rowan-gate']) must(m.spots[s], `the spot "${s}" is kept`);
    must(['rowan', 'kettle', 'fenn', 'barn', 'chapel'].every((d) => m.doors[d]) && ['west', 'north', 'south', 'east'].every((x) => m.exits[x]) && m.blocks['east-gate'] && m.zones.wheat, 'the doors, exits, block and zones are kept');
    // the sign posts are solid cells; Rowan reaches a cell next to each
    must(tiled.kindAt(m, 36, 31) === 'solid' && tiled.kindAt(m, 36, 32) === 'walk', 'the crossroads post (36,31) is solid, the cell below it (36,32) walkable');
    must(tiled.kindAt(m, 55, 19) === 'solid' && tiled.kindAt(m, 55, 20) === 'walk', 'the notice board post (55,19) is solid, the cell below it (55,20) walkable');
  }
  const objs = (t.layers.find((l) => l.type === 'objectgroup') || {objects: []}).objects;
  const ids = objs.map((o) => o.id);
  must(new Set(ids).size === ids.length && ids.every((i) => Number.isInteger(i)), 'every object has its own whole-number id');
  must(Number.isInteger(t.nextobjectid) && t.nextobjectid > Math.max(...ids), `nextobjectid (${t.nextobjectid}) is above every object id (${Math.max(...ids)})`);
  const sp = objs.filter((o) => o.name === 'crossroads-sign' || o.name === 'notice-sign');
  must(sp.length === 2 && sp.every((o) => o.type === 'spot' && o.point === true), `the two new objects are points of type "spot", like the other spots (got ${JSON.stringify(sp)})`);
  must(t.layers.map((l) => l.name).join() === 'ground,walk,over,places', `the layers are kept (got ${t.layers.map((l) => l.name).join()})`);
}
try { execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), stdio: 'pipe'}); } catch (e) { must(false, `test/data-check.mjs fails: ${String(e.stdout || '').split('\n').filter((l) => /FAIL|fail|Error/.test(l)).slice(0, 3).join(' | ')}`); }
} catch (e) { failed++; console.log(`FAIL step-810: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-810' : 'PASS step-810'); process.exit(failed ? 1 : 0);
