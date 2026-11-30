// step 364 (code: js/elder.js): in the Prologue Elder Maren says her two lines and gives no mission; after Orwyn's she gives Chapter 1
import { run } from './lib.mjs';
import { newGame, talkTo, lostThingsDone } from './gates.mjs';
import { bump } from './walk.mjs';
const MAREN = ['Elder Maren: Brindlemere has stood by its pond for three hundred years.', 'Elder Maren: Orwyn was looking for you, Rowan. Down by the water.'];
run(364, { must: ['story.main.1', 'engine.replay'], also: ['data.reachable'] }, async (t) => {
  await newGame(t);
  const bag0 = await t.ev('G.bag.length');
  const said = await talkTo(t, 'main', 0);
  t.must(JSON.stringify(said) === JSON.stringify(MAREN), `in the Prologue A on Elder Maren must show her two lines ${JSON.stringify(MAREN)} (she said ${JSON.stringify(said).slice(0, 300)})`);
  t.must((await t.ev('G.quest.stage')) === 0, 'in the Prologue Elder Maren must not start Chapter 1 (G.quest.stage must stay 0)');
  t.must((await t.ev('G.bag.length')) === bag0, 'in the Prologue Elder Maren must give nothing');
  const b = await bump(t, 'east');
  t.must(b.st.map === 'town', 'after talking to Elder Maren in the Prologue the road east must still be closed');
  await t.ev('T.shut()');
  const s = await lostThingsDone(t);
  t.must(s === 'done', `set-up: Orwyn's mission did not finish through the hook (status ${s})`);
  const said2 = await talkTo(t, 'main', 0);
  t.must((await t.ev('G.quest.stage')) === 1, `once Orwyn's mission is done A on Elder Maren must start Chapter 1 (stage 1); she said ${JSON.stringify(said2).slice(0, 200)}`);
});
