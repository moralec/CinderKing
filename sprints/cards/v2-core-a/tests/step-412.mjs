// step 412 (core/state.js): node plans/v2-core-a/tests/step-412.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-412: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-412: ${msg}`); } };
try {
const S = await load('core/state.js');
const s = S.newState({start: {at: 'a#b', facing: 'up', gold: 0, hero: {stats: {}}}}, {});
const snap = (k) => JSON.stringify(Object.fromEntries(Object.entries(s).filter(([x]) => x !== k)));
let before = snap('used'); S.markUsed(s, 'oak-shield'); S.markUsed(s, 'oak-shield');
must(s.used.length === 1 && S.isUsed(s, 'oak-shield') && !S.isUsed(s, 'x'), 'markUsed once; isUsed'); must(snap('used') === before, 'markUsed touches only used');
before = snap('notes'); S.addNote(s, 'lost-things', 'I found the shield.'); S.addNote(s, 'lost-things', 'I found the key.');
must(JSON.stringify(s.notes['lost-things']) === JSON.stringify(['I found the shield.', 'I found the key.']), 'addNote appends in order'); must(snap('notes') === before, 'addNote touches only notes');
before = snap('at'); S.setAt(s, 'rowan-house', 5, 2, 'down');
must(JSON.stringify(s.at) === JSON.stringify({map: 'rowan-house', spot: null, x: 5, y: 2, facing: 'down'}), 'setAt sets {map, spot: null, x, y, facing}'); must(snap('at') === before, 'setAt touches only at');
must(S.turn(s, 'elder-maren') === 0, 'turn is 0 at first'); S.setTurn(s, 'elder-maren', 2); must(S.turn(s, 'elder-maren') === 2 && s.seen.lines['elder-maren'] === 2, 'setTurn stores it');
must(typeof S.newState === 'function' && typeof S.moveQuest === 'function', 'part 1 must still be there');
} catch (e) { failed++; console.log(`FAIL step-412: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/state.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-412: core/state.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-412' : 'PASS step-412'); process.exit(failed ? 1 : 0);
