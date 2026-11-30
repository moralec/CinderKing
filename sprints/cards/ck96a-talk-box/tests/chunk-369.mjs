// step 369 (js/talkbox.js): every page is drawn in the conversation box: Elder Maren with her portrait, her name, a sentence a row
import { run } from './lib.mjs';
import { newGame, faceQuest, box } from './talk.mjs';
run(369, { must: ['ui.layout.talk'], also: ['ui.layout.battle', 'engine.replay', 'ui.title.new'] }, async (t) => {
  await newGame(t);
  await faceQuest(t, 'main', 'the-restless-crypt');
  const st = await t.state(); t.must(st.dialogue, 'A on Elder Maren opened no dialogue');
  const b = await box(t);
  t.must(b.pics.includes('pt-elder-maren-calm'), `the box must show Elder Maren's portrait pt-elder-maren-calm (pictures: ${JSON.stringify(b.pics)})`);
  t.must(b.texts.length >= 2 && b.texts[0].text === 'Elder Maren', `the first row must be her name "Elder Maren" (rows: ${JSON.stringify(b.texts.map((x) => x.text))})`);
  t.must(b.texts.slice(1).map((x) => x.text).join(' ') === 'Brindlemere has stood by its pond for three hundred years.', `then her words, in rows: ${JSON.stringify(b.texts.map((x) => x.text))}`);
  t.must(b.texts.every((x) => x.x >= 60), `her rows must sit right of her face (x >= 60): ${JSON.stringify(b.texts.map((x) => x.x))}`);
  t.must(!b.oldBox && !b.oldMsg, 'the old dialogue box and its text must be hidden under the conversation box');
  t.must((await t.ev('T.spills()')).length === 0 && (await t.ev('T.overlaps()')).length === 0, 'the conversation box spills or overlaps: ' + JSON.stringify(await t.ev('[...T.spills(), ...T.overlaps()]')));
  await t.A(250); await t.A(250);
  const after = await t.state(); t.must(!after.dialogue, 'two A must close her two pages');
  t.must((await box(t)).n === 0, 'when the dialogue closes the conversation box must be gone (Talk.objs empty)');
});
