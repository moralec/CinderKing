// step 371 (js/talkbox.js): Talk.ask: Rowan's replies with a cursor; up/down moves it (round), A picks, B picks the last
import { run } from './lib.mjs';
import { newGame, box, sleep } from './talk.mjs';
run(371, { also: ['ui.layout.talk', 'engine.replay'] }, async (t) => {
  await newGame(t);
  t.must(await t.ev(`['ask', 'choosing', 'pick'].every(k => typeof Talk[k] === 'function')`), 'js/talkbox.js must add Talk.ask, Talk.choosing, Talk.pick');
  const ask = () => t.ev(`(window.__picked = null, Talk.ask(['Elder Maren: Well?'], ['Yes', 'No', 'Bye'], i => { window.__picked = i }), true)`);
  const pos = async () => { const s = await t.state(); return s.x + ',' + s.y; };
  await ask(); await sleep(200);
  let b = await box(t);
  t.must(b.choosing && b.cur === 0, `the replies must be up on the page with the cursor on the first (choosing ${b.choosing}, cursor ${b.cur})`);
  t.must(['Yes', 'No', 'Bye'].every((r) => b.texts.some((x) => x.text === r)), `the three replies must be drawn: ${JSON.stringify(b.texts.map((x) => x.text))}`);
  const p0 = await pos();
  await t.arrow('down', 120); await sleep(250); await t.arrow('down', 120); await sleep(250);
  t.must((await box(t)).cur === 2, 'down, down must move the cursor to the third reply');
  t.must((await pos()) === p0, 'while the replies are up the arrows must not move Rowan');
  await t.A(200);
  t.must((await t.ev('window.__picked')) === 2, `A on the third reply must call done(2) (got ${await t.ev('window.__picked')})`);
  t.must(!(await t.state()).dialogue, 'after a pick the box must close (done decides what comes next)');
  await ask(); await sleep(200); await t.A(200);
  t.must((await t.ev('window.__picked')) === 0, 'A at once must pick the first reply');
  await ask(); await sleep(200); await t.B(200);
  t.must((await t.ev('window.__picked')) === 2, 'B must pick the last reply (the way to leave)');
  await ask(); await sleep(200); await t.arrow('up', 120); await sleep(250);
  t.must((await box(t)).cur === 2, 'up from the first reply must go round to the last');
  await t.B(200);
});
