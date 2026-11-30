// step 331 (new file): js/mapfog.js - the areas Rowan has not visited (G.visited) are dimmed on the map; an area he has visited is
// shown in the painting's own colours, and an area he walks into is shown at once.
import { run } from './lib.mjs';
import { cell, CELL, newGame, openMap, shutAll, painting, bright } from './atlas.mjs';
run(331, { must: ['ui.menu.pages'], also: ['ui.status.values', 'ui.title.new'] }, async (t) => {
  t.newTag('mapfog', 'mapscreen');
  await newGame(t);
  const W = t.json(), zone = (id) => W.zones.find((z) => z.id === id), pic = await painting(t);
  const look = async (id) => { const z = zone(id), [x, y] = cell(z.x, z.y); return bright(await t.grab(), pic, [x + 3, y + 3, CELL - 6, CELL - 6]); };
  const v = await t.ev('G.visited');
  t.must(Array.isArray(v) && v.includes('brindlemere'), `a new game: Brindlemere is in the visited list (G.visited = ${JSON.stringify(v)})`);
  await openMap(t);
  const home = await look('brindlemere');
  t.must(home.ratio > 0.85, `Brindlemere (visited) is dimmed on the map: ${Math.round(home.ratio * 100)}% of the painting's brightness; a visited area is drawn as painted`);
  for (const id of ['thornwood', 'frostfang-shore', 'fallen-star-crater', 'highmarrow']) {
    const r = await look(id);
    t.must(r.ratio < 0.6, `${zone(id).name} (not visited) is not dimmed: ${Math.round(r.ratio * 100)}% of the painting's brightness (a dark veil 0x101810 at 0.6 over its cell)`);
    t.must(r.ratio > 0.2, `${zone(id).name} (not visited) is drawn too dark (${Math.round(r.ratio * 100)}%): the painting must still show through the veil`);
  }
  // walk into Thornwood (set-up travel); the map shows it at once
  await shutAll(t);
  const map = await t.ev('mapOf("thornwood")');
  await t.ev(`T.go(${JSON.stringify(map)})`); await t.ev('T.idle()');
  await openMap(t);
  const th = await look('thornwood');
  t.must(th.ratio > 0.85, `after Rowan has been in Thornwood its cell is still dimmed (${Math.round(th.ratio * 100)}%): the map reads G.visited each time it is drawn`);
  const hl = await look('highmarrow');
  t.must(hl.ratio < 0.6, `Highmarrow (still not visited) is no longer dimmed (${Math.round(hl.ratio * 100)}%)`);
});
