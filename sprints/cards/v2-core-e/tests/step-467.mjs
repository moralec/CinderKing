// step 467 (core/story.js): node plans/v2-core-e/tests/step-467.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-467: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-467: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
const read = (f) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-e/assets/' + f), 'utf8'));
const pack = read('prologue-pack.json'); const ST = read('prologue-states.json').states;
const st = (k) => JSON.parse(J(ST[k]));   // a fresh copy of a story state
for (const name of ["talkFor", "repliesFor", "lineFor", "thingsOn", "entryFor", "placesOn", "gateFor", "closedBlocks", "lockFor", "lightFor", "journal", "encounterFor", "triggersFor"]) must(typeof S[name] === 'function', `core/story.js must export ${name}`);
const thing = (id) => pack.things.find(t => t.id === id);
must(S.encounterFor(pack, 'brindlemere', ['wheat'], st('chest')) === pack.encounters[0], 'encounterFor: the wheat fights once Rowan is armed (the entry itself)');
must(S.encounterFor(pack, 'brindlemere', ['wheat'], st('key-given')) === null, 'encounterFor: no fights while Rowan has no weapon');
must(S.encounterFor(pack, 'brindlemere', ['road', 'wheat'], st('storm')) === pack.encounters[0], 'encounterFor: any of the zones Rowan stands in');
must(S.encounterFor(pack, 'brindlemere', ['road'], st('chest')) === null && S.encounterFor(pack, 'brindlemere', [], st('chest')) === null, 'encounterFor: null outside the zone');
must(S.encounterFor(pack, 'thornwood', ['wheat'], st('chest')) === null, 'encounterFor: null on another map');
const ids = (k, d, s) => S.triggersFor(pack, k, d, s).map(t => t.id);
must(J(ids('enter', {map: 'brindlemere', from: 'rowan-house'}, st('chest'))) === J(['p5-storm']), 'triggersFor: stepping out of the house after the chest starts the storm');
must(J(ids('enter', {map: 'brindlemere', from: 'brass-kettle'}, st('chest'))) === '[]', "triggersFor: not when he comes from another map (the trigger's from)");
must(J(ids('enter', {map: 'rowan-house', from: 'brindlemere'}, st('chest'))) === '[]', 'triggersFor: not on another map');
must(J(ids('enter', {map: 'brindlemere', from: 'rowan-house'}, st('key-given'))) === '[]', 'triggersFor: not before the chest (its when)');
const used = st('chest'); used.used.push('p5-storm');
must(J(ids('enter', {map: 'brindlemere', from: 'rowan-house'}, used)) === '[]', 'triggersFor: a used once trigger is left out');
const nofrom = {quests: {}, triggers: [{id: 'any', on: 'enter', map: 'brindlemere', run: 'x'}]};
must(S.triggersFor(nofrom, 'enter', {map: 'brindlemere', from: 'fenn-store'}, st('start')).length === 1, 'triggersFor: a trigger with no from fires from anywhere');
must(J(ids('wear', {item: 'rapier'}, st('key-given'))) === J(['p4-fits']), 'triggersFor: wearing the rapier the first time');
must(J(ids('wear', {item: 'moonpetal-draught'}, st('key-given'))) === '[]', 'triggersFor: not for an item not in its list');
must(J(ids('wear', {item: 'shield'}, st('storm'))) === '[]', 'triggersFor: the wear trigger is used up after once');
let threw = false; try { S.triggersFor(pack, 'talk', {}, st('start')); } catch (e) { threw = /unknown trigger kind/.test(e.message); }
must(threw, "triggersFor with another kind throws 'unknown trigger kind'");
} catch (e) { failed++; console.log(`FAIL step-467: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only; imports only cond.js and state.js
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/story.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-467: core/story.js must not use Phaser, window, document or a default export (engine rule D0)'); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (!['./cond.js', './state.js'].includes(m[1])) { failed++; console.log(`FAIL step-467: core/story.js may import only ./cond.js and ./state.js (found ${m[1]})`); }
if (!/from\s+['"]\.\/cond\.js['"]/.test(src)) { failed++; console.log("FAIL step-467: core/story.js must import cond from './cond.js'"); }
console.log(failed ? 'FAIL step-467' : 'PASS step-467'); process.exit(failed ? 1 : 0);
