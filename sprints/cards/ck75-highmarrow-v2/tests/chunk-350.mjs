// step 350 (new file + data copy): data/highmarrow.json + js/highmarrow.js - Highmarrow on its 64 x 48 map: its grid, the one road up
// from Thornwood (arriving at 31,46), the road down (31,47 / 32,47) back to Thornwood
import { run } from './lib.mjs';
import { D, same, newGame, go, at, walk, path_, UP, DOWN } from './hm.mjs';
run(350, { also: ['data.reachable', 'engine.zones', 'ui.defeat.home'] }, async (t) => {
  t.must(same('data/highmarrow.json', 'highmarrow.json'), 'data/highmarrow.json must be a copy of plans/ck75-highmarrow-v2/assets/highmarrow.json (cp, do not retype it)');
  t.newTag('highmarrow', 'crypt');
  await newGame(t);
  const s = await t.ev(`(() => { const m = MAPS.highmarrow; return { ok: typeof Highmarrow === 'object' && !!Highmarrow.data, w: m.rows[0].length, h: m.rows.length, rows: m.rows,
    legend: m.legend, spawn: m.spawn, exits: m.exits, roads: m.warps.filter(w => !/house|smithy|inn|hall/.test(w.to)).map(w => [w.x, w.y, w.to, w.tx, w.ty, w.facing]),
    doors: m.warps.filter(w => /house|smithy|inn|hall/.test(w.to)).length,
    up: (MAPS.forest.warps || []).filter(w => w.to === 'highmarrow').map(w => [w.x, w.y, w.tx, w.ty, w.facing]),
    side: ['hollowhorn-hills', 'larkspur-fields', 'gallows-heath'].flatMap(z => (MAPS[mapOf(z)].warps || []).filter(w => w.to === 'highmarrow').map(w => z + ' ' + w.x + ',' + w.y)) }; })()`);
  t.must(s.ok, 'js/highmarrow.js must define Highmarrow = { data, missing } and load data/highmarrow.json into Highmarrow.data');
  t.must(s.w === 64 && s.h === 48 && JSON.stringify(s.rows) === JSON.stringify(D.rows), `Highmarrow is 64 x 48 and its rows are the file's (it is ${s.w} x ${s.h})`);
  t.must(JSON.stringify(s.legend) === JSON.stringify(D.legend), `Highmarrow's legend is the file's three letters (now ${JSON.stringify(s.legend).slice(0, 200)})`);
  t.must(s.spawn && s.spawn.x === 31 && s.spawn.y === 24, `Highmarrow's spawn is 31,24 inside the gate (it is ${JSON.stringify(s.spawn)})`);
  t.must(s.exits && !s.exits.north && !s.exits.east && !s.exits.west && s.exits.south && s.exits.south.x === 31 && s.exits.south.y === 47, `Highmarrow's exits are the file's: only south, 31,47 (now ${JSON.stringify(s.exits)})`);
  const want = JSON.stringify([[31, 47, 'forest', 8, 1, 'down'], [32, 47, 'forest', 8, 1, 'down']]);
  t.must(JSON.stringify(s.roads) === want, `Highmarrow's only roads are the two cells down to Thornwood, forest 8,1 facing down (now ${JSON.stringify(s.roads)})`);
  t.must(s.doors === 4, `the four door warps of Highmarrow stay (${s.doors} left)`);
  t.must(s.up.length === 1 && s.up[0][2] === 31 && s.up[0][3] === 46 && s.up[0][4] === 'up', `Thornwood's road north leads to highmarrow 31,46 facing up (now ${JSON.stringify(s.up)})`);
  t.must(!s.side.length, `no warp of Hollowhorn Hills, Larkspur Fields or Gallows Heath leads to Highmarrow any more (now ${JSON.stringify(s.side)})`);
  // up from Thornwood, with the keys
  await go(t, 'forest', 8, 1); await walk(t, 'up');
  let w = await at(t); t.must(w === 'highmarrow 31,46', `one step up from forest 8,1: Highmarrow, at the foot of the road, 31,46 (he is on ${w})`);
  t.must((await t.state()).facing === 'up', 'arriving in Highmarrow the hero faces up the road');
  await path_(t, UP);
  w = await at(t); t.must(w === 'highmarrow 31,24', `up the road, through both gates, into the town: highmarrow 31,24 (he is on ${w}): the road must be open as the file's rows say`);
  await path_(t, DOWN);
  w = await at(t); t.must(w === 'highmarrow 31,46', `back down the road to its foot, 31,46 (he is on ${w})`);
  await walk(t, 'down');
  w = await at(t); t.must(w === 'forest 8,1', `one step down from 31,46 (onto 31,47): back in Thornwood at 8,1 (he is on ${w})`);
  await go(t, 'highmarrow', 32, 46); await walk(t, 'down');
  w = await at(t); t.must(w === 'forest 8,1', `the right cell of the road down (32,47) leads to Thornwood too (he is on ${w})`);
});
