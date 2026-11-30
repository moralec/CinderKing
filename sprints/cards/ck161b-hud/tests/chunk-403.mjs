// step 403: js/screen.js, js/hud.js: the map fills the screen; the old status strip goes
import { run, newTag } from './lib.mjs';
import { hpBar } from './hud.mjs';
run(403, { also: ["ui.status.values", "ui.status.zone", "ui.status.maponly", "ui.layout.talk", "ui.menu.pages"] }, async (t) => {
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  const S = await t.ev('SCREEN'); t.must(S.MAP === 240 && S.PANEL === 192, `SCREEN must be { W: 320, H: 240, MAP: 240, PANEL: 192 } (it is ${JSON.stringify(S)})`);
  const cam = await t.ev('[window.__game.scene ? 0 : 0, window.game.scene.getScenes(true).map(s => s.cameras.main.height)]');
  t.must(cam[1].includes(240), `the map camera must be 240 high (the cameras are ${JSON.stringify(cam[1])})`);
  const low = await t.ev('T.texts().filter(x => x.scene === "UI" && x.y > 200).map(x => x.text)');
  t.must(!low.length, `nothing of the old strip may be drawn (at the bottom: ${JSON.stringify(low)})`);
});
