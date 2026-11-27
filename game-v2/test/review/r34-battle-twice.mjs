// Review 7 (battle): two fights in a row on one battle controller (the game makes one, main.js D37). Before: the first fight's
// result and lines lived on, so the second fight's first Attack closed the screen at once (resolving with the OLD result), and
// view().log began with the first fight's lines. Run: node test/review/r34-battle-twice.mjs
import { harness } from './_lib.mjs';
import { F, mkReal, start, settle } from './_battle.mjs';
const T = harness('review-r34-battle-twice');
try {
  const e = await mkReal({ seed: 9 }); e.state.hero.hp = 12; e.state.hero.worn = { weapon: 'rapier' };
  let s = await start(e, 'rat');
  let n = 0; while (!s.b.view().result && n++ < 40) await F.keys(e.input, 'a');
  const first = s.b.view().result; await F.keys(e.input, 'a');
  if (e.defeat.release) e.defeat.release();
  await settle();
  T.must(s.done() === first && !s.b.active(), `the first fight ends (${first}) and closes`);
  e.state.hero.hp = 12;
  s = await start(e, 'giant-rat');
  const v = s.b.view();
  T.must(v.result === null && v.lastRoll === null && v.log.length === 1, `a new fight starts clean: result null, no roll, one line told (got ${JSON.stringify(v)})`);
  await F.keys(e.input, 'a');
  const v2 = s.b.view();
  T.must(s.b.active() && e.input.top().name === 'battle' && (v2.result !== null || s.done() === undefined), `its first Attack fights a round and does not close the screen (active ${s.b.active()}, top ${e.input.top().name}, resolved ${s.done()})`);
  T.must(v2.log.length >= 3, `the round is told (log ${JSON.stringify(v2.log)})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
T.end();
