// step 415 (core/state.js): node plans/v2-core-b/tests/step-415.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-415: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-415: ${msg}`); } };
try {
const S = await load('core/state.js');
const s = S.newState({start: {at: 'a#b', facing: 'up', gold: 0, hero: {stats: {}}}}, {});
must(S.moveQuest(s, 'q', 'on').first === false, "'on' returns first: false");
must(S.questStatus(s, 'q') === 'on' && S.questStage(s, 'q') === 0, "'on' starts at stage 0");
must(S.moveQuest(s, 'q', 'advance').first === true && S.questStage(s, 'q') === 1, "the first advance (0 to 1) returns first: true");
must(S.moveQuest(s, 'q', 'advance').first === false && S.questStage(s, 'q') === 2, 'later advances return first: false');
S.moveQuest(s, 'q', 'done'); must(S.questStatus(s, 'q') === 'done' && S.questStage(s, 'q') === 2, "'done' keeps the stage");
S.moveQuest(s, 'r', 'done'); must(S.questStatus(s, 'r') === 'done' && S.questStage(s, 'r') === 0, "'done' on an off quest: stage 0, done");
let threw = false; try { S.moveQuest(s, 'nope', 'advance'); } catch (e) { threw = /quest not on/.test(e.message); } must(threw, "'advance' on an off quest throws");
must(typeof S.markUsed === 'function' && typeof S.setTurn === 'function', 'the other exports stay');
} catch (e) { failed++; console.log(`FAIL step-415: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/state.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-415: core/state.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-415' : 'PASS step-415'); process.exit(failed ? 1 : 0);
