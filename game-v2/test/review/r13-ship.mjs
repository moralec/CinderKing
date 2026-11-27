// Review 3: the shipped folder. Powerboat opens the game folder's index.html and cannot load modules, but game-v2/index.html is the
// module page ("Cannot use import statement outside a module" when Powerboat is pointed at game-v2/). `npm run ship` makes ship/,
// a plain folder whose index.html is the bundle page, with vendor/, assets/, data/ and dist/game.js beside it; it must boot from a
// plain static server rooted at ship/ asking for nothing outside it. Run: node test/review/r13-ship.mjs
import fs from 'node:fs'; import {execSync} from 'node:child_process';
import {harness} from './_lib.mjs'; import {D} from './_browser.mjs';
import {serve} from '/home/moralec/Work/CinderKing/tests/lib/harness.mjs';
const T = harness('review-r13-ship');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
T.must(pkg.scripts && pkg.scripts.ship, 'package.json has a ship script');
if (pkg.scripts && pkg.scripts.ship) {
  try { execSync('npm run ship --silent', {stdio: 'pipe', timeout: 30000}); } catch (e) { T.must(false, 'npm run ship failed: ' + String(e.stderr || e.message).slice(-300)); }
  const html = fs.existsSync('ship/index.html') ? fs.readFileSync('ship/index.html', 'utf8') : '';
  T.must(html && !/type=["']module["']/.test(html) && /CinderKing\.start\(\)/.test(html), 'ship/index.html is the bundle page (no module script)');
  for (const f of ['ship/vendor/phaser.min.js', 'ship/dist/game.js', 'ship/assets/fonts/press-start-8.png', 'ship/assets/fonts/press-start-8.json'])
    T.must(fs.existsSync(f), `${f} is in the shipped folder`);
  T.must(!fs.existsSync('ship/main.js') && !fs.existsSync('ship/plans') && !fs.existsSync('ship/node_modules'), 'no source, plans or node_modules shipped');
  const srv = await serve('ship'), b = await D.launch({width: 640, height: 480});
  try {
    const p = await D.openPage(b, srv.url, {width: 640, height: 480});
    const ready = await D.waitFor(p, 'window.__game && window.__game.ready === true', 15000);
    // since card v2-m4-a (D37) the game opens on the title; A (and A through the Prologue's cover) reaches the map
    const t = ready && await D.waitFor(p, 'window.__game.mode === "title" && window.__game.idle', 15000);
    T.must(t, `ship/ boots from a plain static server to the title (mode ${ready ? await D.evaluate(p, '__game.mode') : null}; errors ${p.errors.slice(0, 2).join(' | ')})`);
    for (let i = 0; t && i < 30 && !(await D.tryEval(p, '__game.mode === "walk" && __game.idle', false)); i++) {
      if (await D.tryEval(p, '__game.idle', false)) await D.press(p, 'Space');
      await D.wait(300);
    }
    const g = ready ? await D.evaluate(p, `({mode: __game.mode, scale: __game.screen.scale})`) : null;
    T.must(g && g.mode === 'walk' && g.scale === 2, `and New game reaches the walking mode at 2x (got ${JSON.stringify(g)}; errors ${p.errors.slice(0, 2).join(' | ')})`);
    T.must(p.errors.length === 0, `no page errors (${p.errors.slice(0, 2).join(' | ')})`);
  } finally { await D.close(b); await srv.close(); }
}
T.end();
