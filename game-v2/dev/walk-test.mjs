// dev/walk-test.mjs - TEMPORARY: plays dev/walk.html in headless Chromium with real arrow keys (tests/lib harness + driver).
// Run from game-v2/: CONTENT=<game folder> node dev/walk-test.mjs (the game's data/ and assets/ served over the engine)   Screenshots go to dev/shots/ (gitignored). Goes away with dev/ (card V2TB).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAME = path.resolve(HERE, '..');
const SUITE = path.resolve(GAME, '..', 'tests', 'lib');
const D = await import(pathToFileURL(path.join(SUITE, 'driver.mjs')).href);
const H = await import(pathToFileURL(path.join(SUITE, 'harness.mjs')).href);
const SHOTS = path.join(HERE, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

const server = await H.serve(GAME, { content: process.env.CONTENT || null });
const browser = await D.launch({ width: 640, height: 480 });
const results = [];
const ok = (cond, what) => { results.push([!!cond, what]); console.log((cond ? 'ok   ' : 'FAIL ') + what); };
let page;
try {
  page = await D.openPage(browser, `http://127.0.0.1:${server.port}/dev/walk.html`);
  const ev = (js) => D.evaluate(page, `(() => { ${js} })()`);
  const booted = await D.waitFor(page, 'window.__dev && (window.__dev.ready || window.__dev.error)', 20000);
  const err = await D.tryEval(page, 'window.__dev && window.__dev.error', null);
  ok(booted && !err, 'boots' + (err ? ': ' + err : ''));
  if (!booted || err) throw new Error('did not boot');
  const idle = () => D.waitFor(page, 'window.__game.idle', 5000);
  const at = () => ev('const s = window.__dev.engine.state.at; return s.map + " " + s.x + "," + s.y + " " + s.facing;');
  const texts = () => ev('return window.__game.drawn().filter(d => d.text !== undefined).map(d => d.text);');
  const step = async (key) => { await D.press(page, key); await D.wait(60); await idle(); };

  await idle();
  ok((await at()) === 'brindlemere 43,33 down', 'starts at Rowan\'s door in Brindlemere: ' + (await at()));
  const hud = await texts();
  ok(hud.includes('Brindlemere') && hud.includes('15'), 'HUD shows Brindlemere and 15 gold: ' + JSON.stringify(hud));
  ok(await ev('return window.__game.mode;') === 'walk', 'top mode is walk');
  await D.screenshot(page, path.join(SHOTS, '1-start.png'));

  for (const k of ['ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowLeft']) await step(k);
  ok((await at()) === 'brindlemere 41,35 left', 'walked two down, two left: ' + (await at()));
  await D.screenshot(page, path.join(SHOTS, '2-walked.png'));
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowUp']) await step(k);
  ok((await at()) === 'brindlemere 43,33 up', 'walked back to the door: ' + (await at()));

  await step('ArrowUp');
  await D.waitFor(page, 'window.__dev.engine.map.current().id === "rowan-house" && window.__game.idle', 5000);
  await D.wait(300);
  ok((await at()) === 'rowan-house 7,9 up', 'entered Rowan\'s house: ' + (await at()));
  ok((await texts()).includes('Your house'), 'HUD shows "Your house"');
  await D.screenshot(page, path.join(SHOTS, '3-house.png'));
  await step('ArrowUp'); await step('ArrowLeft');
  ok((await at()).startsWith('rowan-house 6,8'), 'walks inside the house: ' + (await at()));
  await step('ArrowRight'); await step('ArrowDown');
  await step('ArrowDown');
  await D.waitFor(page, 'window.__dev.engine.map.current().id === "brindlemere" && window.__game.idle', 5000);
  await D.wait(300);
  ok((await at()) === 'brindlemere 43,33 down', 'left the house back to Brindlemere: ' + (await at()));
  ok((await texts()).includes('Brindlemere'), 'HUD shows Brindlemere again');
  await D.screenshot(page, path.join(SHOTS, '4-back-out.png'));

  // the Kettle: Pella at the bar
  await ev('window.__dev.engine.walk.enter("brindlemere#kettle", null); return 1;');
  await D.waitFor(page, 'window.__game.idle && window.__dev.engine.state.at.x === 39', 5000);
  await step('ArrowUp');
  await D.waitFor(page, 'window.__dev.engine.map.current().id === "brass-kettle" && window.__game.idle', 5000);
  await D.wait(300);
  ok((await at()) === 'brass-kettle 10,12 up', 'entered the Brass Kettle: ' + (await at()));
  ok(await ev('return !!window.__dev.engine.actors.where("pella-thrushcombe");'), 'Pella stands in the Kettle');
  await D.screenshot(page, path.join(SHOTS, '5-kettle.png'));
  // a house with no room yet
  await ev('window.__dev.engine.walk.enter("brindlemere#maren", null); return 1;');
  await D.waitFor(page, 'window.__game.idle && window.__dev.engine.state.at.x === 6', 5000);
  await D.press(page, 'ArrowUp'); await D.wait(300);
  ok((await texts()).includes('Brindlemere'), 'HUD shows Brindlemere after a jump');
  ok((await ev('return window.__dev.lines;')).includes('Nobody home.'), 'Maren\'s door says "Nobody home."');
  await D.screenshot(page, path.join(SHOTS, '6-nobody-home.png'));
  ok(page.errors.length === 0, 'no page errors' + (page.errors.length ? ': ' + page.errors.join('; ') : ''));
} catch (e) {
  ok(false, 'test stopped: ' + (e && e.message));
  if (page) await D.screenshot(page, path.join(SHOTS, 'error.png')).catch(() => {});
} finally {
  await D.close(browser).catch(() => {});
  await server.close();
}
const failed = results.filter((r) => !r[0]).length;
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
