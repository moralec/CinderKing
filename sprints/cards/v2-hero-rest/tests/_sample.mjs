// _sample.mjs (engine rework, Phase 1.1): the engine of this build folder run on the sample game (test/sample-game/), in headless
// Chromium, for the step tests of the "names out" cards. Not a step test (the pipeline runs only step-*.mjs). Run from the build folder.
// openSample() -> {ev, press, hold, wait, waitFor, idle, texts, errors, close}; ev() reaches window.__main.engine.
// The server serves the engine's code from the build folder, and data/ and assets/ from the sample game; of the build's own assets
// only the engine's own pictures (assets/fonts/, the four HUD icons), as the build tool will (design "What a game folder must hold").
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const SUITE = process.env.CINDER_TESTS || '/home/moralec/Work/CinderKing/tests';
const D = await import(pathToFileURL(path.join(SUITE, 'lib', 'driver.mjs')).href);
export const SAMPLE = path.resolve('test/sample-game');
const ENGINE_PICTURES = /^\/assets\/(fonts\/[^/]+|ui\/(pin|coin|heart|star)\.png)$/;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png',
  '.tmj': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
export const sampleJson = (rel) => JSON.parse(fs.readFileSync(path.join(SAMPLE, rel), 'utf8'));

function serve() {
  const root = process.cwd();
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split(/[?#]/)[0]);
    let f = null;
    if (/^\/(data|assets)\//.test(rel)) {
      const s = path.join(SAMPLE, rel);
      if (s.startsWith(SAMPLE) && fs.existsSync(s)) f = s;
      else if (ENGINE_PICTURES.test(rel)) f = path.join(root, rel);
    } else f = path.join(root, rel);
    if (!f || !f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r({ port: server.address().port,
    close: () => new Promise((q) => { server.closeAllConnections?.(); server.close(() => q()); }) })));
}

/** The sample game from its title through New game, until the hero walks (newGame: false stops on the title). */
export async function openSample({ width = 640, height = 480, newGame = true } = {}) {
  const server = await serve();
  const browser = await D.launch({ width, height });
  const url = `http://127.0.0.1:${server.port}/test/review/assets/game.html`;
  const page = await D.openPage(browser, url);
  const close = async () => { await D.close(browser).catch(() => {}); await server.close(); };
  const ok = await D.waitFor(page, '!!(window.__main && (window.__main.engine || window.__main.error))', 30000);
  const err = await D.tryEval(page, 'window.__main && window.__main.error', null);
  if (!ok || err) { await close(); throw new Error('the sample game did not start: ' + (err || page.errors.join('; '))); }
  const ev = (js) => D.evaluate(page, `(async () => { ${js} })()`);
  if (newGame) {
    const onTitle = await D.waitFor(page, 'window.__game && window.__game.mode === "title" && window.__game.idle', 15000);
    if (!onTitle) { await close(); throw new Error('the sample game did not open on the title: ' + page.errors.join('; ')); }
    const walking = 'window.__game.mode === "walk" && window.__game.idle';
    for (let i = 0; i < 30 && !(await D.tryEval(page, walking, false)); i++) {
      if (await D.tryEval(page, 'window.__game.idle', false)) await D.press(page, 'Space');
      await D.wait(300);
    }
    if (!(await D.tryEval(page, walking, false))) { await close(); throw new Error('New game did not reach the sample game\'s map: ' + page.errors.join('; ')); }
  }
  // the page loaded again (the store is kept): back on the title, ready
  const reload = async () => {
    await D.navigate(page, url);
    const up = await D.waitFor(page, '!!(window.__main && (window.__main.engine || window.__main.error)) && window.__game && window.__game.mode === "title" && window.__game.idle', 30000);
    if (!up) throw new Error('after a reload the sample game is not on its title: ' + (await D.tryEval(page, 'window.__main && window.__main.error', null) || page.errors.join('; ')));
    // the entries are drawn a moment after the title mode is up: wait for "New game"
    await D.waitFor(page, 'window.__main.engine.text.drawn().some((t) => t.text.includes(window.__main.engine.content.texts.title.new))', 5000);
    await D.wait(200);
  };
  return { D, page, errors: page.errors, close, ev, reload,
    press: (k, ms) => D.press(page, k, ms), wait: (ms) => D.wait(ms), waitFor: (expr, ms = 5000) => D.waitFor(page, expr, ms),
    keyDown: (k) => D.keyDown(page, k), keyUp: (k) => D.keyUp(page, k),
    texts: () => ev(`return __main.engine.text.drawn().map((t) => t.text);`),
    idle: (ms = 5000) => D.waitFor(page, 'window.__game && window.__game.idle', ms) };
}

/** A source file of the build with only its comments blanked: one pass finds comments and strings together, so that `//` inside a
 *  string is not taken for a comment (the boundary check's rule, tests/lift.mjs blankComments). Strings and names stay. */
export function codeOf(rel) {
  return fs.readFileSync(rel, 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g,
    (c) => (c[0] === '/' ? c.replace(/[^\n]/g, ' ') : c));
}
/** the lines of a file's code (comments blanked) that hold `rowan` in any case, inside a name or not: ['12: ...'] */
export function rowanIn(rel) {
  return codeOf(rel).split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /rowan/i.test(l)).map(([n, l]) => `${n}: ${l.trim().slice(0, 80)}`);
}

const ARROW = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
/** one arrow press on the map, then wait until the game is idle again: the hook's player {map, x, y, facing} after it */
export async function arrow(g, dir) {
  await g.press(ARROW[dir]); await g.wait(60);
  await g.waitFor('window.__game.idle && window.__game.mode === "walk"', 4000);
  return g.ev('return window.__game.player');
}
/** walk to the cell x, y of an open room by arrows: first along x, then along y (the sample hall has nothing in the way) */
export async function walkTo(g, x, y) {
  for (let i = 0; i < 40; i++) {
    const p = await g.ev('return window.__game.player');
    if (p.x === x && p.y === y) return p;
    await arrow(g, p.x < x ? 'right' : p.x > x ? 'left' : p.y < y ? 'down' : 'up');
  }
  return g.ev('return window.__game.player');
}
