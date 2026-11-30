// step 335 (new file): js/mapcursor.js - a yellow cursor on the map, starting on Rowan's cell; the arrows move it one cell and it stops
// at the edges of the 6 x 6 grid; Rowan does not walk; B and A again: the cursor starts on Rowan's cell again.
import { run } from './lib.mjs';
import { newGame, openMap, shutAll, cursorCells } from './atlas.mjs';
run(335, { must: ['ui.menu.pages'], also: ['ui.status.values', 'ui.title.new'] }, async (t) => {
  t.newTag('mapcursor', 'mapflag');
  await newGame(t);
  const at = async () => cursorCells(await t.grab()).map((c) => c.join(','));
  const before = await t.state();
  await openMap(t);
  let c = await at();
  t.must(c.length === 1 && c[0] === '1,3', `A on Map: the yellow cursor (0xf8d838, 2 px, 4 px inside the cell) is on Rowan's cell, Brindlemere 1,3; it is seen on ${JSON.stringify(c)}`);
  const path = [['right', '2,3'], ['up', '2,2'], ['up', '2,1'], ['up', '2,0'], ['up', '2,0'], ['left', '1,0'], ['left', '0,0'], ['left', '0,0'], ['down', '0,1'],
    ['right', '1,1'], ['right', '2,1'], ['right', '3,1'], ['right', '4,1'], ['right', '5,1'], ['right', '5,1'], ['down', '5,2'], ['down', '5,3'], ['down', '5,4'], ['down', '5,5'], ['down', '5,5'], ['left', '4,5']];
  for (const [d, want] of path) {
    await t.arrow(d, 230); c = await at();
    t.must(c.length === 1 && c[0] === want, `${d} on the map: the cursor must be on cell ${want} (it stops at the edges of the grid); it is seen on ${JSON.stringify(c)}`);
  }
  const st = await t.state();
  t.must(st.x === before.x && st.y === before.y && st.map === before.map && st.menu, `the arrows on the map moved Rowan or closed the menu (${before.map} ${before.x},${before.y} -> ${st.map} ${st.x},${st.y}, menu ${st.menu})`);
  await t.B(300); await t.A(300); c = await at();
  t.must(c.length === 1 && c[0] === '1,3', `B, then A on Map again: the cursor starts on Rowan's cell (1,3) again; it is seen on ${JSON.stringify(c)}`);
  // Rowan in Thornwood: the cursor starts there
  await shutAll(t); await t.ev('T.go(mapOf("thornwood"))'); await t.ev('T.idle()');
  await openMap(t); c = await at();
  t.must(c.length === 1 && c[0] === '2,3', `Rowan in Thornwood: A on Map puts the cursor on Thornwood's cell (2,3); it is seen on ${JSON.stringify(c)}`);
});
