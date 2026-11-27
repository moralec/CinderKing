// step 697 (systems/walk.js): node plans/v2-m4-a/tests/step-697.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-697: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-697: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const WF = await import(pathToFileURL(asset('../tests/walkfix.mjs')).href);
const W = await load('systems/walk.js');
let e = await WF.walkEngine(); let walk = W.createWalk(e); e.walk = walk;
await e.fx.fade('in'); e.log.length = 0;   // the screen is clear before
// a saved game's place: {map, x, y, facing}
await walk.enter({map: 'field', x: 4, y: 3, facing: 'left'}, null);
const L = e.log;
must(L[0] === 'fade out' && L.includes('load field') && L[L.length - 1] === 'fade in', `enter with a place object fades out, loads its map and fades in, as with "map#name" (log: ${JSON.stringify(L)})`);
must(L.includes('put rowan 4,3 left'), `Rowan is put on that cell, facing that way (log: ${JSON.stringify(L)})`);
must(e.state.at.map === 'field' && e.state.at.x === 4 && e.state.at.y === 3 && e.state.at.facing === 'left', `the state's place is set (${JSON.stringify(e.state.at)})`);
must(L.indexOf('put rowan 4,3 left') > L.findIndex((l) => l.startsWith('places ')), 'people and things are placed first (refresh), then Rowan, as before');
must(L.some((l) => l.startsWith('fire enter') && l.includes('"map":"field"')), 'enter triggers fire for the map as before');
must(walk.busy() === false, 'busy() is false after');
// a place with no facing faces down
e.log.length = 0; await walk.enter({map: 'field', x: 2, y: 2}, 'field');
must(e.log.includes('put rowan 2,2 down'), 'a place with no facing faces down');
// the string form still works
e.log.length = 0; await walk.enter('field#corner', null);
must(e.log.includes('put rowan 1,4 down'), '"map#name" still works');
must(await rejects(walk.enter(42, null), /42/), 'something that is neither "map#name" nor {map, x, y} rejects naming it');
must(await rejects(walk.enter({map: 'field', x: 2}, null), /field/), 'a place object without x and y rejects naming it');
must(walk.busy() === false, 'busy() is false after a failed enter');
} catch (e) { failed++; console.log(`FAIL step-697: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-697: systems/walk.js must not use Phaser, window, document or a default export'); }
console.log(failed ? 'FAIL step-697' : 'PASS step-697'); process.exit(failed ? 1 : 0);
