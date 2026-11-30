// step 380 (js/fetchgroup.js): the counter in words
import { run } from './lib.mjs';
import { newGame, upto, talk, thingAt } from './orwyn.mjs';
run(380, { also: ['story.side.lost-things'] }, async (t) => {
  await newGame(t); await upto(t, 1);
  const a = (await talk(t, await thingAt(t, 2))).map((p) => p.raw.replace(/\s+/g, ' ').trim());
  t.must(a.includes('Two more to find.'), `the first thing found must say "Two more to find." (pages ${JSON.stringify(a)})`);
  const b = (await talk(t, await thingAt(t, 1))).map((p) => p.raw.replace(/\s+/g, ' ').trim());
  t.must(b.includes('One more to find.'), `the second must say "One more to find." (pages ${JSON.stringify(b)})`);
  const c = (await talk(t, await thingAt(t, 3))).map((p) => p.raw.replace(/\s+/g, ' ').trim());
  t.must(c.includes('That is all three.'), `the third must say "That is all three." (pages ${JSON.stringify(c)})`);
});
