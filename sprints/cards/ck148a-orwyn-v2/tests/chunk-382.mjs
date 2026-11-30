// step 382 (js/questfinish.js): bringing the three things back: Orwyn's lines, "Rowan received ...", no "0 gp"
import { run } from './lib.mjs';
import { newGame, upto, talk, orwynAt } from './orwyn.mjs';
run(382, { must: ['story.side.lost-things'], also: ['data.quests.rewards'] }, async (t) => {
  await newGame(t); await upto(t, 4);
  const p = (await talk(t, await orwynAt(t))).map((x) => x.raw.replace(/\s+/g, ' ').trim());
  t.must(p.some((x) => /^Orwyn: All three\. You're quicker/.test(x)), `bringing them back: "All three. You're quicker than your father was at your age." (pages ${JSON.stringify(p).slice(0, 300)})`);
  t.must(p.includes('Rowan received the Brass Key and a Moonpetal Draught.'), `then "Rowan received the Brass Key and a Moonpetal Draught." (pages ${JSON.stringify(p).slice(-300)})`);
  t.must(!p.some((x) => /^You got:/.test(x)), 'no "You got: ..." pages for this step');
  t.must(p.includes('Quest complete: Lost Things. 25 XP.'), `"Quest complete: Lost Things. 25 XP." with no "0 gp" (pages ${JSON.stringify(p).slice(-300)})`);
  const bag = await t.ev('G.bag');
  t.must(bag.includes('Brass Key') && bag.includes('Moonpetal Draught'), `the bag must hold the Brass Key and the Moonpetal Draught (${JSON.stringify(bag)})`);
});
