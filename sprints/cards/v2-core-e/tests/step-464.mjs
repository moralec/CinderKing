// step 464 (core/story.js): node plans/v2-core-e/tests/step-464.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-464: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-464: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
const read = (f) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-e/assets/' + f), 'utf8'));
const pack = read('prologue-pack.json'); const ST = read('prologue-states.json').states;
const st = (k) => JSON.parse(J(ST[k]));   // a fresh copy of a story state
for (const name of ["talkFor", "repliesFor", "lineFor", "thingsOn", "entryFor", "placesOn", "gateFor", "closedBlocks"]) must(typeof S[name] === 'function', `core/story.js must export ${name}`);
const thing = (id) => pack.things.find(t => t.id === id);
const EAST = pack.gates[0].line, NORTH = pack.gates[1].line;
must(S.gateFor(pack, 'brindlemere', 'east', st('start')) === EAST, 'gateFor: the east road is closed at the start (until chapter-1): its line');
must(S.gateFor(pack, 'brindlemere', 'east-gate', st('start')) === EAST, 'gateFor: the gate is found by its block name too');
must(S.gateFor(pack, 'brindlemere', 'north', st('chapter-1')) === NORTH, 'gateFor: the north road stays closed in chapter 1 (until chapter-2)');
must(S.gateFor(pack, 'brindlemere', 'east', st('morning')) === EAST, 'gateFor: still closed in the morning (the crypt quest is on but at stage 0)');
must(S.gateFor(pack, 'brindlemere', 'east', st('chapter-1')) === null, 'gateFor: the east road opens at chapter-1 (null)');
must(S.gateFor(pack, 'brindlemere', 'nowhere', st('start')) === null, 'gateFor: null when no gate has that exit or block');
must(S.gateFor(pack, 'rowan-house', 'east', st('start')) === null, 'gateFor: null for a gate of another map');
must(J(S.closedBlocks(pack, 'brindlemere', st('start'))) === J(['east-gate']), `closedBlocks: ['east-gate'] while the east road is closed (got ${J(S.closedBlocks(pack, 'brindlemere', st('start')))})`);
must(J(S.closedBlocks(pack, 'brindlemere', st('chapter-1'))) === '[]', 'closedBlocks: [] once it opens (the other gates have no block)');
must(J(S.closedBlocks(pack, 'rowan-house', st('start'))) === '[]', 'closedBlocks: [] for a map with no gates');
const twice = {gates: [{map: 'm', exit: 'a', block: 'b1', until: 'morning'}, {map: 'm', exit: 'c', block: 'b1', until: 'morning'}], quests: {}};
must(J(S.closedBlocks(twice, 'm', st('start'))) === J(['b1']), 'closedBlocks: each block name once');
} catch (e) { failed++; console.log(`FAIL step-464: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only; imports only cond.js and state.js
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/story.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-464: core/story.js must not use Phaser, window, document or a default export (engine rule D0)'); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (!['./cond.js', './state.js'].includes(m[1])) { failed++; console.log(`FAIL step-464: core/story.js may import only ./cond.js and ./state.js (found ${m[1]})`); }
if (!/from\s+['"]\.\/cond\.js['"]/.test(src)) { failed++; console.log("FAIL step-464: core/story.js must import cond from './cond.js'"); }
console.log(failed ? 'FAIL step-464' : 'PASS step-464'); process.exit(failed ? 1 : 0);
