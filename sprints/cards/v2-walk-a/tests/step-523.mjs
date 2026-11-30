// step 523 (core/content.js): node plans/v2-walk-a/tests/step-523.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-523: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-523: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-a/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const C = await load('core/content.js');
for (const f of ['loadContent', 'ContentError', 'loadMap', 'resolve']) must(typeof C[f] === 'function', `core/content.js must export ${f}`);
const asked = [];
const getJson = (p) => { asked.push(p); const f = asset('game/' + p); return fs.existsSync(f) ? Promise.resolve(JSON.parse(fs.readFileSync(f, 'utf8'))) : Promise.reject(new Error('404 ' + p)); };
const content = {game: {maps: ['brindlemere', 'rowan-house', 'kettle']}, maps: {}};
must(throws(() => C.resolve(content, 'rowan-house#door'), /rowan-house/), 'resolve on a map not loaded yet throws naming the map');
const m = await C.loadMap(content, 'brindlemere', getJson);
must(asked[0] === 'data/maps/brindlemere.tmj', `loadMap reads data/maps/<id>.tmj (asked ${asked[0]})`);
must(m && m.id === 'brindlemere' && m.w === 64 && content.maps.brindlemere === m, 'loadMap gives the GameMap (parseMap) and keeps it in content.maps');
must(m.ground === 'assets/maps/brindlemere.png' && m.over === 'assets/maps/brindlemere-over.png', `the pictures' paths are resolved against the map file's folder: assets/maps/brindlemere.png (got ${m.ground}, ${m.over})`);
const again = await C.loadMap(content, 'brindlemere', getJson);
must(again === m && asked.length === 1, 'a map already loaded is given again without reading the file');
must(same(C.resolve(content, 'brindlemere#rowan'), {map: 'brindlemere', x: 43, y: 33, facing: 'down'}), `resolve('brindlemere#rowan') is {map, x: 43, y: 33, facing: 'down'} (got ${JSON.stringify(C.resolve(content, 'brindlemere#rowan'))})`);
must(same(C.resolve(content, 'brindlemere#pond-bench'), {map: 'brindlemere', x: 10, y: 26, facing: 'down'}), 'resolve a spot');
await C.loadMap(content, 'rowan-house', getJson);
must(same(C.resolve(content, 'rowan-house#door'), {map: 'rowan-house', x: 7, y: 9, facing: 'up'}), 'resolve the house door after loading the house');
must(throws(() => C.resolve(content, 'brindlemere#nowhere'), /nowhere/), 'resolve a place the map lacks throws naming it');
must(throws(() => C.resolve(content, 'brindlemere'), /brindlemere/), "resolve a ref without '#' throws naming it");
let e = null; try { await C.loadMap(content, 'thornwood', getJson); } catch (x) { e = x; }
must(e && e.name === 'ContentError' && e.file === 'data/game.json' && e.field === 'maps', `a map the manifest does not list: ContentError file data/game.json, field maps (got ${e && `${e.name} ${e.file} ${e.field}`})`);
e = null; try { await C.loadMap(content, 'kettle', getJson); } catch (x) { e = x; }
must(e && e.name === 'ContentError' && e.file === 'data/maps/kettle.tmj', `a listed map with no file: ContentError naming data/maps/kettle.tmj (got ${e && `${e.name} ${e.file}: ${e.message}`})`);
const wrongId = (p) => getJson(p.replace('kettle', 'rowan-house'));
e = null; try { await C.loadMap(content, 'kettle', wrongId); } catch (x) { e = x; }
must(e && e.name === 'ContentError' && e.file === 'data/maps/kettle.tmj' && e.field === 'id', `a map file whose id is another map's: ContentError file data/maps/kettle.tmj, field id (got ${e && `${e.name} ${e.file} ${e.field}`})`);
const broken = (p) => getJson(p.replace('kettle', 'brindlemere')).then((t) => { t.layers = t.layers.filter((l) => l.name !== 'walk'); return t; });
e = null; try { await C.loadMap(content, 'kettle', broken); } catch (x) { e = x; }
must(e && e.name === 'ContentError' && e.file === 'data/maps/kettle.tmj' && /walk/.test(e.message), `a map parseMap refuses: ContentError naming the file, with parseMap's message (got ${e && `${e.name} ${e.file}: ${e.message}`})`);
} catch (e) { failed++; console.log(`FAIL step-523: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/content.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-523: core/content.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-523' : 'PASS step-523'); process.exit(failed ? 1 : 0);
