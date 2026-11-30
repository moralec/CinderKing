// step 310 (data): data/world.json - Pella stands behind the bar of the Brass Kettle from the start (no cellar door outside any more)
import { run } from './lib.mjs';
import { newGame, go, at, walk, person, rats, press, drawnAt } from './kettle.mjs';
run(310, { also: ['data.placed', 'data.reachable', 'ui.rest.inn'] }, async (t) => {
  const W = t.json(), pel = W.npcs.find((n) => n.id === 'pella-thrushcombe');
  t.must(pel && pel.at && pel.at.site === 'brass-kettle' && pel.at.spot === 'bar', `data/world.json: Pella's "at" must be {"site": "brass-kettle", "spot": "bar"} (now ${JSON.stringify(pel && pel.at)})`);
  const q = W.quests.side.find((x) => x.id === 'cellar-rats');
  t.must(q && q.steps[0].log === 'Talk to Pella at the bar of the Brass Kettle.', `data/world.json: the first step of cellar-rats must say "Talk to Pella at the bar of the Brass Kettle." (now ${JSON.stringify(q && q.steps[0].log)})`);
  await newGame(t);
  const p = await person(t, 'pella-thrushcombe');
  t.must(p && p.map === 'brass-kettle' && p.x === 2 && p.y === 2, `a new game: Pella stands behind the bar of the Brass Kettle (brass-kettle 2,2); she is on ${p ? p.map + ' ' + p.x + ',' + p.y : 'no map'}`);
  const out = await t.ev(`window.__game.npcs.filter(n => n.map === 'town' && n.x === 31 && n.y === 18).map(n => n.id)`);
  t.must(!out.length, `nobody stands at the old cellar door in the town (town 31,18): ${out.join(' ')} still does`);
  // walk in through the Kettle's door with the arrow key
  await go(t, 'town', 39, 18); await walk(t, 'up');
  const w = await at(t);
  t.must(w.startsWith('brass-kettle '), `up into the Kettle's door (town 39,17) leads into the Brass Kettle; the hero is on ${w}`);
  const seen = await drawnAt(t, 2, 2);
  t.must(seen.length, 'inside the Brass Kettle nothing is drawn on the bar tile (2,2): Pella is not to be seen behind the bar');
  // talk to her across the bar: stand in front of the counter, face it, A
  await go(t, 'brass-kettle', 2, 4); await t.arrow('up', 120);
  t.must((await t.state()).facing === 'up', 'the up arrow at brass-kettle 2,4 did not turn the hero to the bar');
  const r = await press(t), s = await rats(t);
  t.must(r.pages.length, 'A across the bar (from brass-kettle 2,4, facing up) opened no talk: Pella does not answer from behind her bar');
  t.must(s.stage === 1, `talking to Pella at the bar begins the Rats in the Kettle (stage ${s.stage}, status ${s.status}); she said ${JSON.stringify(r.pages[0] || '')}`);
});
