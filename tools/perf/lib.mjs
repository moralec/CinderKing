// tools/perf/lib.mjs: the real game in headless Chromium for the engine-audit tools (docs/AUDIT-LOOP.md, round 0.1).
// The game is served as the suite serves it (tests/lib/harness.mjs serve: the engine folder with cinderking/ over it, no copy), on the
// review page (engine/test/review/assets/game.html: main.js start(), the engine in window.__main.engine), as _game.mjs opens it.
// Math.random is replaced by a seeded one before any page script (the world's dice are seeded from it at boot), so two runs show the
// same people, herds and rolls; what time moves (a lamp's flicker, rain) can still differ, which shots.mjs measures as its noise.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ENGINE = path.join(ROOT, 'engine'), CONTENT = path.join(ROOT, 'cinderking');
export const D = await import(pathToFileURL(path.join(ROOT, 'tests', 'lib', 'driver.mjs')).href);
export const H = await import(pathToFileURL(path.join(ROOT, 'tests', 'lib', 'harness.mjs')).href);

export const SEEDED = `(() => { let s = 20261213 >>> 0; Math.random = function () {
  s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;

// ?test: harmless today; round A2 gives the test hook's actions only to test builds, and this keeps the tools working after it
export const PAGE = 'test/review/assets/game.html?test';

/** Open the real game. opts: width, height, args (Chromium), latency (ms added to every request), dir/content (another layout),
 *  page. Returns {page, ev, press, wait, waitFor, close, t0} with t0 = Date.now() when navigation began. */
export async function openGame({ width = 768, height = 576, args = [], latency = 0, dir = ENGINE, content = CONTENT, page = PAGE } = {}) {
  const server = await H.serve(dir, { content });
  const browser = await D.launch({ width, height, args });
  const p = await D.openPage(browser, 'about:blank', { preload: SEEDED });
  if (latency) await p.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: -1, uploadThroughput: -1 });
  p.requests.length = 0;
  const t0 = Date.now();
  await D.navigate(p, `http://127.0.0.1:${server.port}/${page}`, 60000);
  const close = async () => { await D.close(browser).catch(() => {}); await server.close(); };
  const ev = (js, timeout) => D.evaluate(p, `(async () => { ${js} })()`, { timeout });
  return { page: p, server, browser, t0, close, ev, errors: p.errors,
    press: (k, ms) => D.press(p, k, ms), wait: D.wait, waitFor: (expr, ms = 5000) => D.waitFor(p, expr, ms) };
}

/** From the title to Rowan walking, as a player does (A through the start script and the cover); every tip marked said. */
export async function newGame(g) {
  if (!(await g.waitFor('window.__game && window.__game.mode === "title" && window.__game.idle', 30000))) throw new Error('no title: ' + g.errors.join('; '));
  const walking = 'window.__game.mode === "walk" && window.__game.idle';
  for (let i = 0; i < 40 && !(await D.tryEval(g.page, walking, false)); i++) {
    if (await D.tryEval(g.page, 'window.__game.idle', false)) await g.press('Space');
    await D.wait(300);
  }
  if (!(await D.tryEval(g.page, walking, false))) throw new Error('New game did not reach the map: ' + g.errors.join('; '));
  await g.ev(`const p = await (await fetch('data/story/P.json')).json(); for (const x of p.triggers || []) if (x.id.startsWith('tip-')) __game.actions.setFlag(x.id); __game.actions.setFlag('tip-keepsake'); return 1;`);
}

/** Put Rowan at map#spot (or {map, x, y}) and wait until the walk is idle there. */
export async function goTo(g, ref, settle = 1500) {
  const mark = g.errors.length;
  await g.ev(`__main.engine.walk.enter(${JSON.stringify(ref)}, __main.engine.map.current().id).catch((e) => console.error(e)); return 1;`);
  const map = typeof ref === 'string' ? ref.split('#')[0] : ref.map;
  if (!(await g.waitFor(`__main.engine.map.current().id === ${JSON.stringify(map)} && !__main.engine.fx.isBlack()`, 15000)))
    throw new Error('did not arrive at ' + JSON.stringify(ref) + ' (mode ' + (await D.tryEval(g.page, 'window.__game.mode', '?')) + ', map ' +
      (await D.tryEval(g.page, '__main.engine.map.current().id', '?')) + ')' + (g.errors.length > mark ? ': ' + g.errors.slice(mark).join('; ') : ''));
  await D.wait(settle);
  await backToWalk(g);   // a thought on arriving (a trigger) is read through
  await D.wait(300);
}

/** Close whatever is open (B) until the walk is on top. */
export async function backToWalk(g, max = 30) {
  for (let i = 0; i < max; i++) {
    if (await D.tryEval(g.page, 'window.__game.mode === "walk" && window.__game.idle && !window.__game.dialogueOpen', false)) return;
    // a foe in sight that came (they walk in the Catacombs): won at once, the fight is not what the tools look at
    if (await D.tryEval(g.page, 'window.__game.mode === "battle"', false)) { await D.tryEval(g.page, 'window.__game.actions.winBattle()'); await D.wait(800); }
    const talk = await D.tryEval(g.page, '!!window.__game.dialogueOpen || /^page:cover/.test(window.__game.mode || "")', false);   // a cover closes on A only
    await g.press(talk ? 'Space' : 'Escape'); await D.wait(400);
  }
  throw new Error('could not get back to the walk (mode ' + (await D.tryEval(g.page, 'window.__game.mode', '?')) + ')');
}
