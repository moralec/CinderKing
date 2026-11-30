// step 376 (js/closed.js): story flags "active:<quest>" and "stage:<quest>:<a>-<b>"
import { run } from './lib.mjs';
import { newGame, upto } from './orwyn.mjs';
run(376, { also: ['story.side.lost-things', 'story.side.cellar-rats'] }, async (t) => {
  await newGame(t);
  const r = (f) => t.ev(`Closed.reached(${JSON.stringify(f)})`);
  t.must((await r('active:lost-things')) === false && (await r('stage:lost-things:1-3')) === false, 'a new game: active:lost-things and stage:lost-things:1-3 must be false');
  await upto(t, 1);
  t.must((await r('active:lost-things')) === true, 'after Orwyn\'s first talk active:lost-things must be true');
  t.must((await r('stage:lost-things:1-3')) === true && (await r('stage:lost-things:1')) === true, 'at stage 1 stage:lost-things:1-3 and stage:lost-things:1 must be true');
  t.must((await r('stage:lost-things:4')) === false, 'at stage 1 stage:lost-things:4 must be false');
  await upto(t, 4);
  t.must((await r('stage:lost-things:4')) === true && (await r('stage:lost-things:1-3')) === false, 'with all three found (stage 4) stage:lost-things:4 true, 1-3 false');
  await upto(t, 5);
  t.must((await r('done:lost-things')) === true && (await r('active:lost-things')) === false && (await r('stage:lost-things:4')) === false, 'once done: done true, active and stage false');
  t.must((await r('active:no-such-quest')) === false && (await r('stage:no-such-quest:1')) === false, 'an unknown quest is never active');
});
