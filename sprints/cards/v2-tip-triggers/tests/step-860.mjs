// step 860 (core/story.js: triggersFor knows win, level and hurt): node plans/v2-tip-triggers/tests/step-860.mjs   (build folder; exit 0 = pass)
// Rowan's tips (the author, 28 Nov: "some of his own reflections as tips"): triggers may fire on a fight won ('win'), a level gained
// ('level') and a fight ended badly hurt ('hurt'). They match on `on` alone (no detail), then `when` and `once` as for enter and wear.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-860: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-860: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
const pack = {quests: {}, triggers: [
  {id: 'w1', on: 'win', once: true, do: [{say: ['won']}]},
  {id: 'w2', on: 'win', when: 'flag-x', do: [{say: ['won with x']}]},
  {id: 'l1', on: 'level', once: true, do: [{say: ['level']}]},
  {id: 'h1', on: 'hurt', once: true, when: 'not:flag-y', do: [{say: ['hurt']}]},
  {id: 'e1', on: 'enter', map: 'brindlemere', do: [{say: ['enter']}]}]};
const state = () => ({flags: [], used: [], quests: {}, bag: {}, gold: 0, hero: {worn: {}}});
let st = state();
must(J(S.triggersFor(pack, 'win', {foe: 'rat'}, st).map((t) => t.id)) === J(['w1']), `win: the win trigger whose when holds (got ${J(S.triggersFor(pack, 'win', {foe: 'rat'}, st).map((t) => t.id))})`);
st.flags.push('flag-x');
must(J(S.triggersFor(pack, 'win', {}, st).map((t) => t.id)) === J(['w1', 'w2']), 'win: with flag-x both, in the pack order');
st.used.push('w1');
must(J(S.triggersFor(pack, 'win', {}, st).map((t) => t.id)) === J(['w2']), 'win: a used once trigger is skipped');
must(J(S.triggersFor(pack, 'level', {level: 2}, state()).map((t) => t.id)) === J(['l1']), 'level: the level trigger');
must(J(S.triggersFor(pack, 'hurt', {}, state()).map((t) => t.id)) === J(['h1']), 'hurt: the hurt trigger');
const sy = state(); sy.flags.push('flag-y');
must(S.triggersFor(pack, 'hurt', {}, sy).length === 0, 'hurt: its when false, nothing');
must(J(S.triggersFor(pack, 'enter', {map: 'brindlemere'}, state()).map((t) => t.id)) === J(['e1']), 'enter still works');
let threw = false; try { S.triggersFor(pack, 'dance', {}, state()); } catch { threw = true; }
must(threw, 'an unknown kind still throws');
} catch (x) { failed++; console.log(`FAIL step-860: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-860' : 'PASS step-860'); process.exit(failed ? 1 : 0);
