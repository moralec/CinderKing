// Review 62 (engine audit A3, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the ship build is minified
// (504 KB -> about 264 KB measured by the audit), with no source map, and still plays: the shipped folder boots to the title and New
// game reaches the walk. `--no-minify` keeps a readable bundle. `--web` puts the game folder's web/index.html (the test site's page:
// noindex, the #boot loading screen) in as index.html, so a Netlify deploy needs no hand copy; without it index.html stays the bundle
// page the handheld runs (Powerboat, rg40xxv).
// Run from anywhere: node engine/test/review/r62-ship-minified.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = await import(pathToFileURL(path.join(ROOT, 'tests/lib/driver.mjs')).href);
const { serve } = await import(pathToFileURL(path.join(ROOT, 'tests/lib/harness.mjs')).href);
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r62-'));
const build = (name, ...extra) => { const out = path.join(tmp, name);
  execFileSync('node', [path.join(ROOT, 'engine/build.mjs'), '--content', path.join(ROOT, 'cinderking'), '--out', out, ...extra], { stdio: 'pipe' }); return out; };
const files = (d) => { const r = []; const w = (x) => { for (const e of fs.readdirSync(x, { withFileTypes: true })) { const f = path.join(x, e.name); e.isDirectory() ? w(f) : r.push(path.relative(d, f)); } }; w(d); return r; };
try {
  const ship = build('ship'), plain = build('plain', '--no-minify'), web = build('web', '--web');
  const js = fs.readFileSync(path.join(ship, 'dist/game.js'), 'utf8'), js0 = fs.readFileSync(path.join(plain, 'dist/game.js'), 'utf8');
  must(js.length < js0.length * 0.7, `the ship bundle is minified (${Math.round(js.length / 1024)} KB against ${Math.round(js0.length / 1024)} KB unminified)`);
  must(js0.split('\n').length > 5000, 'the --no-minify bundle is readable (' + js0.split('\n').length + ' lines)');
  must(!/sourceMappingURL/.test(js) && !files(ship).some((f) => f.endsWith('.map')), 'no source map is shipped');
  const page = fs.readFileSync(path.join(ship, 'index.html'), 'utf8');
  must(/Game\.start\(\)/.test(page) && !/id=["']boot["']/.test(page), 'without --web, index.html is the bundle page (the handheld\'s)');
  const site = fs.readFileSync(path.join(web, 'index.html'), 'utf8');
  must(site === fs.readFileSync(path.join(ROOT, 'cinderking/web/index.html'), 'utf8'), 'with --web, index.html is cinderking/web/index.html');
  must(!files(web).includes('web/index.html') && !files(ship).some((f) => f.startsWith('web/')), 'web/ itself is not shipped');
  // the minified build plays: title, then New game to the walk
  const srv = await serve(ship), b = await D.launch({ width: 640, height: 480 });
  try {
    const p = await D.openPage(b, srv.url, { width: 640, height: 480 });
    const t = await D.waitFor(p, 'window.__game && window.__game.mode === "title" && window.__game.idle', 20000);
    must(t, 'the minified build reaches the title (' + p.errors.slice(0, 2).join(' | ') + ')');
    for (let i = 0; t && i < 30 && !(await D.tryEval(p, '__game.mode === "walk" && __game.idle', false)); i++) {
      if (await D.tryEval(p, '__game.idle', false)) await D.press(p, 'Space');
      await D.wait(300);
    }
    must(await D.tryEval(p, '__game.mode === "walk"', false), 'New game reaches the walk in the minified build');
    must(p.errors.length === 0, 'no page errors: ' + p.errors.join(' | '));
  } finally { await D.close(b); await srv.close(); }
  // the site's page boots the same bundle (its #boot screen waits for a first key, then the title)
  const srv2 = await serve(web), b2 = await D.launch({ width: 640, height: 480 });
  try {
    const p = await D.openPage(b2, srv2.url, { width: 640, height: 480 });
    for (let i = 0; i < 20 && !(await D.tryEval(p, 'window.__game && window.__game.mode === "title"', false)); i++) { await D.wait(500); await D.press(p, 'Space'); }
    must(await D.tryEval(p, 'window.__game && window.__game.mode === "title"', false), 'the site\'s page reaches the title (' + p.errors.slice(0, 2).join(' | ') + ')');
    must(p.errors.length === 0, 'no page errors on the site\'s page: ' + p.errors.join(' | '));
  } finally { await D.close(b2); await srv2.close(); }
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
console.log(ok ? 'PASS r62-ship-minified' : 'FAIL r62-ship-minified');
process.exit(ok ? 0 : 1);
