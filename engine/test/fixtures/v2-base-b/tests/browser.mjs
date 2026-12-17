// browser.mjs - what the drawing steps' tests share (card v2-base-a). Not a step; do not edit.
// Serves the build folder (process.cwd()) with the suite's harness, opens pages in headless Chromium with the suite's driver,
// and reads the canvas pixels from a screenshot.
import zlib from 'node:zlib';
import { serve } from '/home/moralec/Work/CinderKing/tests/lib/harness.mjs';
import * as D from '/home/moralec/Work/CinderKing/tests/lib/driver.mjs';
export { D };

/** start: { base (url of the build folder, ending in /), browser, close() } */
export async function start({ width = 1280, height = 960 } = {}) {
  const srv = await serve(process.cwd());
  const base = srv.url.replace(/index\.html$/, '');
  const browser = await D.launch({ width, height });
  return { base, browser, close: async () => { try { await D.close(browser); } catch {} try { await srv.close(); } catch {} } };
}

/** open the card's test page (test/fixtures/v2-base-b/assets/page.html?use=...) and wait until it has booted (or failed) */
export async function fixture(ctx, query = '', { width = 1280, height = 960 } = {}) {
  const page = await D.openPage(ctx.browser, `${ctx.base}test/fixtures/v2-base-b/assets/page.html?${query}`, { width, height });
  const ok = await D.waitFor(page, 'window.__t && (window.__t.ok || window.__t.error)', 15000);
  const err = await D.tryEval(page, 'window.__t && window.__t.error', null);
  return { page, ok: !!ok && !err, error: err || (ok ? null : 'the test page did not finish booting in 15 s (errors: ' + page.errors.slice(0, 3).join(' | ') + ')') };
}

/** wait for n more frames of the page's screen */
export const frames = (page, n = 3) => D.evaluate(page, `new Promise(r => { const f0 = __t.frames(); const w = () => __t.frames() >= f0 + ${n} ? r(true) : requestAnimationFrame(w); w(); })`);

function decodePng(buf) {   // 8-bit RGB/RGBA, non-interlaced (Chromium screenshots)
  let q = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (q < buf.length) { const len = buf.readUInt32BE(q), type = buf.toString('ascii', q + 4, q + 8), data = buf.subarray(q + 8, q + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; } else if (type === 'IDAT') idat.push(data); else if (type === 'IEND') break;
    q += 12 + len; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), o = y * stride;
    for (let x = 0; x < stride; x++) { const a = x >= bpp ? px[o + x - bpp] : 0, c2 = y ? px[o - stride + x] : 0, c = x >= bpp && y ? px[o - stride + x - bpp] : 0; let v = src[x];
      if (f === 1) v += a; else if (f === 2) v += c2; else if (f === 3) v += (a + c2) >> 1;
      else if (f === 4) { const pa = Math.abs(c2 - c), pb = Math.abs(a - c), pc = Math.abs(a + c2 - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? c2 : c; }
      px[o + x] = v & 255; } }
  return { w, h, bpp, px };
}

/** a picture of the game's 320x240 screen as it is now: at(x, y) -> [r, g, b] of the game pixel x, y (read at the middle of its scaled square) */
export async function grab(page) {
  const r = await D.evaluate(page, `(() => { const c = document.querySelector('canvas'), b = c.getBoundingClientRect(); return { left: b.left, top: b.top, cw: c.width, s: b.width / c.width }; })()`);
  const img = decodePng(await D.screenshot(page));
  const at = (x, y) => { const sx = Math.floor(r.left + (x + 0.5) * r.s), sy = Math.floor(r.top + (y + 0.5) * r.s);
    if (sx < 0 || sy < 0 || sx >= img.w || sy >= img.h) return [0, 0, 0];
    const k = sy * img.w * img.bpp + sx * img.bpp; return [img.px[k], img.px[k + 1], img.px[k + 2]]; };
  return { at, scale: r.s };
}
export const near = (c, rgb, tol = 40) => Math.abs(c[0] - rgb[0]) <= tol && Math.abs(c[1] - rgb[1]) <= tol && Math.abs(c[2] - rgb[2]) <= tol;
export const hex = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
/** the box of game pixels inside [x0, x1) x [y0, y1) that pass test(rgb): {x0, y0, x1, y1, n} (x1, y1 inclusive) or null */
export function litBox(g, test, x0 = 0, y0 = 0, x1 = 320, y1 = 240) {
  let b = null;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (test(g.at(x, y))) {
    if (!b) b = { x0: x, y0: y, x1: x, y1: y, n: 0 };
    b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); b.n++; }
  return b;
}
