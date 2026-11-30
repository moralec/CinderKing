// step 302 (card CK-71): js/closed.js - Closed.at(map, x, y): the closed exit on that tile ({ zone, side, says }) or null
import { run } from './lib.mjs';
run(302, { also: ['data.reachable'] }, async (t) => {
  const W = t.json(), e = (W.closed || []).find((x) => x.zone === 'brindlemere');
  t.must(e && e.exits, 'set-up: data/world.json has the "closed" entry of step 300');
  await t.play();
  t.must(await t.ev(`typeof Closed === 'object' && typeof Closed.at === 'function' && typeof Closed.reached === 'function'`), 'js/closed.js must define Closed.at(map, x, y) beside Closed.reached(flag)');
  const ex = await t.ev('MAPS.town.exits');
  for (const side of Object.keys(e.exits)) {
    const p = ex[side], got = await t.ev(`Closed.at('town', ${p.x}, ${p.y})`);
    t.must(got && got.zone === 'brindlemere' && got.side === side && got.says === e.exits[side], `in the Prologue the ${side} exit of the town (${p.x},${p.y}) is closed: Closed.at('town', ${p.x}, ${p.y}) must be { zone: 'brindlemere', side: '${side}', says: the line of the data } (it is ${JSON.stringify(got)})`);
  }
  const sp = await t.ev('MAPS.town.spawn');
  t.must((await t.ev(`Closed.at('town', ${sp.x}, ${sp.y})`)) === null, 'a tile that is no exit is not closed: Closed.at must be null');
  t.must((await t.ev(`Closed.at('forest', ${ex.east.x}, ${ex.east.y})`)) === null, 'another map is not closed: Closed.at("forest", ...) must be null');
  t.must((await t.ev(`Closed.at('house', 7, 8)`)) === null, 'the door of the house is no exit: Closed.at("house", 7, 8) must be null');
  await t.ev(`T.hookPlay('main', 0, 1)`, 60000); await t.ev('T.shut()');
  for (const side of Object.keys(e.exits)) { const p = ex[side];
    t.must((await t.ev(`Closed.at('town', ${p.x}, ${p.y})`)) === null, `after Elder Maren gives her quest (Chapter 1 begins) the ${side} exit is open: Closed.at must be null`); }
});
