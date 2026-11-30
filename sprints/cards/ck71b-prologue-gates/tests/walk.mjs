// walk.mjs - shared by the tests of card CK-71's first slice: walk into a town exit with the arrow key
export const INTO = { north: 'up', south: 'down', west: 'left', east: 'right' };
export const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
/** stand on the tile inside the town next to the exit of `side` (set-up), press the arrow into it, wait; returns what happened */
export async function bump(t, side) {
  const ex = await t.ev(`MAPS.town.exits.${side}`), dir = INTO[side], [dx, dy] = STEP[dir];
  const from = { x: ex.x - dx, y: ex.y - dy };
  if ((await t.state()).map !== 'town' || (await t.state()).dialogue) await t.ev('T.shut()');
  await t.ev(`T.go('town', ${from.x}, ${from.y})`);
  await t.arrow(dir, 450); await t.ev('T.idle(3000)');
  const st = await t.state();
  const drawn = (await t.ev(`T.texts().filter(x => x.y < 144).map(x => x.text)`)).map(flat);
  return { ex, dir, from, st, drawn };
}
