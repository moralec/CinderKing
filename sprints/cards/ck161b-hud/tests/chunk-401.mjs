// step 401: js/hud.js: the HUD's first panel: HP as a bar, the level with an XP bar (top left)
import { run, newTag } from './lib.mjs';
import { hpBar } from './hud.mjs';
run(401, { also: ["ui.status.values", "ui.title.nostatus"] }, async (t) => {
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  newTag('hud');
  let s = await t.ev('T.texts().filter(x => x.scene === "UI" && x.y < 40 && x.x < 120).map(x => x.text)');
  t.must(s.includes('1'), `the top left panel must show the level, 1 (it shows ${JSON.stringify(s)})`);
  const gh = await t.grab(), hc = gh.at(12, 11); t.must(hc[0] > 180 && hc[1] < 90, `a red heart must be drawn at the left of the HP bar (the pixel at 12,11 is ${hc.join(',')})`);
  t.must(Math.abs((await hpBar(t)) - 1) <= 0.04, `at full HP the HP bar must be full (it is ${Math.round(100 * (await hpBar(t)))} %)`);
  const mx = await t.ev('T.hero().maxHp'); await t.ev(`TA.setHp(${Math.ceil(mx / 2)})`); await new Promise((r) => setTimeout(r, 200));
  const part = await hpBar(t); t.must(Math.abs(part - Math.ceil(mx / 2) / mx) <= 0.04, `at ${Math.ceil(mx / 2)}/${mx} HP the bar must be about half full (it is ${Math.round(100 * part)} %)`);
  await t.ev(`window.__game.actions.grantXp(DB.rules.level_xp[1])`); await new Promise((r) => setTimeout(r, 200));
  s = await t.ev('T.texts().filter(x => x.scene === "UI" && x.y < 40 && x.x < 120).map(x => x.text)'); t.must(s.includes('2'), `after a level the panel must show 2 (it shows ${JSON.stringify(s)})`);
});
