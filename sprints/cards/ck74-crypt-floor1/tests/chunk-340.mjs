// step 340 (new file + data copy): data/crypt.json + js/crypt.js - the Hollow Crypt's floor 1 (24 x 16): its grid, the stair up back to
// Thornwood, every way into the crypt landing at the foot of the stair (11,3)
import { run } from './lib.mjs';
import { D, same, newGame, go, at, walk, upToGate } from './crypt.mjs';
run(340, { also: ['data.reachable', 'engine.zones', 'ui.defeat.home'] }, async (t) => {
  t.must(same('data/crypt.json', 'crypt.json'), 'data/crypt.json must be a copy of plans/ck74-crypt-floor1/assets/crypt.json (cp, do not retype it)');
  t.newTag('crypt', 'brindlemere');
  await newGame(t);
  const s = await t.ev(`(() => { const m = MAPS.crypt; return { ok: typeof Crypt === 'object' && !!Crypt.data, w: m.rows[0].length, h: m.rows.length, rows: m.rows,
    spawn: m.spawn, warps: m.warps, T: m.legend.T, G: m.legend.G, into: Object.values(MAPS).flatMap(o => (o.warps || []).filter(w => w.to === 'crypt').map(w => [o.name, w.x, w.y, w.tx, w.ty, w.facing])) }; })()`);
  t.must(s.ok, 'js/crypt.js must define Crypt = { data, missing } and load data/crypt.json into Crypt.data');
  t.must(s.w === 24 && s.h === 16 && JSON.stringify(s.rows) === JSON.stringify(D.rows), `the crypt is 24 x 16 and its rows are the file's (it is ${s.w} x ${s.h})`);
  t.must(s.T && s.T.solid && s.G && s.G.grass, `the crypt's legend has the file's T (solid) and G (rubble, grass: 1): T ${JSON.stringify(s.T)}, G ${JSON.stringify(s.G)}`);
  t.must(s.spawn && s.spawn.x === 11 && s.spawn.y === 3, `the crypt's spawn is the file's arrive (11,3) (it is ${JSON.stringify(s.spawn)})`);
  t.must(JSON.stringify(s.warps) === JSON.stringify(D.warps), `the crypt's warps are the file's two stair cells (now ${JSON.stringify(s.warps)})`);
  t.must(s.into.length && s.into.every((w) => w[3] === 11 && w[4] === 3 && w[5] === 'down'), `every warp into the crypt lands on 11,3 facing down (now ${JSON.stringify(s.into)})`);
  // the quest's way in, with the keys: the gate opened with the key, then up through it
  await upToGate(t);
  await walk(t, 'up');
  let w = await at(t);
  t.must(w === 'crypt 11,3', `up through the open crypt gate (forest 27,13): the hero comes down the stair into the crypt at 11,3 (he is on ${w})`);
  t.must((await t.state()).facing === 'down', 'arriving in the crypt the hero faces down, into the hall');
  // the back wall: two steps left reach 9,3, the third is the coffin at 8,3
  await walk(t, 'left', 3);
  w = await at(t); t.must(w === 'crypt 9,3', `three steps left from 11,3: the coffins stop the hero at 9,3 (he is on ${w}): the crypt still walks like the old room`);
  // the stair up, left cell: back to Thornwood below the gate
  await walk(t, 'right', 2); await walk(t, 'up');
  w = await at(t); t.must(w === 'forest 27,14', `up onto the stair (crypt 11,2): back in Thornwood below the gate, forest 27,14 (he is on ${w})`);
  // the stair up, right cell
  await walk(t, 'up'); await walk(t, 'right'); await walk(t, 'up');
  w = await at(t); t.must(w === 'forest 27,14', `in again, one right, up onto the stair (crypt 12,2): back in Thornwood at 27,14 (he is on ${w})`);
  // the hall is open: down the middle to the lower hall
  await go(t, 'crypt', 11, 3); await walk(t, 'down', 8);
  w = await at(t); t.must(w === 'crypt 11,11', `eight steps down from the stair: through the two halls to the lower hall, crypt 11,11 (he is on ${w})`);
});
