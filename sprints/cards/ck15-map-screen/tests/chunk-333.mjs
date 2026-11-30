// step 333 (new file): js/maprowan.js - Rowan's blue marker in the cell of the area he is in (in a house or the inn: the area it is in)
import { run } from './lib.mjs';
import { cell, CELL, BLUE, near, newGame, openMap, shutAll, share } from './atlas.mjs';
const blue = (g, x, y) => { const [cx, cy] = cell(x, y); return share(g, [cx + 2, cy + 2, CELL - 4, CELL - 4], (p) => near(p, BLUE, 50)); };
const marked = (g) => { const out = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (blue(g, x, y) > 0.04) out.push(x + ',' + y); return out; };
run(333, { must: ['ui.menu.pages'], also: ['ui.status.values', 'ui.title.new'] }, async (t) => {
  t.newTag('maprowan', 'maplands');
  await newGame(t);
  const W = t.json(), zone = (id) => W.zones.find((z) => z.id === id);
  await openMap(t);
  let m = marked(await t.grab());
  t.must(m.length === 1 && m[0] === '1,3', `a new game: Rowan's blue marker (0x2850c8, 6 x 6 in a white edge 8 x 8) is drawn in Brindlemere's cell (1,3) only; blue is seen in the cells ${JSON.stringify(m)}`);
  for (const [map, id] of [['brass-kettle', 'brindlemere'], [null, 'thornwood'], [null, 'saltmere']]) {
    await shutAll(t);
    const to = map || (await t.ev(`mapOf(${JSON.stringify(id)})`));
    await t.ev(`T.go(${JSON.stringify(to)})`); await t.ev('T.idle()');
    await openMap(t);
    const z = zone(id); m = marked(await t.grab());
    t.must(m.length === 1 && m[0] === z.x + ',' + z.y, `Rowan on the map "${to}" (in ${z.name}): his marker must be in ${z.name}'s cell (${z.x},${z.y}) only; blue is seen in ${JSON.stringify(m)}`);
  }
});
