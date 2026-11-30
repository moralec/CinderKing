// step 461 (core/story.js): node plans/v2-core-e/tests/step-461.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-461: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-461: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
const read = (f) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-e/assets/' + f), 'utf8'));
const pack = read('prologue-pack.json'); const ST = read('prologue-states.json').states;
const st = (k) => JSON.parse(J(ST[k]));   // a fresh copy of a story state
for (const name of ["talkFor", "repliesFor", "lineFor"]) must(typeof S[name] === 'function', `core/story.js must export ${name}`);
const thing = (id) => pack.things.find(t => t.id === id);
const maren = S.talkFor(pack, 'elder-maren', st('seeking'));
must(maren && maren.turn === true, 'talkFor still works (Maren at stage 1 has plain lines)');
let r = S.lineFor(maren, 0);
must(r.page === 'Brindlemere has stood by its pond for three hundred years.' && r.mood === 'calm' && r.next === 1, `lineFor(talk, 0): the first line, the talk's mood, next 1 (got ${J(r)})`);
r = S.lineFor(maren, 1);
must(/^Something big and round/.test(r.page) && r.next === 0, `lineFor(talk, 1): the second line, and next starts again at 0 (got ${J(r)})`);
r = S.lineFor(maren, 5);
must(/^Something big and round/.test(r.page) && r.next === 0, `lineFor(talk, 5): a turn past the end wraps (5 % 2 = 1) (got ${J(r)})`);
const plain = pack.talks['elder-maren'][3];
r = S.lineFor(plain, 0); must(r.mood === null && r.next === 1, 'lineFor: mood is null when the talk has none');
const obj = {turn: true, greet: [{text: 'One.'}, {text: 'Two.'}]};
must(J(S.lineFor(obj, 1).page) === J({text: 'Two.'}), 'lineFor: a page object is returned as it is');
let threw = false; try { S.lineFor(pack.talks['pella-thrushcombe'][1], 0); } catch (e) { threw = /not a plain-lines talk/.test(e.message); }
must(threw, "lineFor on a talk without turn: true throws 'not a plain-lines talk'");
} catch (e) { failed++; console.log(`FAIL step-461: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only; imports only cond.js and state.js
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/story.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-461: core/story.js must not use Phaser, window, document or a default export (engine rule D0)'); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (!['./cond.js', './state.js'].includes(m[1])) { failed++; console.log(`FAIL step-461: core/story.js may import only ./cond.js and ./state.js (found ${m[1]})`); }
if (!/from\s+['"]\.\/cond\.js['"]/.test(src)) { failed++; console.log("FAIL step-461: core/story.js must import cond from './cond.js'"); }
console.log(failed ? 'FAIL step-461' : 'PASS step-461'); process.exit(failed ? 1 : 0);
