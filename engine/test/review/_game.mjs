// Review 5 (talk): the real game (main.js start() on the engine's own data) in headless Chromium, through the suite's harness and driver.
// openReal() -> {ev, press, wait, waitFor, texts, errors, close}; ev() reaches window.__main.engine. Run from the build folder.
import path from 'node:path'; import {pathToFileURL} from 'node:url';
const SUITE = process.env.CINDER_TESTS || '/home/moralec/Work/CinderKing/tests';
const D = await import(pathToFileURL(path.join(SUITE, 'lib', 'driver.mjs')).href);
const H = await import(pathToFileURL(path.join(SUITE, 'lib', 'harness.mjs')).href);
// preload: a script run before the page's own (r105: a finger as the main pointer).
export async function openReal({ width = 640, height = 480, newGame = true, tips = false, preload = null } = {}) {
  const server = await H.serve(process.cwd());
  const browser = await D.launch({ width, height });
  const page = await D.openPage(browser, `http://127.0.0.1:${server.port}/test/review/assets/game.html`, { preload });
  const close = async () => { await D.close(browser).catch(() => {}); await server.close(); };
  const ok = await D.waitFor(page, '!!(window.__main && (window.__main.engine || window.__main.error))', 30000);
  const err = await D.tryEval(page, 'window.__main && window.__main.error', null);
  if (!ok || err) { await close(); throw new Error('the game did not start: ' + (err || page.errors.join('; '))); }
  const ev = (js) => D.evaluate(page, `(async () => { ${js} })()`);
  // Since card v2-m4-a (D37) start() resolves at the title, the first mode. The review tests play from New game, as a player does:
  // A on the title, then A through the start script's line and the Prologue's cover, until Rowan walks in Brindlemere.
  if (newGame) {
    const onTitle = await D.waitFor(page, 'window.__game && window.__game.mode === "title" && window.__game.idle', 15000);
    if (!onTitle) { await close(); throw new Error('the game did not open on the title: ' + page.errors.join('; ')); }
    const walking = 'window.__game.mode === "walk" && window.__game.idle';
    for (let i = 0; i < 30 && !(await D.tryEval(page, walking, false)); i++) {
      if (await D.tryEval(page, 'window.__game.idle', false)) await D.press(page, 'Space');
      await D.wait(300);
    }
    if (!(await D.tryEval(page, walking, false))) { await close(); throw new Error('New game did not reach the map: ' + page.errors.join('; ')); }
    // Rowan's tips (story/drafts/TIPS.md, 28 Nov): a review that is not about them starts with them all said (tips: true keeps them)
    if (!tips) await D.evaluate(page, `(async () => { const p = await (await fetch('data/story/P.json')).json(); for (const x of p.triggers || []) if (x.id.startsWith('tip-')) window.__game.actions.setFlag(x.id); window.__game.actions.setFlag('tip-keepsake'); return true; })()`);
  }
  return { D, page, errors: page.errors, close, ev,
    press: (k) => D.press(page, k), wait: (ms) => D.wait(ms), waitFor: (expr, ms = 5000) => D.waitFor(page, expr, ms),
    texts: () => ev(`return __main.engine.text.drawn().map((t) => t.text);`),
    idle: (ms = 5000) => D.waitFor(page, 'window.__game && window.__game.idle', ms) };
}
