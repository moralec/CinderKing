// step 351 (code): js/highmarrow.js reads move - the four doors on the new houses, in and out with the keys; Wick on the square
import { run } from './lib.mjs';
import { newGame, go, at, walk, press, DOORS } from './hm.mjs';
run(351, { also: ['data.reachable', 'ui.doors', 'data.people'] }, async (t) => {
  await newGame(t);
  const s = await t.ev(`(() => { const m = MAPS.highmarrow; return {
    doors: m.warps.filter(w => /house|smithy|inn|hall/.test(w.to)).map(w => [w.to, w.x, w.y, m.rows[w.y][w.x]]),
    outs: ${JSON.stringify(DOORS.map((d) => d[0]))}.map(r => { const w = (MAPS[r].warps || []).find(w => w.to === 'highmarrow'); return w ? [r, w.tx, w.ty, w.facing] : [r, null]; }),
    hd: Houses.doors.filter(d => d.map === 'highmarrow').map(d => d.x + ',' + d.y).sort(),
    wick: Folk.place['town-crier-wick'], actor: ACTORS.filter(a => a.map === 'highmarrow').map(a => a.x + ',' + a.y),
    missing: Highmarrow.missing.slice() }; })()`);
  for (const [room, x, y] of DOORS) {
    const d = s.doors.find((e) => e[0] === room);
    t.must(d && d[1] === x && d[2] === y && d[3] === 'D', `the door to ${room} is on highmarrow ${x},${y}, a D cell (now ${JSON.stringify(d)})`);
    const o = s.outs.find((e) => e[0] === room);
    t.must(o && o[1] === x && o[2] === y + 1 && o[3] === 'down', `out of ${room}: back on highmarrow ${x},${y + 1}, facing down (now ${JSON.stringify(o)})`);
  }
  t.must(JSON.stringify(s.hd) === JSON.stringify(DOORS.map((d) => d[1] + ',' + d[2]).sort()), `Houses.doors holds the four new cells for highmarrow (now ${JSON.stringify(s.hd)})`);
  t.must(s.wick && s.wick.x === 38 && s.wick.y === 19, `Wick the Crier stands on the square, 38,19 (Folk.place: ${JSON.stringify(s.wick)})`);
  t.must(s.actor.length && s.actor.every((a) => a === '38,19'), `Highmarrow's actors stand on 38,19 (now ${JSON.stringify(s.actor)})`);
  t.must(!s.missing.length, `Highmarrow.missing must be empty: nothing in the old zone left without a new place (now ${JSON.stringify(s.missing)})`);
  // in and out of each door, with the keys
  for (const [room, x, y] of DOORS) {
    await go(t, 'highmarrow', x, y + 1); await walk(t, 'up');
    let w = await at(t); t.must(w.startsWith(room + ' '), `from highmarrow ${x},${y + 1} one step up: into ${room} (he is on ${w})`);
    await go(t, room, 7, 7); await walk(t, 'down');
    w = await at(t); t.must(w === `highmarrow ${x},${y + 1}`, `out of ${room}: back on highmarrow ${x},${y + 1} (he is on ${w})`);
  }
  // Wick answers on the square
  await go(t, 'highmarrow', 38, 20); await t.arrow('up', 120);
  const r = await press(t);
  t.must(r.pages.length > 0, 'facing Wick on the square (from 38,20) and pressing A: he says something');
});
