// r134: the fights-only game (the author, 15 Dec: "a little secondary game that is just the fights but using the real game engine"):
// opened with ?arena it shows the fights' list, not the title; a fight from it is the real one; won, it comes back to the list with
// the result, no spoils and no defeat. Run from the build folder (as the other browser reviews).
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const SUITE = process.env.CINDER_TESTS || '/home/moralec/Work/CinderKing/tests';
const D = await import(pathToFileURL(path.join(SUITE, 'lib', 'driver.mjs')).href);
const H = await import(pathToFileURL(path.join(SUITE, 'lib', 'harness.mjs')).href);
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } else console.log('ok   ' + what); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await H.serve(process.cwd()); const browser = await D.launch({ width: 640, height: 480 });
try {
  const page = await D.openPage(browser, `http://127.0.0.1:${server.port}/test/review/assets/game.html?arena`);
  const top = () => D.evaluate(page, `(window.__main && window.__main.engine && window.__main.engine.input.top() || {}).name || null`);
  for (let i = 0; i < 150 && (await top()) !== 'page:practice'; i++) await wait(100);
  must((await top()) === 'page:practice', 'opened with ?arena it shows the fights\' list, not the title');
  const xp0 = await D.evaluate(page, `window.__main.engine.state.hero.xp`);
  await D.press(page, 'ArrowRight');
  await D.press(page, 'Space');
  for (let i = 0; i < 60 && !(await D.evaluate(page, `!!window.__main.engine.arena.view()`)); i++) await wait(100);
  must(await D.evaluate(page, `!!window.__main.engine.arena.view()`), 'A starts the real fight (the arena screen)');
  must(await D.evaluate(page, `window.__main.engine.state.hero.level`) === 4, 'Rowan is at the level picked (4)');
  await wait(2500);   // the fight's pictures loaded and its first step drawn (winBattle draws at once)
  await D.evaluate(page, `window.__game.actions.winBattle()`);
  // R134_SHOTS=<dir>: the win's end as the player sees it (the spoils over Rowan), for the review page
  if (process.env.R134_SHOTS) for (const t of [600, 1400, 2400]) { await wait(t === 600 ? 600 : t === 1400 ? 800 : 1000); await D.screenshot(page, process.env.R134_SHOTS + '/end-' + t + '.png'); }
  for (let i = 0; i < 80 && (await top()) !== 'page:practice'; i++) { await D.press(page, 'Space'); await wait(150); }
  must((await top()) === 'page:practice', 'won, it comes back to the list');
  // the author, 16 Dec ("show how we get xp"): the fight ends as the story's do, the spoils given and shown
  const xp1 = await D.evaluate(page, `window.__main.engine.state.hero.xp`);
  must(xp1 > 2700, 'won, the spoils are given: his xp past the level\'s 2700 (' + xp1 + ')');
} finally { await D.close(browser).catch(() => {}); await server.close(); }
console.log(ok ? 'PASS r134-fights-only' : 'FAIL r134-fights-only'); process.exit(ok ? 0 : 1);
