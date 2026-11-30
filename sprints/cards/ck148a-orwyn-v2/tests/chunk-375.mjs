// step 375 (data/journal.json): the journal of Orwyn's mission (empty until he speaks)
import { run } from './lib.mjs';
import { X, newGame, journal } from './orwyn.mjs';
run(375, { also: ['ui.menu.pages'] }, async (t) => {
  const J = t.json('data/journal.json');
  t.must(JSON.stringify(J.quests['lost-things']) === JSON.stringify(X.journal), `journal.json quests["lost-things"] must be the 6 pages of the step (it is ${JSON.stringify(J.quests['lost-things']).slice(0, 200)})`);
  t.must(J.quests['the-restless-crypt'] && J.chapters && J.chapters[0].quest === 'lost-things', 'the rest of journal.json must stay');
  await newGame(t);
  t.must((await journal(t)) === '', `a new game: the journal of Orwyn's mission is empty (it reads ${JSON.stringify(await journal(t))})`);
});
