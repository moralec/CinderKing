// step 352 (code): js/highmarrow.js reads closed - the roads to Highmarrow from Hollowhorn Hills, Larkspur Fields and Gallows Heath end
// at the cliffs with a line
import { run } from './lib.mjs';
import { D, newGame, go, at, bump } from './hm.mjs';
const SIDE = { south: [0, -1, 'down'], east: [-1, 0, 'right'], west: [1, 0, 'left'] };
run(352, { also: ['data.reachable', 'engine.zones'] }, async (t) => {
  await newGame(t);
  const s = await t.ev(`(() => ({ closed: DB.world.closed.map(e => e.zone + ':' + Object.keys(e.exits).join(',') + ':' + e.until),
    into: ['hollowhorn-hills', 'larkspur-fields', 'gallows-heath'].flatMap(z => (MAPS[mapOf(z)].warps || []).filter(w => w.to === 'highmarrow').map(w => z + ' ' + w.x + ',' + w.y)),
    exits: Object.fromEntries(['hollowhorn-hills', 'larkspur-fields', 'gallows-heath'].map(z => [z, MAPS[mapOf(z)].exits])) }))()`);
  for (const e of D.closed) {
    const side = Object.keys(e.exits)[0];
    t.must(s.closed.includes(`${e.zone}:${side}:never`), `DB.world.closed holds the file's entry for ${e.zone} (${side}, until never) (now ${JSON.stringify(s.closed)})`);
  }
  t.must(s.closed.length >= 4, `the Prologue's closed roads stay in DB.world.closed (${s.closed.length} entries)`);
  t.must(!s.into.length, `no warp of Hollowhorn Hills, Larkspur Fields or Gallows Heath leads to Highmarrow any more (now ${JSON.stringify(s.into)})`);
  for (const e of D.closed) {
    const side = Object.keys(e.exits)[0], ex = s.exits[e.zone][side], [dx, dy, dir] = SIDE[side];
    t.must(!!ex, `${e.zone} still has its ${side} exit cell (the closed cell is found through it)`);
    if (!ex) continue;
    const from = `${e.zone} ${ex.x + dx},${ex.y + dy}`;
    await go(t, e.zone, ex.x + dx, ex.y + dy);
    const b = await bump(t, dir);
    t.must(b.pages.join(' ').replace(/\s+/g, ' ').includes(e.exits[side]), `in ${e.zone}, the step ${dir} onto the old road to Highmarrow (${ex.x},${ex.y}) says "${e.exits[side]}" (it said ${JSON.stringify(b.pages)})`);
    t.must(b.at === from, `after the line, Rowan is still on ${from} (he is on ${b.at})`);
  }
});
