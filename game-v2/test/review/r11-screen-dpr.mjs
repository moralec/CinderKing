// Review 3: gfx/screen.js. Whole steps are counted in the display's real pixels: at devicePixelRatio 1.25 (a laptop at 125 %) every
// game pixel must be the same whole number of real pixels, not 3.75 (columns of 3 and 4). At ratio 1 nothing changes (D31's
// examples). Run: node test/review/r11-screen-dpr.mjs
import zlib from 'node:zlib'; import {harness} from './_lib.mjs'; import {withBrowser, fixture, D} from './_browser.mjs';
const T = harness('review-r11-screen-dpr');
function png(buf) {   // 8-bit RGB/RGBA PNG (Chromium screenshots) -> {w, h, at(x, y) -> r}
  let q = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (q < buf.length) { const len = buf.readUInt32BE(q), type = buf.toString('ascii', q + 4, q + 8), d = buf.subarray(q + 8, q + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (type === 'IDAT') idat.push(d); q += 12 + len; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, px = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)], s = raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1)), o = y * st;
    for (let x = 0; x < st; x++) { const a = x >= bpp ? px[o + x - bpp] : 0, b = y ? px[o - st + x] : 0, c = x >= bpp && y ? px[o - st + x - bpp] : 0; let v = s[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[o + x] = v & 255; } }
  return {w, h, at: (x, y) => px[y * st + x * bpp]};
}
const geo = (p) => D.evaluate(p, `(() => { const b = document.querySelector('canvas').getBoundingClientRect(), r = devicePixelRatio;
  return {r, step: b.width * r / __t.screen.w, left: b.left * r, top: b.top * r, scale: __t.screen.scale}; })()`);
await withBrowser(T, async (ctx) => {
  const f = await fixture(ctx, 'use=draw', {width: 640, height: 480});
  T.must(f.ok, `boot (${f.error})`); if (!f.ok) return;
  const p = f.page;
  for (const [w, h, s] of [[640, 480, 2], [1280, 960, 4], [1000, 700, 2]]) {
    await D.resize(p, w, h); await D.wait(250); const g = await geo(p);
    T.must(g.step === s && g.scale === s && g.left === Math.floor((w - 320 * s) / 2), `ratio 1, ${w}x${h}: ${s}x, centred (got ${JSON.stringify(g)})`);
  }
  // alternate white and black game columns 0..63, then measure each column's width in the screenshot's real pixels
  await D.evaluate(p, `(() => { for (let x = 0; x < 64; x += 2) __t.draw.rect('hud', x, 0, 1, 20, 0xffffff); })()`);
  for (const [w, h, r] of [[1024, 768, 1.25], [900, 700, 1.5]]) {
    await p.send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: r, mobile: false}); await D.wait(300);
    const g = await geo(p);
    const whole = (v) => Math.abs(v - Math.round(v)) < 0.02;   // CSS layout keeps sizes to 1/64 px, so allow that much
    T.must(whole(g.step) && Math.round(g.step) === g.scale && whole(g.left) && whole(g.top),
      `ratio ${r}, ${w}x${h}: a game pixel is a whole number of real pixels, and the corner is on a real pixel (got ${JSON.stringify(g)})`);
    g.step = Math.round(g.step);
    T.must(320 * g.step <= w * r && 240 * g.step <= h * r && (320 * (g.step + 1) > w * r || 240 * (g.step + 1) > h * r), `ratio ${r}: the largest whole step that fits (got ${g.step})`);
    const img = png(await D.screenshot(p)), y = Math.round(g.top) + 5 * Math.max(1, Math.round(g.step)), runs = [];
    let x = Math.round(g.left), run = 0, on = img.at(x, y) > 128;
    for (; x < Math.round(g.left + 63 * g.step); x++) { const v = img.at(x, y) > 128; if (v === on) run++; else { runs.push(run); run = 1; on = v; } }
    const widths = [...new Set(runs)];
    T.must(widths.length === 1, `ratio ${r}: every game column is the same width on the display (widths seen: ${JSON.stringify(widths)})`);
  }
  T.must(p.errors.length === 0, `no page errors (${p.errors.slice(0, 2).join(' | ')})`);
});
T.end();
