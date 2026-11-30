// step 311 (data + code): data/brindlemere.json "rooms" + js/brindlemere.js reads it - the Brass Kettle gets stairs (14,7) down to the cellar
import { run } from './lib.mjs';
import { newGame, go, at, walk, drawnAt } from './kettle.mjs';
run(311, { also: ['ui.doors.houses', 'data.reachable'] }, async (t) => {
  const B = t.json('data/brindlemere.json'), k = B.rooms && B.rooms['brass-kettle'];
  t.must(k && Array.isArray(k.set) && Array.isArray(k.warps), 'data/brindlemere.json needs "rooms": {"brass-kettle": {"legend", "set", "warps"}} (the step gives it word for word)');
  await newGame(t);
  // into the Kettle by its door, with the arrow key: the hero comes in at 7,7
  await go(t, 'town', 39, 18); await walk(t, 'up');
  let w = await at(t);
  t.must(w === 'brass-kettle 7,7', `up into the Kettle's door (town 39,17): the hero is inside the Brass Kettle at 7,7 (he is on ${w})`);
  const st = await drawnAt(t, 14, 7);
  t.must(st.some((s) => s.key === 'dun' && String(s.frame) === '39'), `the stairs are drawn at brass-kettle 14,7 (the dungeon sheet's frame 39): drawn there now ${JSON.stringify(st)}`);
  // along the room to the stairs: six steps right reach 13,7, the seventh is the stairs
  await walk(t, 'right', 6);
  w = await at(t);
  t.must(w === 'brass-kettle 13,7', `six steps right from the door: brass-kettle 13,7 (the hero is on ${w}): something blocks the way along row 7`);
  await walk(t, 'right');
  w = await at(t);
  t.must(w === 'kettle-cellar 7,7', `a step right onto the stairs (brass-kettle 14,7) leads down into the Kettle's cellar at 7,7 (the hero is on ${w})`);
  // the stairs stay where the room is: nothing else of the Kettle moved
  const rows = await t.ev(`MAPS['brass-kettle'].rows.length + 'x' + MAPS['brass-kettle'].rows[0].length`);
  t.must(rows === '9x16', `the Brass Kettle is still 16 x 9 (now ${rows})`);
});
