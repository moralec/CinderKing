// step 377 (js/folklines.js): Elder Maren's hint while Orwyn's things are missing ("after" with "when")
import { run } from './lib.mjs';
import { newGame, upto, talk, marenAt } from './orwyn.mjs';
run(377, { also: ['story.main.1'] }, async (t) => {
  await newGame(t);
  await upto(t, 1);
  const said = (await talk(t, marenAt)).map((p) => p.said);
  t.must(JSON.stringify(said) === JSON.stringify(['Elder Maren Brindlemere has stood by its pond for three hundred years.', 'Elder Maren Something big and round went rolling past my door in the night. Down towards the water, I think.']),
    `during Orwyn's mission Elder Maren says her first line, then her hint (she said ${JSON.stringify(said)})`);
  await upto(t, 4);
  const s4 = (await talk(t, marenAt)).map((p) => p.said);
  t.must(s4.length === 2 && /Orwyn was looking for you/.test(s4[1]), `with all three found her hint stops: her usual two lines (she said ${JSON.stringify(s4)})`);
});
