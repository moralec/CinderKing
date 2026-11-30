// step 465 (core/story.js): node plans/v2-core-e/tests/step-465.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-465: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-465: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
const read = (f) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-e/assets/' + f), 'utf8'));
const pack = read('prologue-pack.json'); const ST = read('prologue-states.json').states;
const st = (k) => JSON.parse(J(ST[k]));   // a fresh copy of a story state
for (const name of ["talkFor", "repliesFor", "lineFor", "thingsOn", "entryFor", "placesOn", "gateFor", "closedBlocks", "lockFor", "lightFor"]) must(typeof S[name] === 'function', `core/story.js must export ${name}`);
const thing = (id) => pack.things.find(t => t.id === id);
const LOCK = pack.locks[0].line;
must(S.lockFor(pack, 'rowan-house#door', st('storm')) === LOCK, 'lockFor: the house door is locked on the storm night: its line');
must(S.lockFor(pack, 'rowan-house#door', st('chest')) === null, 'lockFor: not locked before the storm');
must(S.lockFor(pack, 'rowan-house#door', st('morning')) === null, 'lockFor: open again in the morning');
must(S.lockFor(pack, 'rowan-house#door', st('storm'), true) === LOCK, 'lockFor: a lock comes before the no-room line');
must(S.lockFor(pack, 'brindlemere#cottage-a', st('start'), true) === 'Nobody home.', "lockFor: a door with no room gives the '*' line of pack.doors (its {new} text)");
must(S.lockFor(pack, 'brindlemere#barn', st('start'), true) === 'The barn is barred from inside.', 'lockFor: a door named in pack.doors gives its own line');
must(S.lockFor(pack, 'brindlemere#barn', st('start')) === null, 'lockFor: a door that has a room (noRoom left out) and no lock: null');
must(S.lockFor({locks: [], doors: {'*': {line: 'Shut.'}}, quests: {}}, 'a#b', st('start'), true) === 'Shut.', 'lockFor: a plain string door line');
must(S.lockFor({locks: [], quests: {}}, 'a#b', st('start'), true) === null, 'lockFor: null when the pack has no doors');
must(S.lightFor(pack, 'brindlemere', st('storm')) === 'storm', "lightFor: 'storm' on brindlemere on the storm night");
must(S.lightFor(pack, 'rowan-house', st('storm')) === 'storm-indoor', "lightFor: 'storm-indoor' in the house");
must(S.lightFor(pack, 'brindlemere', st('morning')) === null && S.lightFor(pack, 'brindlemere', st('start')) === null, 'lightFor: null before the storm and in the morning');
must(S.lightFor(pack, 'fenn-store', st('storm')) === null, 'lightFor: null for a map with no lights');
} catch (e) { failed++; console.log(`FAIL step-465: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only; imports only cond.js and state.js
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/story.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-465: core/story.js must not use Phaser, window, document or a default export (engine rule D0)'); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (!['./cond.js', './state.js'].includes(m[1])) { failed++; console.log(`FAIL step-465: core/story.js may import only ./cond.js and ./state.js (found ${m[1]})`); }
if (!/from\s+['"]\.\/cond\.js['"]/.test(src)) { failed++; console.log("FAIL step-465: core/story.js must import cond from './cond.js'"); }
console.log(failed ? 'FAIL step-465' : 'PASS step-465'); process.exit(failed ? 1 : 0);
