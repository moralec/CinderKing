// step 494 (the bundle: package.json, index-bundle.html): node plans/v2-base-b/tests/step-494.mjs   (in the build folder; exit 0 = pass; under 60 s)
import path from 'node:path'; import fs from 'node:fs'; import { execSync } from 'node:child_process';
const STEP = 'step-494';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of ['package.json', 'index-bundle.html', 'main.js', 'index.html']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const J = (x) => JSON.stringify(x);
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 58 s`); process.exit(1); }, 58000);
let pkg = {};
try { pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')); } catch (e) { must(false, 'package.json is not valid JSON: ' + e.message); }
must(pkg.private === true && pkg.type === 'module', 'package.json: "private": true and "type": "module"');
must(pkg.devDependencies && pkg.devDependencies.esbuild === '0.28.2', `package.json: esbuild 0.28.2 (exactly) in devDependencies (got ${J(pkg.devDependencies)})`);
must(!pkg.dependencies || Object.keys(pkg.dependencies).length === 0, 'package.json: no dependencies (nothing of the build tool is in the game)');
const cmd = (pkg.scripts && pkg.scripts.bundle) || '';
must(/^esbuild main\.js /.test(cmd) && /--bundle/.test(cmd) && /--format=iife/.test(cmd) && /--global-name=CinderKing/.test(cmd) && /--outfile=dist\/game\.js/.test(cmd), `scripts.bundle is "esbuild main.js --bundle --format=iife --global-name=CinderKing --outfile=dist/game.js" (got ${J(cmd)})`);
const gi = fs.existsSync('.gitignore') ? fs.readFileSync('.gitignore', 'utf8') : '';
must(/^node_modules\/?$/m.test(gi), '.gitignore has the line node_modules/');
const html = fs.readFileSync('index-bundle.html', 'utf8');
must(/<script[^>]+src=["']vendor\/phaser\.min\.js["']/.test(html) && /<script[^>]+src=["']dist\/game\.js["']/.test(html), 'index-bundle.html loads vendor/phaser.min.js, then dist/game.js, with plain script tags');
must(!/type=["']module["']/.test(html) && !/main\.js/.test(html), 'index-bundle.html has no module script and never names main.js (Powerboat cannot load modules)');
must(/CinderKing\.start\(\)/.test(html), 'index-bundle.html calls CinderKing.start()');
const run = (c, t) => { try { execSync(c, { stdio: 'pipe', timeout: t }); return ''; } catch (e) { return String((e.stderr || '') + (e.stdout || '') || e.message).slice(-400); } };
if (!fs.existsSync('node_modules/.bin/esbuild')) { const r = run('npm install --no-audit --no-fund --offline', 30000); if (r) must(false, 'npm install --offline failed: ' + r); }
fs.rmSync('dist/game.js', { force: true });
const out = run('npm run bundle --silent', 20000);
must(!out && fs.existsSync('dist/game.js'), `npm run bundle makes dist/game.js (${out || 'no file'})`);
if (fs.existsSync('dist/game.js')) {
  const b = fs.readFileSync('dist/game.js', 'utf8');
  must(!/^\s*(import|export)\s/m.test(b), 'dist/game.js has no import or export left (one plain script)');
  const { start, D } = await import('./browser.mjs');
  const ctx = await start();
  try {
    const p = await D.openPage(ctx.browser, ctx.base + 'index-bundle.html', { width: 640, height: 480 });
    const ready = await D.waitFor(p, 'window.__game && window.__game.ready === true', 15000);
    must(!!ready, `the bundle boots: window.__game.ready becomes true (errors: ${p.errors.slice(0, 3).join(' | ') || 'none'})`);
    if (ready) {
      const g = await D.evaluate(p, `({ mode: __game.mode, idle: __game.idle, screen: __game.screen })`);
      must(g.mode === 'walk' && g.idle === true && g.screen.scale === 2, `the bundle boots to the walking mode at 2x (got ${J(g)})`);
      const req = p.requests.map(u => u.replace(ctx.base, ''));
      must(!req.some(u => /\.js$/.test(u) && !['vendor/phaser.min.js', 'dist/game.js'].includes(u)), `the bundle page asks for no script but Phaser and dist/game.js (requests: ${J(req.filter(u => u.endsWith('.js')))})`);
      must(p.errors.length === 0, `no errors on the bundle page (got ${p.errors.slice(0, 3).join(' | ')})`);
    }
  } catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
  finally { await ctx.close(); }
}
clearTimeout(watchdog);
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
