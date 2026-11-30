// step 301 (card CK-71): js/closed.js (new) - Closed.reached(flag): has the story reached a flag? "chapter-N" is reached when the
// main quest of chapter N has begun (its stage is past 0), any flag when it is in G.quest.flags
import { run } from './lib.mjs';
run(301, { also: ['ui.title.new', 'data.reachable'] }, async (t) => {
  t.newTag('closed', 'findcard');
  await t.play();
  t.must(await t.ev(`typeof Closed === 'object' && typeof Closed.reached === 'function'`), 'js/closed.js must define const Closed = { reached(flag), ... }');
  const r = (f) => t.ev(`Closed.reached(${JSON.stringify(f)})`);
  t.must((await r('chapter-1')) === false, 'a new game is in the Prologue: Closed.reached("chapter-1") must be false');
  t.must((await r('chapter-2')) === false && (await r('chapter-9')) === false && (await r('the-bell')) === false, 'a new game: "chapter-2", "chapter-9" (no such chapter) and "the-bell" must not be reached');
  // Chapter 1 begins: Elder Maren gives her quest (set-up through the hook)
  await t.ev(`T.hookPlay('main', 0, 1)`, 60000); await t.ev('T.shut()');
  t.must((await t.ev('G.quest.stage')) === 1, 'set-up: after Elder Maren\'s talk the first main quest is at stage 1');
  t.must((await r('chapter-1')) === true, 'after Elder Maren gives her quest (stage 1 of chapter 1), Closed.reached("chapter-1") must be true');
  t.must((await r('chapter-2')) === false, 'chapter 2 has not begun: Closed.reached("chapter-2") must be false');
  await t.ev(`G.quest.flags.push('the-bell')`);
  t.must((await r('the-bell')) === true, 'a flag in G.quest.flags is reached: Closed.reached("the-bell") must be true once G.quest.flags holds it');
  await t.ev(`G.quest.flags.push('chapter-2')`);
  t.must((await r('chapter-2')) === true, '"chapter-2" in G.quest.flags is reached too');
  // nothing is closed yet by this step: Rowan still walks out of town
  t.must((await t.state()).map === 'town', 'set-up: Rowan is in town');
});
