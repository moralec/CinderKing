// step 260 (Credits on the title): js/title.js - the title always offers its entries: "New game" and "Credits" (with a save:
// "Continue", "New game", "Credits"); the arrows move the cursor over all of them; START or A on Credits reads the credits over the
// title (the status bar stays hidden), A turns the pages, B (or A on the last page) goes back to the title, cursor still on Credits.
// Nothing here reads window.__game while the title is up (reading it closes the title): only the drawn lines and real keys.
import { run } from './lib.mjs';
run(260, { must: ['ui.title.new', 'ui.title.continue', 'ui.title.nostatus'], also: ['ui.title.animated', 'credits.srd.named', 'credits.unaffiliated'] }, async (t) => {
  const lines = () => t.ev('T.lines()');
  const entries = async () => (await lines()).map((l) => l.trim()).filter((l) => /^>?\s*(Continue|New game|Credits|Press START)$/i.test(l));
  const clean = async (where) => { const r = await t.ev('({ over: T.overlaps(), off: T.offscreen() })');
    t.must(!r.over.length && !r.off.length, `${where}: texts over each other or off the 256 x 192 screen: ${[...r.over, ...r.off].slice(0, 3).join(' | ')}`); };
  const down = () => t.key('ArrowDown', 45, 250), up = () => t.key('ArrowUp', 45, 250);
  // a fresh page (no save): New game and Credits, the cursor on New game
  await t.open();
  let e = await entries();
  t.must(JSON.stringify(e) === JSON.stringify(['>New game', 'Credits']), `a fresh title shows the entries ">New game" and " Credits" (it shows ${JSON.stringify(e)}): entries() returns ['New game', 'Credits'] when there is no save, never null`);
  await clean('the title');
  await down(); e = await entries();
  t.must(e[1] === '>Credits', `Down on the title moves the cursor to Credits (it shows ${JSON.stringify(e)}): the mode's dir counts Title.entries().length, not 2`);
  await down(); e = await entries();
  t.must(e[0] === '>New game', `Down on the last entry comes round to New game (it shows ${JSON.stringify(e)})`);
  await up(); e = await entries();
  t.must(e[1] === '>Credits', `Up from New game comes round to Credits (it shows ${JSON.stringify(e)})`);
  // START on Credits: the first page of the credits, over the title; no status bar
  await t.START(300);
  let all = (await lines()).join('\n');
  t.must(/A: next\s+1\/\d+/.test(all) && /Cinder King/.test(all), `START on Credits shows the first credits page with "A: next" and "1/N" (it shows ${JSON.stringify((await lines()).slice(-6))}): Credits.show(() => Title.draw())`);
  t.must(!/\d+\s*gp\b|START:\s*menu|^HP \d/m.test(all), 'the status bar (HP, gold, the place) is not drawn while the credits are read over the title (the title stays on: do not hide it)');
  t.must(await t.share([40, 150, 80, 30], (q) => q[0] > 200 && q[1] > 200 && q[2] > 200) < 0.3, 'below the credits box the title is still drawn (dark), not the map: the title stays on and the credits box is drawn over it (Credits.box depth 21)');
  await clean('the credits over the title');
  const n = +all.match(/1\/(\d+)/)[1];
  const pages = [];
  for (let i = 0; i < n; i++) { const m = (await lines()).join('\n').match(/(\d+)\/\d+\s*$/m); pages.push(m && +m[1]); if (i < n - 1) await t.A(200); }
  t.must(JSON.stringify(pages) === JSON.stringify([...Array(n).keys()].map((k) => k + 1)), `A turns the credits pages 1 to ${n} (read ${JSON.stringify(pages)})`);
  await t.A(250); e = await entries();
  t.must(!/A: next/.test((await lines()).join('\n')) && e[1] === '>Credits', `A on the last page goes back to the title, the cursor on Credits (it shows ${JSON.stringify(await lines())})`);
  await t.START(300); await t.B(250); e = await entries();
  t.must(!/A: next/.test((await lines()).join('\n')) && e[1] === '>Credits', `B on a credits page goes back to the title (it shows ${JSON.stringify(await lines())})`);
  // New game still starts the game
  await up(); await t.START(400);
  t.must(!(await t.ev('T.onTitle()')), 'START on New game leaves the title');
  // with a save: Continue, New game, Credits
  await t.ev('(() => { window.__game.actions.save(); return 1; })()');
  await t.open({ clear: false }); e = await entries();
  t.must(JSON.stringify(e) === JSON.stringify(['>Continue', 'New game', 'Credits']), `with a save the title shows ">Continue", " New game", " Credits" (it shows ${JSON.stringify(e)})`);
  await down(); await down(); e = await entries();
  t.must(e[2] === '>Credits', `two Downs reach Credits under Continue and New game (it shows ${JSON.stringify(e)})`);
  await down(); e = await entries();
  t.must(e[0] === '>Continue', `Down on Credits comes round to Continue (it shows ${JSON.stringify(e)})`);
  await t.START(400);
  t.must(!(await t.ev('T.onTitle()')), 'START on Continue leaves the title');
});
