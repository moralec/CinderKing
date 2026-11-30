// step 381 (js/journal.js): each find adds its line to the journal
import { run } from './lib.mjs';
import { X, newGame, upto, talk, thingAt, journal } from './orwyn.mjs';
run(381, { also: ['ui.menu.pages'] }, async (t) => {
  await newGame(t); await upto(t, 1);
  t.must((await journal(t)) === X.journal[1], `after Orwyn's first talk the journal reads the Scene 1 page (it reads ${JSON.stringify(await journal(t))})`);
  await talk(t, await thingAt(t, 2)); await talk(t, await thingAt(t, 1));
  const j = await journal(t);
  t.must(j === X.journal[1] + ' I found the draught. I found the shield.', `after the draught then the shield the journal must add "I found the draught. I found the shield." (it reads ${JSON.stringify(j)})`);
  await talk(t, await thingAt(t, 3));
  t.must((await journal(t)) === X.journal[4], `with all three the journal reads "${X.journal[4]}" (it reads ${JSON.stringify(await journal(t))})`);
});
