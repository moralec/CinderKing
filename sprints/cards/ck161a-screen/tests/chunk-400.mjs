// step 400: js/screen.js: the screen becomes 320 x 240
import { run } from './lib.mjs';
run(400, { also: ["ui.layout.talk", "ui.layout.battle", "ui.menu.pages", "ui.status.values"] }, async (t) => {
  await t.play(); await t.ev("window.__game.actions.setEncounters(false)"); await t.ev("T.shut()");
  const g = await t.ev('[window.game.scale.width, window.game.scale.height, SCREEN.MAP, SCREEN.PANEL]'); t.must(g[0] === 320 && g[1] === 240 && g[2] === 192 && g[3] === 192, `the canvas must be 320 x 240 with the map 192 high (it is ${g.join(" / ")})`);
  let off = await t.ev('T.offscreen()'); t.must(!off.length, `on the map texts run off the screen: ${off.join("; ")}`);
  const i = await t.ev(`DB.world.quests.side.findIndex(q => q.id === 'lost-things')`); t.must(i >= 0, 'set-up: no lost-things quest');
  const st = await t.ev(`T.standBy(T.quest('side', ${i}).steps[0].at)`); await t.arrow(st.dir, 150); await t.A(400);
  for (let k = 0; k < 8 && !(await t.ev('typeof Talk === "object" && Talk.choosing()')); k++) await t.A(300);
  const rows = await t.ev('T.lines()'); t.must(rows.some((r) => /How are you getting on, lad\?/.test(r)), `Orwyn's question must fit on one row (rows: ${JSON.stringify(rows.slice(0, 6))})`);
  off = await t.ev('T.offscreen()'); t.must(!off.length, `in the conversation texts run off the screen: ${off.join("; ")}`);
  await t.ev('T.shut()'); await t.START(400); off = await t.ev('T.offscreen()'); t.must(!off.length, `in the Start menu texts run off the screen: ${off.join("; ")}`);
});
