// step 342 (code): js/crypt.js reads "closed" - the stairs down (20,13 and 20,14) are closed with a line; floor 2 is not built yet
import { run } from './lib.mjs';
import { D, newGame, go, at, walk, press } from './crypt.mjs';
const LINE = 'The stairs go down into the dark. Not yet.';
run(342, { also: ['data.reachable'] }, async (t) => {
  t.must(Array.isArray(D.closed) && D.closed.length === 2, 'plans/ck74-crypt-floor1/assets/crypt.json has the two closed stair cells');
  await newGame(t);
  const wp = await t.ev(`MAPS.crypt.warps.map(w => w.x + ',' + w.y + '>' + w.to)`);
  t.must(!wp.some((w) => /^20,1[34]>/.test(w)), `the stairs down lead nowhere yet: no warp on crypt 20,13 or 20,14 (warps: ${wp.join(' ')})`);
  // along the lower hall to the foot of the stairs, then a step right onto them
  await go(t, 'crypt', 17, 14); await walk(t, 'right', 2);
  let w = await at(t); t.must(w === 'crypt 19,14', `two steps right from crypt 17,14: the foot of the stairs, 19,14 (the hero is on ${w})`);
  for (const k of [1, 2]) {
    await t.arrow('right', 120); await t.ev('T.idle(1500)').catch(() => null);
    const st = await t.state();
    t.must(st.dialogue && String(st.page).replace(/\s+/g, " ").includes(LINE), `step right onto the stairs down (crypt 20,14), time ${k}: the line "${LINE}" is shown (dialogue ${st.dialogue}, page ${JSON.stringify(st.page)})`);
    t.must(st.map === 'crypt' && st.x === 19 && st.y === 14 && st.facing === 'right', `the hero stays at the foot of the stairs facing them (crypt 19,14, right); he is on ${st.map} ${st.x},${st.y} facing ${st.facing}`);
    const r = await press(t).catch(() => ({ pages: [] }));
    t.must(!(await t.state()).dialogue, `A closes the line (time ${k})`);
  }
  // the rest of the lower hall still walks: back left, and up the east passage to 22,11
  await walk(t, 'left', 2); w = await at(t);
  t.must(w === 'crypt 17,14', `two steps left from the stairs: crypt 17,14 (the hero is on ${w})`);
  await go(t, 'crypt', 22, 14); await walk(t, 'up', 3); w = await at(t);
  t.must(w === 'crypt 22,11', `up the east passage from crypt 22,14: 22,11 (the hero is on ${w})`);
});
