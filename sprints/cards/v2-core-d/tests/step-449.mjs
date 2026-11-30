// step 449 (core/state.js): node plans/v2-core-d/tests/step-449.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-449: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-449: ${msg}`); } };
try {
const S = await load('core/state.js');
const s = S.newState({start: {at: 'brindlemere#rowan', facing: 'down', gold: 15, hero: {name: 'Rowan', cls: 'Ranger', stats: {str: 16}}}}, {});
must(s.hero.cls === 'Ranger', `newState must copy game.start.hero.cls into state.hero.cls (got ${s.hero.cls})`);
must(s.hero.name === 'Rowan', `newState must copy game.start.hero.name into state.hero.name (got ${s.hero.name})`);
must(s.hero.level === 1 && s.hero.stats.str === 16 && s.gold === 15, 'the rest of newState stays as it was');
const t = S.newState({start: {at: 'a#b', facing: 'up', gold: 0, hero: {stats: {}}}}, {});
must(!('cls' in t.hero) || t.hero.cls === undefined || t.hero.cls === null, 'with no cls in the manifest, none is invented');
} catch (e) { failed++; console.log(`FAIL step-449: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/state.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-449: core/state.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-449' : 'PASS step-449'); process.exit(failed ? 1 : 0);
