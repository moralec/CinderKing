// step 334 (new file): js/mapflag.js - the journal's red flag on the area of the main quest's next step (where Tales.at puts it)
import { run } from './lib.mjs';
import { cell, RED, INK, near, newGame, openMap, shutAll, share } from './atlas.mjs';
const flagIn = (g, x, y) => { const [cx, cy] = cell(x, y); return share(g, [cx + 19, cy + 8, 3, 4], (p) => near(p, RED, 60)) > 0.5 && share(g, [cx + 17, cy + 8, 2, 11], (p) => near(p, INK, 40)) > 0.6; };
const flags = (g) => { const out = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (flagIn(g, x, y)) out.push(x + ',' + y); return out; };
run(334, { must: ['ui.menu.pages'], also: ['ui.status.values', 'ui.title.new', 'ui.layout.quest'] }, async (t) => {
  t.newTag('mapflag', 'maprowan');
  await newGame(t);
  const W = t.json(), first = W.quests.main[0];
  await openMap(t);
  let f = flags(await t.grab());
  t.must(f.length === 1 && f[0] === '1,3', `a new game: the main quest's next step is in Brindlemere (talk to Elder Maren): the red flag (a dark pole, a red pennant) must be in Brindlemere's cell (1,3) only; flags seen in ${JSON.stringify(f)}`);
  // Elder Maren has spoken: the next step is Brother Tobin in Thornwood
  await shutAll(t); await t.ev('T.hookPlay("main", 0, 1)'); await shutAll(t);
  await openMap(t);
  f = flags(await t.grab());
  t.must(f.length === 1 && f[0] === '2,3', `chapter 1 at step 2 ("${first.steps[1].log}"): the flag must be in Thornwood's cell (2,3) only; flags seen in ${JSON.stringify(f)}`);
  // chapter 1 done: chapter 2 begins with Elder Maren again, in Brindlemere
  await shutAll(t); await t.ev('T.hookPlay("main", 0)'); await shutAll(t);
  await openMap(t);
  f = flags(await t.grab());
  t.must(f.length === 1 && f[0] === '1,3', `chapter 1 done: the next step is chapter 2's ("${W.quests.main[1].steps[0].log}"), in Brindlemere: the flag must be in cell 1,3 only; flags seen in ${JSON.stringify(f)}`);
});
