// _record-talks.mjs - how talks-recorded.json was made (1 Dec): every talk case of tests/talks-P.json and tests/talks-S.json
// (_people.mjs talkCases) played through the walk's own A handler, on a tree where systems/walk.js still holds the talk (before step
// 944), and what the stand-ins were asked written down. Not a step test: step 942 plays the same cases through systems/converse.js and
// compares. Run from the build folder of such a tree: node plans/v2-people/tests/_record-talks.mjs > plans/v2-people/tests/talks-recorded.json
import { talkCases, talkEngine, use } from './_people.mjs';
const Wk = await use('systems/walk.js');
const out = {};
for (const c of [...talkCases('talks-S.json'), ...talkCases('talks-P.json')]) {
  const e = await talkEngine(c);
  const walk = Wk.createWalk(e);
  const presses = [];
  for (let k = 0; k < c.presses; k++) {
    e.log.length = 0; e.newTalk();
    try { await walk.mode.press('a'); } catch (x) { e.log.push('throws ' + x.message); }
    presses.push(e.log.slice());
  }
  out[c.name] = presses;
}
console.log(JSON.stringify({ note: 'Recorded 1 Dec through systems/walk.js (the talk inside its A handler, before card V2PE step 944) by tests/_record-talks.mjs: for each talk case (tests/_people.mjs talkCases), each press of A, what the stand-ins were asked.', cases: out }, null, 1));
