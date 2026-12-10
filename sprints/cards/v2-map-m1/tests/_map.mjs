// _map.mjs (card V2M1, the map on X): helpers for the step tests. Not a step test (the pipeline runs only step-*.mjs). Run from the
// build folder. openGame(dir) runs the engine of this build folder on a game folder (its data/ and assets/; the engine's own pictures
// from the build), in headless Chromium, as plans/v2-save-key/tests/_sample.mjs does for the sample game; openGame(null) runs the
// build's own game (data/ and assets/ of the build folder). worldGame() makes a copy of the sample game with a two-cell world.
// The driver has no C key: it is added here (KeyC is the map on the keyboard, config.js).
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const SUITE = process.env.CINDER_TESTS || '/home/moralec/Work/CinderKing/tests';
export const D = await import(pathToFileURL(path.join(SUITE, 'lib', 'driver.mjs')).href);
D.KEYS.C = { key: 'c', code: 'KeyC', keyCode: 67, text: 'c' };
D.KEYS.X = { key: 'x', code: 'KeyX', keyCode: 88, text: 'x' };
const HERE = path.dirname(new URL(import.meta.url).pathname);
const ENGINE_PICTURES = /^\/assets\/(fonts\/[^/]+|ui\/(pin|coin|heart|star)\.png)$/;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png',
  '.tmj': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };

function serve(game) {
  const root = process.cwd();
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split(/[?#]/)[0]);
    let f = null;
    if (game && /^\/(data|assets)\//.test(rel)) {
      const s = path.join(game, rel);
      if (s.startsWith(game) && fs.existsSync(s)) f = s;
      else if (ENGINE_PICTURES.test(rel)) f = path.join(root, rel);
    } else f = path.join(root, rel);
    if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r({ port: server.address().port,
    close: () => new Promise((q) => { server.closeAllConnections?.(); server.close(() => q()); }) })));
}

/** The engine on a game folder (null: the build's own), through New game until the hero walks (newGame: false: up to the start;
 *  startError: true resolves with {error} when the start fails, for a test that a broken file stops it). */
export async function openGame(dir, { width = 640, height = 480, newGame = true, startError = false } = {}) {
  const server = await serve(dir ? path.resolve(dir) : null);
  const browser = await D.launch({ width, height });
  const page = await D.openPage(browser, `http://127.0.0.1:${server.port}/test/review/assets/game.html`);
  const close = async () => { await D.close(browser).catch(() => {}); await server.close(); };
  const ok = await D.waitFor(page, '!!(window.__main && (window.__main.engine || window.__main.error))', 30000);
  const err = await D.tryEval(page, 'window.__main && String(window.__main.error || "")', '');
  if (startError) { await close(); return { error: ok ? err : 'no start: ' + page.errors.join('; ') }; }
  if (!ok || err) { await close(); throw new Error('the game did not start: ' + (err || page.errors.join('; '))); }
  const ev = (js) => D.evaluate(page, `(async () => { ${js} })()`);
  if (newGame) {
    if (!(await D.waitFor(page, 'window.__game && window.__game.mode === "title" && window.__game.idle', 15000))) { await close(); throw new Error('no title: ' + page.errors.join('; ')); }
    const walking = 'window.__game.mode === "walk" && window.__game.idle';
    for (let i = 0; i < 30 && !(await D.tryEval(page, walking, false)); i++) {
      if (await D.tryEval(page, 'window.__game.idle', false)) await D.press(page, 'Space');
      await D.wait(300);
    }
    if (!(await D.tryEval(page, walking, false))) { await close(); throw new Error('New game did not reach the map: ' + page.errors.join('; ')); }
    // CinderKing's tips said (as test/review/_game.mjs does), so no tip opens over a test
    await ev(`for (const p of __main.engine.content.game.packs || []) { const j = await (await fetch(p.file)).json();
      for (const x of j.triggers || []) if (String(x.id).startsWith('tip-')) window.__game.actions.setFlag(x.id); }
      window.__game.actions.setFlag('tip-keepsake'); return 1`);
  }
  return { D, page, errors: page.errors, close, ev,
    press: (k, ms) => D.press(page, k, ms), wait: (ms) => D.wait(ms), waitFor: (expr, ms = 5000) => D.waitFor(page, expr, ms),
    shot: (file) => D.screenshot(page, file),
    idle: (ms = 5000) => D.waitFor(page, 'window.__game && window.__game.idle', ms) };
}

/** A two-cell world for the sample game (the shore: sample-yard, its hall at the door, the lamp room as itself; an empty headland). */
export const SAMPLE_WORLD = { world: 1, name: 'The Sample Coast', grid: [2, 1], picture: 'assets/world/coast.png', grey: 'assets/world/coast-grey.png',
  cell: [50, 34], areas: { 'the-shore': { at: [0, 0], name: 'The Shore', map: 'sample-yard', rooms: { 'sample-hall': 'door', 'sample-lamp': 'self' } },
    'the-headland': { at: [1, 0], name: 'The Headland' } } };
export const WORLDMAP_LOOK = { veil: '#0c1420', title: [160, 10], title_ink: '#f8f8e8',
  area: { box: [8, 26, 304, 192], mark_ink: '#f8d048', mark: 4, blink: 0.5, edge_ink: '#f8f8e8', edge_back: '#0c1420' },
  world: { at: [110, 100], frame_ink: '#f8d048', cursor_ink: '#f8f8e8', name: [160, 228], name_ink: '#f8f8e8' } };

/** A temporary copy of the build's sample game (test/sample-game) with files.world, the world (`world`, or SAMPLE_WORLD), its two
 *  pictures (this card's assets/world/) and layouts.worldmap (look: false leaves it out). Returns the folder. */
export function worldGame({ world = SAMPLE_WORLD, look = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v2m1-'));
  fs.cpSync(path.resolve('test/sample-game'), dir, { recursive: true });
  fs.mkdirSync(path.join(dir, 'assets/world'), { recursive: true });
  for (const f of ['coast.png', 'coast-grey.png']) fs.copyFileSync(path.join(HERE, '..', 'assets', 'world', f), path.join(dir, 'assets/world', f));
  fs.writeFileSync(path.join(dir, 'data/world.json'), JSON.stringify(world, null, 1));
  const g = JSON.parse(fs.readFileSync(path.join(dir, 'data/game.json'), 'utf8')); g.files.world = 'data/world.json';
  fs.writeFileSync(path.join(dir, 'data/game.json'), JSON.stringify(g, null, 1));
  const L = JSON.parse(fs.readFileSync(path.join(dir, 'data/layouts.json'), 'utf8'));
  if (look) L.worldmap = WORLDMAP_LOOK; else delete L.worldmap;
  fs.writeFileSync(path.join(dir, 'data/layouts.json'), JSON.stringify(L, null, 1));
  return dir;
}
