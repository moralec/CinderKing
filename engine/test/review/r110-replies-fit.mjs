// Review 110 (14 Dec, the handheld's log of 13 Dec; the author picked "Box scrolls"): talking to Mabel (once the lost things are
// found: two questions, Buy, Sell, Bye), Pella or Orwyn threw "too many replies: 5/6", because the box takes
// layouts.talk.measure.replies_max (4) and they offer more; A on them did nothing. Now the box shows 4 at a time and scrolls with
// the bag's ^ and v marks. The real game: a choice of 6 opens with 4 rows and a v, down five times reaches the sixth (with a ^),
// A picks it; B on another choice of 6 picks the last. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r110-replies-fit');
const g = await openReal();
try {
  const six = ['One', 'Two', 'Three', 'Four', 'Five', 'Bye now'];
  const rows = () => g.ev(`const e = __main.engine; return e.text.drawn().filter((t) => t.layer === 'box').map((t) => t.text);`);
  await g.ev(`const e = __main.engine; globalThis.__pick = 'open'; e.talk.choose('Which?', ${JSON.stringify(six)}).then((i) => { globalThis.__pick = i; }, (x) => { globalThis.__pick = 'threw: ' + x.message; }); return 1;`);
  await g.wait(1500);
  const a = await rows(), p0 = await g.ev(`return globalThis.__pick;`);
  T.must(p0 === 'open', `a choice of 6 opens (not "${p0}")`);
  T.must(a.includes('Four') && !a.includes('Five') && a.includes('v') && !a.includes('^'), `4 rows show, with v (${JSON.stringify(a)})`);
  for (let i = 0; i < 5; i++) { await g.press('ArrowDown'); await g.wait(150); }
  const b = await rows();
  T.must(b.includes('Bye now') && !b.includes('Two') && b.includes('^') && !b.includes('v'), `down five times shows the last rows, with ^ (${JSON.stringify(b)})`);
  await g.press('Space'); await g.wait(400);
  T.must(await g.ev(`return globalThis.__pick;`) === 5, 'A picks the sixth');
  await g.ev(`const e = __main.engine; globalThis.__pick = 'open'; e.talk.choose('Which?', ${JSON.stringify(six)}).then((i) => { globalThis.__pick = i; }); return 1;`);
  await g.wait(1500); await g.press('Escape'); await g.wait(400);
  T.must(await g.ev(`return globalThis.__pick;`) === 5, 'B picks the last');
  T.must(g.errors.length === 0, `no page errors (${JSON.stringify(g.errors)})`);
} finally { await g.close(); }
T.end();
