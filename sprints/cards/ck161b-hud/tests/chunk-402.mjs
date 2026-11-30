// step 402: js/hud.js: the top right panel: a pin and the place's name, and under it a coin and the gold
import { run, newTag } from './lib.mjs';
import { hpBar } from './hud.mjs';
run(402, { also: ["ui.status.values", "ui.status.zone"] }, async (t) => {
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  const right = () => t.ev('T.texts().filter(x => x.scene === "UI" && x.y < 40 && x.x > SCREEN.W / 2).map(x => x.text)');
  const g0 = await t.ev('Math.floor(window.__game.gold)'), p0 = await t.ev('Hud.place()');
  let r = await right(); t.must(r.includes(p0) && r.includes(String(g0)), `the top right must show the place ${p0} and the gold ${g0} (it shows ${JSON.stringify(r)})`);
  const ys = await t.ev(`[TopHud.name.y, TopHud.gold.y]`); t.must(ys[0] < ys[1], "the place's name must be the upper row, the gold under it");
  await t.ev('window.__game.actions.addGold(1234)'); await new Promise((res) => setTimeout(res, 200));
  r = await right(); t.must(r.includes(String(g0 + 1234)), `after 1234 gp more it must show ${g0 + 1234} (it shows ${JSON.stringify(r)})`);
  const z = await t.ev('window.__game.world.zones.find(z => z.map && z.name !== Hud.place())');
  await t.ev(`T.go(${JSON.stringify(z.map)})`); await new Promise((res) => setTimeout(res, 300));
  const p1 = await t.ev('Hud.place()'); r = await right(); t.must(r.includes(p1), `in ${p1} the top right must name it (it shows ${JSON.stringify(r)})`);
  const g = await t.grab(), x = await t.ev('TopHud.gold.x - 8'), c = g.at(x, 26);
  t.must(c[0] > 180 && c[1] > 120 && c[2] < 110, `left of the gold a gold coin must be drawn (the pixel at ${x},26 is ${c.join(',')})`);
});
