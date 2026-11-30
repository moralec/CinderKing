// step 370 (js/ending.js): a long page is no longer cut for the old box: the road east's thought is ONE page, three sentences
import { run } from './lib.mjs';
import { newGame, box, sleep } from './talk.mjs';
const LINE = "Hmm... the Thornwood road. Brother Tobin's graveyard is in there, and the old crypt. Not a place to wander on my own.";
run(370, { must: ['ui.layout.talk', 'ui.layout.battle'], also: ['story.ending.card'] }, async (t) => {
  await newGame(t);
  const ex = await t.ev('MAPS.town.exits.east');
  await t.ev(`T.go('town', ${ex.x - 1}, ${ex.y})`); await t.arrow('right', 400); await sleep(300);
  const st = await t.state(); t.must(st.dialogue, 'walking into the road east showed no line');
  const b = await box(t);
  t.must(b.pics.length === 0, 'Rowan\'s thought is narration: no portrait');
  t.must(b.texts.map((x) => x.text).join(' ') === LINE, `the thought must be on ONE page, all three sentences: ${JSON.stringify(b.texts.map((x) => x.text))}`);
  await t.A(250); t.must(!(await t.state()).dialogue, 'one A must close it: it is one page');
});
