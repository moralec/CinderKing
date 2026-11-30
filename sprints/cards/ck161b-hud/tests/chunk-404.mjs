// step 404: js/talkbox.js: the whole portrait in the conversation box (64 x 64)
import { run, newTag } from './lib.mjs';
import { hpBar } from './hud.mjs';
run(404, { also: ["ui.layout.talk"] }, async (t) => {
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  const i = await t.ev(`DB.world.quests.side.findIndex(q => q.id === 'lost-things')`);
  const st = await t.ev(`T.standBy(T.quest('side', ${i}).steps[0].at)`); await t.arrow(st.dir, 150); await t.A(400);
  const pic = (await t.ev('T.sprites()')).find((x) => /^pt-orwyn-/.test(x.key));
  t.must(pic, 'Orwyn\'s portrait must be drawn in the box');
  t.must(pic.w === 64 && pic.h === 64, `the portrait must be drawn whole, 64 x 64 (it is ${pic.w} x ${pic.h})`);
  t.must((await t.ev('Talk.FACE')) === 64, 'Talk.FACE must be 64');
});
