// step 261 (the seven entries): js/startmenu.js - the Start menu lists Party, Gear, Items, Quest, Map, Save, Exit, in that order:
// Credits (now on the title) and Load (Continue on the title) leave it, Close is called Exit. A on Exit closes the menu: the hero is
// back on the map, no dialogue. The hook's menuOptions is the same list (MENU_OPTS changed in place).
import { run } from './lib.mjs';
const WANT = ['Party', 'Gear', 'Items', 'Quest', 'Map', 'Save', 'Exit'];
run(261, { must: ['ui.menu.pages', 'ui.title.new'], also: ['ui.items.list', 'ui.layout.quest', 'ui.title.continue'] }, async (t) => {
  t.newTag('startmenu');
  await t.play();
  await t.START(200);
  t.must((await t.state()).menu, 'START opens no Start menu');
  const rows = (await t.lines()).map((l) => l.replace(/^\s*>\s*/, '').trim()).filter((l) => /^(Party|Gear|Items|Quest|Map|Credits|Save|Load|Close|Exit)$/.test(l));
  t.must(JSON.stringify(rows) === JSON.stringify(WANT), `the Start menu's entries as drawn: ${JSON.stringify(rows)}, wanted ${JSON.stringify(WANT)} (splice Credits and Load out of MENU_OPTS, rename Close to Exit, in place)`);
  t.must(JSON.stringify(await t.ev('window.__game.menuOptions')) === JSON.stringify(WANT), `window.__game.menuOptions is ${JSON.stringify(await t.ev('window.__game.menuOptions'))}: change MENU_OPTS in place (never a new array)`);
  t.must((await t.ev('T.marked()'))[0] === 'Party', 'the cursor starts on Party');
  // the cursor goes round the seven
  const seen = [];
  for (let i = 0; i < 7; i++) { seen.push((await t.ev('T.marked()'))[0]); await t.arrow('down', 200); }
  t.must(JSON.stringify(seen) === JSON.stringify(WANT) && (await t.ev('T.marked()'))[0] === 'Party', `Down walks the cursor over ${JSON.stringify(seen)} and comes round to Party (now on ${(await t.ev('T.marked()'))[0]})`);
  await t.arrow('up', 200);
  t.must((await t.ev('T.marked()'))[0] === 'Exit', 'Up from Party comes round to Exit');
  // A on Exit: back on the map
  await t.A(250); const st = await t.state();
  t.must(!st.menu && !st.dialogue && st.idle, `A on Exit closes the menu and the hero is free on the map (menu ${st.menu}, dialogue ${st.dialogue} ${JSON.stringify(st.page)})`);
  const p0 = await t.state(); await t.START(200); await t.B(200);
  t.must(!(await t.state()).menu && (await t.state()).map === p0.map, 'B still closes the menu');
});
