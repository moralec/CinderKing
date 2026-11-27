// Review 7 (battle): Item in battle on the real data. The Moonpetal Draught (a quest thing of kind 'potion' with no effect) is not
// offered, as in pages/items.js after review 6: before, it was listed and A on it threw "reading 'heal'". With only it in the bag,
// Item says texts.battle.none and is not a turn. While the potion list is open, up/down move ITS cursor: before, they moved the hidden
// command menu, so the next A after the list did what that cursor said (a Run). Run: node test/review/r33-battle-potions.mjs
import { harness } from './_lib.mjs';
import { F, mkReal, start, log } from './_battle.mjs';
const T = harness('review-r33-battle-potions');
try {
  // only the Moonpetal Draught: nothing to drink
  let e = await mkReal(); e.state.bag = { 'moonpetal-draught': 1, 'fathers-note': 1 }; e.state.hero.hp = 5;
  let s = await start(e);
  let err = null; try { await F.keys(e.input, 'down', 'a', 'a'); } catch (x) { err = x.message; }
  T.must(err === null, `Item with only the Moonpetal Draught does not throw (got ${err})`);
  T.must(log(e).includes(e.content.texts.battle.none), `it says there is nothing to drink (log rows ${JSON.stringify(log(e))})`);
  T.must(e.state.bag['moonpetal-draught'] === 1 && s.b.view().log.length === 1, `nothing is used and it is not a turn (bag ${JSON.stringify(e.state.bag)}, log ${s.b.view().log.length})`);
  // the Healing Draught and the Moonpetal Draught: only the first is listed
  e = await mkReal(); e.state.bag = { 'moonpetal-draught': 1, 'healing-draught': 2 }; e.state.hero.hp = 5;
  s = await start(e);
  await F.keys(e.input, 'down', 'a');
  const rows = e.text.live().filter((h) => h.visible && /Draught/.test(h.str)).map((h) => h.str);
  T.must(rows.length === 1 && /Healing Draught x2/.test(rows[0]), `the list offers only the Healing Draught (got ${JSON.stringify(rows)})`);
  // up/down go to the list; B goes back with the command cursor still on Item; A then opens the list again and drinks
  await F.keys(e.input, 'down', 'down', 'b');
  const menu = e.text.live().filter((h) => h.visible && h.x === 245).map((h) => h.str);
  T.must(JSON.stringify(menu) === JSON.stringify([' Attack', '>Item', ' Run']), `the arrows in the list leave the command menu alone (menu ${JSON.stringify(menu)})`);
  await F.keys(e.input, 'a', 'a');
  T.must(e.state.bag['healing-draught'] === 1 && s.done() === undefined, `A, A drinks a Healing Draught and does not run (bag ${JSON.stringify(e.state.bag)}, result ${s.b.view().result})`);
  T.must(/drink/i.test(s.b.view().log[1] || ''), `the drink is told (log ${JSON.stringify(s.b.view().log)})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
T.end();
