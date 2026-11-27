// browser.mjs - opens the card's test stage (assets/stage.html) in headless Chromium through the suite's own harness and driver
// (lib/harness.mjs serve, lib/driver.mjs launch/openPage/evaluate/press/screenshot). The stage boots the real drawing layer of the
// build folder (config.js, gfx/screen.js, gfx/text.js, gfx/draw.js, input.js; pages D31-D38) on the card's little game tree
// (assets/game/) and exposes window.__stage = {ready, engine, use(rel), lines, fades, overlays}. Used by the step tests; never by game code.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pathToFileURL, fileURLToPath } from 'node:url';

const SELF = path.dirname(fileURLToPath(import.meta.url));
const CARD = path.basename(path.dirname(SELF));
function findSuite() {
  const c = [];
  if (process.env.CINDER_TESTS) c.push(process.env.CINDER_TESTS);
  for (const from of [SELF, process.cwd()]) for (let d = from, i = 0; i < 12; i++, d = path.dirname(d)) c.push(path.join(d, 'projects', 'cinder-king', 'tests'), path.join(d, 'tests'));
  c.push('/home/moralec/Work/localAI/projects/cinder-king/tests', '/home/moralec/Work/CinderKing/tests');
  return c.find((d) => fs.existsSync(path.join(d, 'lib', 'driver.mjs')) && fs.existsSync(path.join(d, 'lib', 'harness.mjs'))) || null;
}

// PNG (8-bit grey, RGB, RGBA or palette; not interlaced) -> {w, h, at(x, y) -> [r, g, b, a]}
export function decodePng(buf) {
  let p = 8, w = 0, h = 0, ct = 0, depth = 0, pal = null, trns = null; const idat = [];
  while (p < buf.length) { const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; ct = d[9]; } else if (type === 'PLTE') pal = d; else if (type === 'tRNS') trns = d; else if (type === 'IDAT') idat.push(d);
    p += 12 + len; }
  if (depth !== 8) throw new Error(`PNG depth ${depth} not read here`);
  const bpp = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct], raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) { const a = i >= bpp ? px[y * stride + i - bpp] : 0, b = y ? px[(y - 1) * stride + i] : 0, c = i >= bpp && y ? px[(y - 1) * stride + i - bpp] : 0;
      const pr = a + b - c, pa = Math.abs(pr - a), pb = Math.abs(pr - b), pc = Math.abs(pr - c);
      px[y * stride + i] = (row[i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255; } }
  const at = (x, y) => { const o = y * stride + x * bpp;
    if (ct === 6) return [px[o], px[o + 1], px[o + 2], px[o + 3]]; if (ct === 2) return [px[o], px[o + 1], px[o + 2], 255];
    if (ct === 3) { const i = px[o]; return [pal[i * 3], pal[i * 3 + 1], pal[i * 3 + 2], trns && i < trns.length ? trns[i] : 255]; }
    if (ct === 4) return [px[o], px[o], px[o], px[o + 1]]; return [px[o], px[o], px[o], 255]; };
  return { w, h, at };
}
export const readPng = (file) => decodePng(fs.readFileSync(file));
export const near = (a, b, tol) => Math.abs(a[0] - b[0]) <= tol && Math.abs(a[1] - b[1]) <= tol && Math.abs(a[2] - b[2]) <= tol;

// Open the stage at 640 x 480 (the 320 x 240 screen shown at 2x). Returns {ev, press, wait, waitFor, shot, errors, close}.
export async function openStage({ width = 640, height = 480 } = {}) {
  const suite = findSuite();
  if (!suite) throw new Error('the suite (tests/lib/driver.mjs and harness.mjs) was not found; set CINDER_TESTS');
  const D = await import(pathToFileURL(path.join(suite, 'lib', 'driver.mjs')).href);
  const H = await import(pathToFileURL(path.join(suite, 'lib', 'harness.mjs')).href);
  for (const f of ['config.js', 'gfx/screen.js', 'gfx/text.js', 'gfx/draw.js', 'input.js', 'vendor/phaser.min.js'])
    if (!fs.existsSync(path.resolve(process.cwd(), f))) throw new Error(`the stage needs ${f} in the build folder (the base files, card v2-base-a)`);
  const server = await H.serve(process.cwd());
  const browser = await D.launch({ width, height });
  const page = await D.openPage(browser, `http://127.0.0.1:${server.port}/plans/${CARD}/assets/stage.html`);
  const close = async () => { await D.close(browser).catch(() => {}); await server.close(); };
  const ok = await D.waitFor(page, 'window.__stage && (window.__stage.ready || window.__stage.error)', 20000);
  const err = await D.tryEval(page, 'window.__stage && window.__stage.error', null);
  if (!ok || err) { const e = err || page.errors.join('; ') || 'window.__stage.ready never became true'; await close(); throw new Error('the stage did not start: ' + e); }
  return { D, page, errors: page.errors, close,
    ev: (js) => D.evaluate(page, `(async () => { ${js} })()`),
    press: (k) => D.press(page, k),
    wait: (ms) => D.wait(ms),
    waitFor: (expr, ms = 5000) => D.waitFor(page, expr, ms),
    // the screen as a picture of 320 x 240 (one pixel of the game read from the middle of its 2 x 2 block)
    async shot() { const p = decodePng(await D.screenshot(page)); const s = Math.floor(Math.min(p.w / 320, p.h / 240)), ox = (p.w - 320 * s) >> 1, oy = (p.h - 240 * s) >> 1;
      return { w: 320, h: 240, at: (x, y) => p.at(ox + x * s + (s >> 1), oy + y * s + (s >> 1)) }; } };
}

// ---- added for card v2-m4-a: the real game page (index.html and main.js of the build folder) on the card's game tree ----
// A temporary folder is made that holds links to every file of the build folder, but `data/` and `assets/` are the card's game tree
// (assets/game/) and the pages named in `standIns` are replaced by the card's stand-ins (assets/standins/pages/<name>.js), so main.js
// can be tested before the real pages of other cards are judged. Returns {ev, press, wait, waitFor, errors, close}.
export async function openGame({ width = 640, height = 480, standIns = [] } = {}) {
  const suite = findSuite();
  if (!suite) throw new Error('the suite (tests/lib/driver.mjs and harness.mjs) was not found; set CINDER_TESTS');
  const D = await import(pathToFileURL(path.join(suite, 'lib', 'driver.mjs')).href);
  const H = await import(pathToFileURL(path.join(suite, 'lib', 'harness.mjs')).href);
  const os = await import('node:os');
  const build = process.cwd(), card = path.dirname(SELF), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v2ma-'));
  for (const f of fs.readdirSync(build)) if (!['data', 'assets', 'plans', 'pages', 'node_modules', '.git'].includes(f)) fs.symlinkSync(path.join(build, f), path.join(tmp, f));
  fs.symlinkSync(path.join(card, 'assets', 'game', 'data'), path.join(tmp, 'data'));
  fs.symlinkSync(path.join(card, 'assets', 'game', 'assets'), path.join(tmp, 'assets'));
  fs.mkdirSync(path.join(tmp, 'pages'));
  if (fs.existsSync(path.join(build, 'pages'))) for (const f of fs.readdirSync(path.join(build, 'pages'))) if (!standIns.includes(f.replace(/\.js$/, ''))) fs.symlinkSync(path.join(build, 'pages', f), path.join(tmp, 'pages', f));
  for (const n of standIns) fs.copyFileSync(path.join(card, 'assets', 'standins', 'pages', n + '.js'), path.join(tmp, 'pages', n + '.js'));
  const server = await H.serve(tmp);
  const browser = await D.launch({ width, height });
  const page = await D.openPage(browser, `http://127.0.0.1:${server.port}/index.html`);
  const close = async () => { await D.close(browser).catch(() => {}); await server.close(); fs.rmSync(tmp, { recursive: true, force: true }); };
  return { D, page, errors: page.errors, close,
    ev: (js) => D.evaluate(page, `(async () => { ${js} })()`),
    press: (k) => D.press(page, k), wait: (ms) => D.wait(ms), waitFor: (expr, ms = 5000) => D.waitFor(page, expr, ms) };
}
