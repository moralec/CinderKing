// Review 138 (the author, 17 Dec: "Lets make sure you always get the lamp. Hale approaches you as you get out of Tobin's house,
// hands the lamp and you can ask about the info"). The real game in headless Chromium (_game.mjs):
//   out      stage 2 (Tobin has asked for the key), Hale by the wall: Rowan steps out of the lodge and Hale comes to him by himself;
//   talk     "Brother Tobin sent you for the key? Take my lamp..." with his answers, "What about the key?" among them;
//   after    he is back by the wall; Rowan has the lamp, hale-lamp and met-hale set, Hale's charm quest on;
//   again    leaving the lodge a second time brings nothing.
import { openReal } from './_game.mjs';

let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };

const g = await openReal();
try {
  const st = () => g.ev("const e=__main.engine; return JSON.stringify({top:e.input.top().name, map:e.map.current().id, hale:e.actors.where('hale'), used:e.state.used, flags:e.state.flags, lamp:(e.state.hero.bag||e.state.bag||[]).some?((e.state.hero.bag||e.state.bag||[]).some(b=>(b.id||b)==='hales-lamp')):null, quests:e.state.quests})");
  const has = (id) => g.ev(`return __game.actions.hasItem ? __game.actions.hasItem(${JSON.stringify(id)}) : JSON.stringify(__main.engine.state).includes(${JSON.stringify('"' + id + '"')});`);
  const spot = (n) => g.ev(`const s=__main.engine.map.current().spots[${JSON.stringify(n)}]; return JSON.stringify(s && {x:s.x, y:s.y});`).then(JSON.parse);
  await g.ev(`const a=__game.actions; a.setFlag('left-for-thornwood'); a.setFlag('met-hale'); a.setQuest('the-restless-crypt', 2);
    const u=__main.engine.state.used; for (const t of ['approach-hale', 'ch1-thornwood']) if (!u.includes(t)) u.push(t); return 1;`);
  must(!(await has('hales-lamp')), 'before: no lamp');
  // Rowan steps out of the lodge (its door puts him at 36,19)
  await g.ev(`__main.engine.walk.enter({map: 'thornwood', x: 36, y: 19, facing: 'down'}, 'tobin-lodge'); return 1;`);
  let shown = [];
  for (let i = 0; i < 40; i++) { await g.wait(300); shown = await g.texts(); if (shown.join(' ').includes('Brother Tobin sent you for the key')) break; }
  must(shown.join(' ').includes('Brother Tobin sent you for the key'), 'his lamp talk opens by itself: ' + JSON.stringify(shown));
  const s1 = JSON.parse(await st());
  must(s1.hale && Math.abs(s1.hale.x - 36) + Math.abs(s1.hale.y - 19) <= 1, 'he has come to Rowan at the lodge door (' + JSON.stringify(s1.hale) + ')');
  for (let i = 0; i < 10; i++) { shown = await g.texts(); if (shown.includes('Stay there, then')) break; await g.press('Space'); await g.wait(500); }
  must(shown.includes('What about the key?'), 'the key question is among his answers: ' + JSON.stringify(shown));
  // ask about the key: its answer, then back to the answers
  const order = shown.filter((t) => ['Who are you?', "Where's Brother Tobin?", 'What happened?', 'What about the key?', 'Stay there, then'].includes(t));
  for (let i = 0; i < order.indexOf('What about the key?'); i++) { await g.press('ArrowDown'); await g.wait(200); }
  await g.press('Space');
  let heard = false;
  for (let i = 0; i < 12; i++) { await g.wait(400); shown = await g.texts(); if (shown.some((t) => t.includes('black iron'))) heard = true; if (shown.includes('Stay there, then')) break; await g.press('Space'); }
  must(heard, 'he tells about the key');
  must(!(await has('hales-lamp')), 'the lamp comes when the talk ends, not before');
  const left = shown.filter((t) => ['Who are you?', 'What happened?', 'Stay there, then'].includes(t));
  for (let i = 0; i < left.length - 1; i++) { await g.press('ArrowDown'); await g.wait(200); }
  await g.press('Space');
  for (let i = 0; i < 60; i++) {
    await g.wait(250);
    const s = JSON.parse(await st());
    if (s.top === 'walk' && s.flags.includes('hale-lamp')) break;
    if (s.top !== 'walk') await g.press('Space');
  }
  await g.wait(800);
  const s2 = JSON.parse(await st()), out = await spot('hale-out');
  must(await has('hales-lamp'), 'Rowan has the lamp');
  must(s2.flags.includes('hale-lamp') && s2.flags.includes('met-hale'), 'hale-lamp and met-hale set (' + JSON.stringify(s2.flags) + ')');
  must(JSON.stringify(s2.quests).includes('hales-charm'), 'Hale\'s charm quest is on (' + JSON.stringify(s2.quests) + ')');
  must(s2.hale && s2.hale.x === out.x && s2.hale.y === out.y, 'he is back by the wall (' + JSON.stringify(s2.hale) + ' vs ' + JSON.stringify(out) + ')');
  // out of the lodge again: nothing
  await g.ev(`__main.engine.walk.enter({map: 'thornwood', x: 36, y: 19, facing: 'down'}, 'tobin-lodge'); return 1;`);
  await g.wait(2500);
  const s3 = JSON.parse(await st());
  must(s3.top === 'walk' && s3.hale && s3.hale.x === out.x && s3.hale.y === out.y, 'a second time out of the lodge: no approach (' + JSON.stringify({top: s3.top, hale: s3.hale}) + ')');
  must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
} finally { await g.close(); }
console.log(ok ? 'PASS r138-hale-brings-lamp' : 'FAIL r138-hale-brings-lamp');
process.exit(ok ? 0 : 1);
