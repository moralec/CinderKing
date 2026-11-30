// step 362 (code: js/closed.js): Closed.reached("done:<quest>") is true once that quest is done
import { run } from './lib.mjs';
import { newGame, lostThingsDone } from './gates.mjs';
run(362, { also: ['data.reachable'] }, async (t) => {
  await newGame(t);
  const r = (f) => t.ev(`Closed.reached(${JSON.stringify(f)})`);
  t.must((await r('done:lost-things')) === false, 'a new game: Orwyn\'s mission is not done, Closed.reached("done:lost-things") must be false');
  t.must((await r('done:no-such-quest')) === false, 'Closed.reached("done:no-such-quest") must be false (no such quest)');
  t.must((await r('chapter-1')) === false, 'a new game: "chapter-1" must still not be reached');
  const s = await lostThingsDone(t);
  t.must(s === 'done', `set-up: Orwyn's mission did not finish through the hook (status ${s})`);
  t.must((await r('done:lost-things')) === true, 'once Orwyn\'s mission is done Closed.reached("done:lost-things") must be true');
  t.must((await r('done:cellar-rats')) === false, 'Pella\'s mission is not done: Closed.reached("done:cellar-rats") must be false');
  await t.ev(`G.quest.flags.push('the-bell')`);
  t.must((await r('the-bell')) === true, 'plain flags work as before: "the-bell" in G.quest.flags is reached');
});
