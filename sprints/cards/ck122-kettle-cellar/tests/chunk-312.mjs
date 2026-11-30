// step 312 (data + code): data/brindlemere.json move values [x, y, map] + js/brindlemere.js reads the map - the cellar door is gone from the
// town; the cellar's way out leads back up the Kettle's stairs; the Rats in the Kettle played end to end with the keys
import { run } from './lib.mjs';
import { newGame, go, at, walk, person, rats, press } from './kettle.mjs';
run(312, { must: ['ui.doors.houses', 'story.side.cellar-rats'], also: ['data.placed', 'data.reachable', 'ui.rest.inn'] }, async (t) => {
  const B = t.json('data/brindlemere.json');
  t.must(!B.warps.some((w) => w.to === 'kettle-cellar'), 'data/brindlemere.json: the town\'s warps still hold the cellar door (to "kettle-cellar"): the cellar is entered from the Kettle only');
  await newGame(t);
  const miss = await t.ev(`(typeof Brindle === 'object') ? Brindle.missing : null`);
  t.must(Array.isArray(miss) && !miss.length, `every town position has a new place (Brindle.missing: ${JSON.stringify(miss)})`);
  // 1. the old cellar door outside the Kettle (town 30,17) is plain ground now: walking into it does nothing
  await go(t, 'town', 30, 18); await walk(t, 'up');
  let w = await at(t);
  t.must(w === 'town 30,17', `up from town 30,18 onto the old cellar door (30,17): the hero stays in the town on 30,17 (he is on ${w})`);
  const doors = await t.ev(`window.__game.doors.filter(d => d.map === 'town').map(d => d.x + ',' + d.y)`);
  t.must(!doors.includes('30,17'), `the town has no cellar door any more (the doors of the town: ${doors.join(' ')})`);
  // 2. the drawn well stays solid: the hero cannot walk up into it from the road (town 23,16 and 24,16)
  for (const x of [23, 24]) { await go(t, 'town', x, 16); await walk(t, 'up'); w = await at(t);
    t.must(w === `town ${x},16`, `up from town ${x},16 into the well: the hero walked through it to ${w}`); }
  // 3. the Rats in the Kettle, with the keys: in by the door, Pella at the bar, down the stairs, the rat, back up the stairs, Pella
  await go(t, 'town', 39, 18); await walk(t, 'up');
  w = await at(t); t.must(w === 'brass-kettle 7,7', `up into the Kettle's door: brass-kettle 7,7 (the hero is on ${w})`);
  await walk(t, 'left', 5); await walk(t, 'up', 3);
  w = await at(t); t.must(w === 'brass-kettle 2,4', `from the door five left and three up: in front of the bar at brass-kettle 2,4 (the hero is on ${w})`);
  await t.arrow('up', 120);
  let r = await press(t), q = await rats(t);
  t.must(q.stage === 1, `A across the bar to Pella begins the Rats in the Kettle (stage ${q.stage}); she said ${JSON.stringify(r.pages[0] || '')}`);
  await walk(t, 'down', 3); await walk(t, 'right', 12);
  w = await at(t); t.must(w === 'kettle-cellar 7,7', `from the bar three down and twelve right, onto the stairs (brass-kettle 14,7): the cellar at 7,7 (the hero is on ${w})`);
  await walk(t, 'up', 3); await walk(t, 'right', 3);
  w = await at(t); t.must(w === 'kettle-cellar 10,4', `in the cellar three up and three right: kettle-cellar 10,4, beside the rat (the hero is on ${w})`);
  r = await press(t); q = await rats(t);
  t.must(r.fought, `A on the rat (kettle-cellar 11,4) started no fight; it said ${JSON.stringify(r.pages[0] || '')}`);
  t.must(q.stage === 2, `after the fight with the rat the quest is at stage 2 (it is at ${q.stage})`);
  await walk(t, 'left', 3); await walk(t, 'down', 4);
  w = await at(t);
  t.must(w === 'brass-kettle 14,6', `down through the cellar's way out (kettle-cellar 7,8): back up the stairs into the Brass Kettle at 14,6 (the hero is on ${w})`);
  await walk(t, 'left', 12); await walk(t, 'up', 2);
  w = await at(t); t.must(w === 'brass-kettle 2,4', `from the stairs twelve left and two up: in front of the bar again (the hero is on ${w})`);
  const g0 = (await t.state()).gold;
  await t.arrow('up', 120);
  r = await press(t); q = await rats(t);
  t.must(q.status === 'done', `telling Pella the cellar is safe ends the Rats in the Kettle (status ${q.status}, stage ${q.stage}); she said ${JSON.stringify(r.pages[0] || '')}`);
  t.must((await t.state()).gold > g0, 'the Rats in the Kettle paid no gold');
  const p = await person(t, 'pella-thrushcombe');
  t.must(p && p.map === 'brass-kettle' && p.x === 2 && p.y === 2, `after the quest Pella is still behind her bar (${p ? p.map + ' ' + p.x + ',' + p.y : 'nowhere'})`);
});
