// step 368 (js/talkbox.js): the portraits load with the game; Talk.face(npc, mood)
import { run } from './lib.mjs';
import { PEOPLE, MOODS } from './talk.mjs';
run(368, { also: ['ui.title.new', 'ui.layout.battle'] }, async (t) => {
  await t.play();
  t.must(await t.ev(`typeof Talk.face === 'function'`), 'js/talkbox.js must add Talk.face(npc, mood)');
  for (const id of PEOPLE) for (const m of MOODS) t.must(await t.ev(`uiScene().textures.exists('pt-${id}-${m}')`), `the texture pt-${id}-${m} (assets/portraits/${id}-${m}.png) is not loaded`);
  t.must((await t.ev(`uiScene().textures.get('pt-orwyn-calm').getSourceImage().width`)) === 64, 'the portraits are 64 x 64');
  const f = (id, m) => t.ev(`Talk.face(DB.world.npcs.find(n => n.id === '${id}'), ${JSON.stringify(m)})`);
  t.must((await f('orwyn', 'happy')) === 'pt-orwyn-happy', 'Talk.face(Orwyn, "happy") must be "pt-orwyn-happy"');
  t.must((await f('pella-thrushcombe', null)) === 'pt-pella-thrushcombe-calm', 'Talk.face(Pella) with no mood must be her calm portrait');
  t.must((await f('brother-tobin', 'calm')) === null, 'Talk.face(Brother Tobin) must be null: he has no portrait yet');
});
