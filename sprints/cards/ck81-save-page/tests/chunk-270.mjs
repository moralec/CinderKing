// step 270 (the time played): js/playtime.js - G.played counts the seconds of play (not while the title is up); a save keeps it
// (the save's "played", whole seconds) and Continue brings it back. Nothing new is drawn yet: step 271 shows it on the Save page.
// The step also must not change what is drawn: the status bar and the Start menu read as before.
import { run } from './lib.mjs';
run(270, { must: ['ui.title.continue', 'ui.status.values'], also: ['ui.menu.pages', 'ui.title.new', 'ui.title.nostatus'] }, async (t) => {
  t.newTag('playtime');
  // on the title the clock does not run (read G through the page, not window.__game: that closes the title)
  await t.open();
  const p0 = await t.ev('G.played');
  t.must(p0 === 0, `a new game starts with G.played = 0 (it is ${JSON.stringify(p0)})`);
  await t.ev('T.sleep(1200)');
  t.must((await t.ev('G.played')) === 0 && (await t.ev('T.onTitle()')), `the clock runs while the title is up (G.played ${await t.ev('G.played')})`);
  await t.play();
  const a = await t.ev('G.played'); await t.ev('T.sleep(2000)'); const b = await t.ev('G.played');
  t.must(typeof b === 'number' && b - a > 1.4 && b - a < 2.8, `G.played counts seconds while the game runs: ${a} -> ${b} in 2 s`);
  // a save keeps it; Continue brings it back
  await t.ev('(() => { G.played = 2530.6; window.__game.actions.save(); return 1; })()');
  const s = await t.ev('JSON.parse(localStorage.getItem("brindlemere"))');
  t.must(s && s.played === 2530, `the save keeps the time played in whole seconds as "played": it holds ${JSON.stringify(s && s.played)} (wanted 2530); wrap Save.save`);
  t.must(s && s.version === (await t.ev('DB.world.meta.save_version')), 'the save still carries its version (wrap Save.save; keep what saveversion.js writes)');
  await t.open({ clear: false });
  t.must(await t.ev('T.onTitle()'), 'set-up: the title is up with a save');
  await t.START(500); await t.ev('T.idle()');
  const c = await t.ev('G.played');
  t.must(c >= 2530 && c < 2534, `Continue brings the time played back (G.played ${c}, wanted about 2530)`);
  const st = await t.state(), ls = await t.lines();
  t.must(!st.menu && ls.some((l) => /\d+\s*gp\b/.test(l)), `the map and its status bar as before (${JSON.stringify(ls.slice(0, 4))})`);
});
