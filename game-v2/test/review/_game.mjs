// Review 5 (talk): the real game (main.js start() on game-v2's own data) in headless Chromium, through the suite's harness and driver.
// openReal() -> {ev, press, wait, waitFor, texts, errors, close}; ev() reaches window.__main.engine. Run from the build folder.
import path from 'node:path'; import {pathToFileURL} from 'node:url';
const SUITE = process.env.CINDER_TESTS || '/home/moralec/Work/CinderKing/tests';
const D = await import(pathToFileURL(path.join(SUITE, 'lib', 'driver.mjs')).href);
const H = await import(pathToFileURL(path.join(SUITE, 'lib', 'harness.mjs')).href);
export async function openReal({ width = 640, height = 480 } = {}) {
  const server = await H.serve(process.cwd());
  const browser = await D.launch({ width, height });
  const page = await D.openPage(browser, `http://127.0.0.1:${server.port}/test/review/assets/game.html`);
  const close = async () => { await D.close(browser).catch(() => {}); await server.close(); };
  const ok = await D.waitFor(page, '!!(window.__main && (window.__main.engine || window.__main.error))', 30000);
  const err = await D.tryEval(page, 'window.__main && window.__main.error', null);
  if (!ok || err) { await close(); throw new Error('the game did not start: ' + (err || page.errors.join('; '))); }
  const ev = (js) => D.evaluate(page, `(async () => { ${js} })()`);
  return { D, page, errors: page.errors, close, ev,
    press: (k) => D.press(page, k), wait: (ms) => D.wait(ms), waitFor: (expr, ms = 5000) => D.waitFor(page, expr, ms),
    texts: () => ev(`return __main.engine.text.drawn().map((t) => t.text);`),
    idle: (ms = 5000) => D.waitFor(page, 'window.__game && window.__game.idle', ms) };
}
