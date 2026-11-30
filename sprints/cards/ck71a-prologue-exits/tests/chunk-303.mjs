// step 303 (card CK-71): js/closed.js - walking into a closed exit: the exit's line in the dialogue box, and Rowan stays in town
// (the author, 25 Nov: "Orwyn wants you home by dusk. The road can wait.")
import { run } from './lib.mjs';
import { bump, flat, STEP } from './walk.mjs';
run(303, { also: ['data.reachable', 'ui.doors.houses', 'ui.title.new'] }, async (t) => {
  const W = t.json(), e = (W.closed || []).find((x) => x.zone === 'brindlemere');
  t.must(e && e.exits, 'set-up: data/world.json has the "closed" entry of step 300');
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  for (const side of Object.keys(e.exits)) {
    const b = await bump(t, side), line = e.exits[side];
    t.must(b.st.map === 'town', `walking ${b.dir} into the ${side} exit of the town in the Prologue took Rowan out of Brindlemere (to ${b.st.map}): the exit must stay closed`);
    t.must(b.st.x === b.from.x && b.st.y === b.from.y, `walking into the closed ${side} exit Rowan must stay where he stood (${b.from.x},${b.from.y}); he is on ${b.st.x},${b.st.y}`);
    t.must(b.st.dialogue, `walking into the closed ${side} exit shows no line in the dialogue box`);
    t.must(b.drawn.some((x) => x === line), `walking into the closed ${side} exit must show its line ${JSON.stringify(line)} (drawn: ${JSON.stringify(b.drawn.slice(0, 4))})`);
    await t.A(250);
    t.must(!(await t.state()).dialogue, `A must close the line of the ${side} exit (one page)`);
  }
  // Rowan walks on: an arrow away from the exit moves him
  const b = await bump(t, 'east'); await t.A(250);
  await t.arrow('left', 350); await t.ev('T.idle(3000)');
  const st = await t.state();
  t.must(st.map === 'town' && st.x === b.from.x - 1, `after the line Rowan cannot walk on into the town (left from ${b.from.x},${b.from.y}; he is on ${st.x},${st.y})`);
  // an open exit still leads out: once Elder Maren gives her quest, the east exit leads to Thornwood
  await t.ev(`T.hookPlay('main', 0, 1)`, 60000); await t.ev('T.shut()');
  const out = await bump(t, 'east');
  t.must(out.st.map !== 'town' && !out.st.dialogue, `after Elder Maren gives her quest (Chapter 1 begins) the east exit must lead out of town (Rowan is on ${out.st.map} ${out.st.x},${out.st.y}; dialogue ${JSON.stringify(flat(out.st.page))})`);
});
