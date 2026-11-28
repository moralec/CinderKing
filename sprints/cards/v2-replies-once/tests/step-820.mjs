// step 820 (core/state.js: the replies asked): node plans/v2-replies-once/tests/step-820.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-820: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-820: ${msg}`); } };
try {
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/state.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src) && !/^\s*import\b/m.test(src), 'core/state.js: pure, named exports only, no imports');
const St = await load('core/state.js');
const rd = (p) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'));
const s = St.newState(rd('data/game.json'), rd('data/srd/rules.json'));
must(Array.isArray(s.asked) && s.asked.length === 0, `a new state has asked: [] (got ${JSON.stringify(s.asked)})`);
must(Array.isArray(s.used) && s.used.length === 0 && Array.isArray(s.flags) && s.notes && s.seen && Number.isInteger(s.rng), 'the other keys of a new state are kept');
must(typeof St.markAsked === 'function' && typeof St.wasAsked === 'function', 'core/state.js exports markAsked and wasAsked');
if (typeof St.markAsked === 'function' && typeof St.wasAsked === 'function') {
  must(St.wasAsked(s, 'orwyn.father') === false, 'nothing asked yet: wasAsked is false');
  const r = St.markAsked(s, 'orwyn.father');
  must(r === undefined, 'markAsked returns nothing');
  must(St.wasAsked(s, 'orwyn.father') === true, 'after markAsked the id was asked');
  must(St.wasAsked(s, 'orwyn.where') === false, 'another id is not asked');
  St.markAsked(s, 'orwyn.father'); St.markAsked(s, 'pella.noise');
  must(JSON.stringify(s.asked) === JSON.stringify(['orwyn.father', 'pella.noise']), `each id once, in the order asked (got ${JSON.stringify(s.asked)})`);
  must(s.used.length === 0 && !St.isUsed(s, 'orwyn.father'), 'asked is its own list: used is not touched');
  // a state from before this step (a save loaded from before) has no asked
  const old = {flags: [], used: [], quests: {}, notes: {}};
  let ok = true; try { ok = St.wasAsked(old, 'x') === false; } catch (e) { ok = false; }
  must(ok, 'wasAsked on a state with no asked is false (no throw)');
  try { St.markAsked(old, 'x'); must(JSON.stringify(old.asked) === '["x"]', `markAsked on a state with no asked creates the list (got ${JSON.stringify(old.asked)})`); }
  catch (e) { must(false, `markAsked on a state with no asked throws: ${e.message}`); }
}
for (const n of ['newState', 'setFlag', 'questStatus', 'questStage', 'moveQuest', 'markUsed', 'isUsed', 'addNote', 'setAt', 'turn', 'setTurn']) must(typeof St[n] === 'function', `the export ${n} is kept`);
} catch (e) { failed++; console.log(`FAIL step-820: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-820' : 'PASS step-820'); process.exit(failed ? 1 : 0);
