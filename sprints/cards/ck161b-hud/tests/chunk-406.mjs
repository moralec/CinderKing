// step 406: js/outfit.js: Rowan in battle is drawn from his own sheet, facing the foe
import { run, newTag } from './lib.mjs';
import { hpBar } from './hud.mjs';
run(406, { also: ["ui.layout.battle", "ui.battle.portrait"] }, async (t) => {
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  const id = await t.ev('(Array.isArray(DB.monsters) ? DB.monsters[0].id : Object.keys(DB.monsters)[0])');
  t.must(await t.ev(`window.__game.actions.forceBattle(${JSON.stringify(id)})`), 'set-up: forceBattle returned false'); await new Promise((r) => setTimeout(r, 400));
  const me = await t.ev('({ key: BattleView.me.texture.key, frame: +BattleView.me.frame.name, scale: BattleView.me.scaleX, want: People.key(People.has("rowan-" + Outfit.frame()) ? "rowan-" + Outfit.frame() : "rowan"), right: People.stand("right") })');
  t.must(me.key === me.want && me.frame === me.right && me.scale === 2, `in a battle Rowan must be his own sheet facing right at scale 2 (he is ${JSON.stringify(me)})`);
});
