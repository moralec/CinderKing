// step 330 (new file): js/mapscreen.js - A on Map opens the painted map of Aldermoor over the whole screen (192 x 192 at 32, 0, dark at
// both sides, no list, no status bar); the arrows do not walk Rowan; B goes back to the list with the cursor on Map; START closes all.
import { run } from './lib.mjs';
import { MX, DARK, near, sameAsset, painting, newGame, openMap, share } from './atlas.mjs';
const UI = ['ui.menu.pages'], ALSO = ['ui.status.values', 'ui.items.list', 'ui.title.new'];
run(330, { must: UI, also: ALSO }, async (t) => {
  t.newTag('mapscreen');
  const bad = sameAsset(); t.must(!bad, bad);
  await newGame(t);
  const pic = await painting(t), matches = (g) => { let n = 0, k = 0;
    for (let y = 1; y < 192; y += 3) for (let x = 1; x < 192; x += 3) { k++; if (near(g.at(MX + x, y), pic.at(x, y), 48)) n++; } return n / k; };
  const before = await t.state();
  await openMap(t);
  const st = await t.state();
  t.must(st.menu && !st.dialogue, `A on Map: the menu stays open behind the map and no dialogue opens (menu ${st.menu}, dialogue ${st.dialogue} ${JSON.stringify(st.page || '')})`);
  let g = await t.grab();
  const m = matches(g);
  t.must(m > 0.9, `A on Map: the painted map (assets/aldermoor-map.png, 192 x 192) is not drawn at 32, 0 over the screen: only ${Math.round(m * 100)}% of its pixels are seen there (image at MapScreen.X = 32, 0, origin 0, 0, in MapScreen.box at depth 12)`);
  for (const box of [[0, 0, 30, 192], [226, 0, 30, 192]]) t.must(share(g, box, (p) => near(p, DARK, 24)) > 0.9, `A on Map: the screen at the side of the map (${box.join(',')}) is not dark 0x101810: the map screen fills 0, 0, 256 x 192 first`);
  const ls = await t.lines();
  t.must(!ls.length, `A on Map: nothing is written over the map yet (no list, no bottom box, no status bar, no old Map page); it shows ${JSON.stringify(ls.slice(0, 6))}`);
  await t.arrow('right', 220); await t.arrow('down', 220);
  const st2 = await t.state();
  t.must(st2.x === before.x && st2.y === before.y && st2.map === before.map, `the arrows on the map screen walked Rowan (${before.map} ${before.x},${before.y} -> ${st2.map} ${st2.x},${st2.y})`);
  t.must(st2.menu, 'the arrows on the map screen closed the menu');
  t.must(matches(await t.grab()) > 0.9, 'after the arrows the map screen is gone');
  await t.B(300);
  const st3 = await t.state(), mk = await t.ev('T.marked()');
  t.must(st3.menu && mk[0] === 'Map', `B on the map: back to the Start menu's list with the cursor on Map (menu ${st3.menu}, cursor on ${JSON.stringify(mk)})`);
  t.must(matches(await t.grab()) < 0.6, 'B on the map: the map is still drawn over the list');
  await t.A(300); t.must(matches(await t.grab()) > 0.9, 'A on Map a second time: the map is not drawn again');
  await t.START(300);
  const st4 = await t.state();
  t.must(!st4.menu && matches(await t.grab()) < 0.6, `START on the map closes the map and the menu (menu ${st4.menu})`);
  t.must((await t.lines()).length > 0, 'after START nothing is written on the screen: the status bar must be drawn again when the map and the menu are closed');
  await t.START(300);
  t.must((await t.state()).menu && (await t.ev('T.marked()'))[0] === 'Party' && matches(await t.grab()) < 0.6, 'START again opens the list on Party, not the map');
});
