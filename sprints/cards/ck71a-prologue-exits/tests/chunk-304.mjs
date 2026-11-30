// step 304 (card CK-71): js/closed.js - at a closed exit Rowan turns back toward the town (he faces away from the road)
import { run } from './lib.mjs';
import { bump } from './walk.mjs';
const BACK = { up: 'down', down: 'up', left: 'right', right: 'left' };
run(304, { also: ['data.reachable', 'ui.title.new'] }, async (t) => {
  const W = t.json(), e = (W.closed || []).find((x) => x.zone === 'brindlemere');
  t.must(e && e.exits, 'set-up: data/world.json has the "closed" entry of step 300');
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  for (const side of Object.keys(e.exits)) {
    const b = await bump(t, side);
    t.must(b.st.map === 'town' && b.st.dialogue && b.drawn.includes(e.exits[side]), `set-up: walking into the closed ${side} exit shows its line and Rowan stays (step 303)`);
    t.must(b.st.facing === BACK[b.dir], `at the closed ${side} exit Rowan must turn back toward the town: walking ${b.dir} into it he must face ${BACK[b.dir]} (he faces ${b.st.facing})`);
    await t.A(250);
    t.must(!(await t.state()).dialogue && (await t.state()).facing === BACK[b.dir], `after A closes the line Rowan still faces ${BACK[b.dir]}, back toward the town`);
  }
});
