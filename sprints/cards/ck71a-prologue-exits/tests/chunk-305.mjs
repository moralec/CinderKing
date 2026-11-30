// step 305 (card CK-71): js/closed.js - when the chapter begins the roads open, with a line: after Elder Maren's talk (by keys) the
// "opens" line, once; then the east road leads to Thornwood
import { run } from './lib.mjs';
import { bump, flat } from './walk.mjs';
run(305, { also: ['story.main.1', 'data.reachable', 'ui.title.new'] }, async (t) => {
  const W = t.json(), e = (W.closed || []).find((x) => x.zone === 'brindlemere');
  t.must(e && e.exits && e.opens, 'set-up: data/world.json has the "closed" entry of step 300, with its "opens" line');
  const maren = W.quests.main[0].steps[0];
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  // in the Prologue a closed exit's line closes with no "opens" line after it
  const b = await bump(t, 'east'); t.must(b.st.map === 'town' && b.st.dialogue, 'set-up: the east exit is closed in the Prologue (step 303)');
  await t.A(250);
  t.must(!(await t.state()).dialogue, `in the Prologue the roads are not open: after the exit's line no other page may come (${JSON.stringify(flat((await t.state()).page))})`);
  // Elder Maren, by keys
  const at = await t.ev(`T.quest('main', 0).steps[0].at`);
  const s = await t.ev(`T.standBy(${JSON.stringify(at)})`); await t.arrow(s.dir, 120); await t.A(250);
  const pages = [];
  for (let i = 0; i < 20 && (await t.state()).dialogue; i++) { pages.push(flat((await t.state()).page)); await t.A(250); }
  t.must((await t.ev('G.quest.stage')) === 1, `A on Elder Maren did not give her quest (pages: ${JSON.stringify(pages)})`);
  const n = pages.filter((p) => p === flat(e.opens)).length;
  t.must(n === 1, `after Elder Maren's talk the "opens" line ${JSON.stringify(e.opens)} must come once (${n} times; pages: ${JSON.stringify(pages)})`);
  t.must(pages[pages.length - 1] === flat(e.opens), `the "opens" line must be the last page, after Elder Maren's own pages (pages: ${JSON.stringify(pages)})`);
  t.must(pages.some((p) => p.includes(flat(maren.pages[0]).slice(0, 20))), `Elder Maren's own pages must still be read before it (pages: ${JSON.stringify(pages)})`);
  // the next talk does not repeat it
  await t.ev(`T.standBy(${JSON.stringify(at)})`).then(async (s2) => { await t.arrow(s2.dir, 120); await t.A(250); });
  const again = [];
  for (let i = 0; i < 20 && (await t.state()).dialogue; i++) { again.push(flat((await t.state()).page)); await t.A(250); }
  t.must(!again.includes(flat(e.opens)), `the "opens" line came again at the next talk (${JSON.stringify(again)}): it is said once`);
  // and the road east leads out
  const out = await bump(t, 'east');
  t.must(out.st.map !== 'town', `after the "opens" line the east exit must lead out of Brindlemere (Rowan is on ${out.st.map} ${out.st.x},${out.st.y})`);
  t.must(await t.ev(`G.quest.flags.includes('open:brindlemere')`), 'G.quest.flags must hold "open:brindlemere" (saved with the game), so the line is said once');
});
