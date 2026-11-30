// step 493 (main.js part 1, index.html): node plans/v2-base-b/tests/step-493.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-493', FILE = 'main.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'index.html', 'hook.js', 'input.js', 'gfx/fx.js', 'gfx/draw.js', 'gfx/text.js', 'gfx/screen.js', 'config.js']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
const J = (x) => JSON.stringify(x);
try {
  const p = await D.openPage(ctx.browser, ctx.base + 'index.html', { width: 1280, height: 960 });
  const ready = await D.waitFor(p, 'window.__game && window.__game.ready === true', 15000);
  must(!!ready, `window.__game.ready becomes true within 15 s (errors: ${p.errors.slice(0, 3).join(' | ') || 'none'})`);
  if (ready) {
    const g = await D.evaluate(p, `(() => { const g = window.__game; return { mode: g.mode, idle: g.idle, screen: g.screen, drawn: g.drawn(), canvases: document.querySelectorAll('canvas').length }; })()`);
    must(g.mode === 'walk', `the game boots to the walking mode: mode is 'walk' (got ${J(g.mode)})`);
    must(g.idle === true, 'idle is true at rest');
    must(J(g.screen) === J({w: 320, h: 240, scale: 4}), `screen is {w: 320, h: 240, scale: 4} at a 1280x960 window (got ${J(g.screen)})`);
    must(Array.isArray(g.drawn) && g.drawn.length === 0, `nothing is drawn yet: drawn() is [] (got ${J(g.drawn)})`);
    must(g.canvases === 1, `one canvas (got ${g.canvases})`);
    for (const k of ['ArrowUp', 'Space', 'Escape', 'Enter']) await D.press(p, k, 40);
    await D.wait(200);
    const g2 = await D.evaluate(p, `({ mode: __game.mode, idle: __game.idle })`);
    must(g2.mode === 'walk' && g2.idle === true, `keys reach the empty walking mode and change nothing (got ${J(g2)})`);
    const req = p.requests.map(u => u.replace(ctx.base, ''));
    must(req.includes('vendor/phaser.min.js') && req.includes('main.js'), `index.html loads vendor/phaser.min.js and the main.js module (requests: ${J(req.slice(0, 12))})`);
    must(req.includes('assets/fonts/press-start-8.png'), 'the bitmap font is loaded at boot');
    must(p.errors.length === 0, `no errors on the page (got ${p.errors.slice(0, 3).join(' | ')})`);
  }
  const p2 = await D.openPage(ctx.browser, ctx.base + 'index.html', { width: 1000, height: 700 });
  const r2 = await D.waitFor(p2, 'window.__game && window.__game.ready === true && window.__game.screen.scale', 15000);
  must(r2 === 2, `at a 1000x700 window the game shows at 2x (got ${J(r2)})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\bPhaser\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must not use Phaser (engine rule 6: only gfx/, input.js, audio.js)`); }
if (/__game/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must not touch window.__game itself (installHook does)`); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must not write a screen number (engine rule D0)`); }
const allowed = ['./config.js', './core/clock.js', './gfx/screen.js', './gfx/text.js', './gfx/draw.js', './gfx/fx.js', './input.js', './hook.js'];
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (!allowed.includes(m[1])) { failed++; console.log(`FAIL ${STEP}: ${FILE} may import only ${allowed.join(', ')} (found ${m[1]})`); }
if (!/export\s+(async\s+)?function\s+start\b|export\s+(const|let)\s+start\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must export start()`); }
const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
if (!/<script[^>]+src=["']vendor\/phaser\.min\.js["']/.test(html) || !/type=["']module["']/.test(html)) { failed++; console.log(`FAIL ${STEP}: index.html loads vendor/phaser.min.js with a plain script tag, then a module script`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
