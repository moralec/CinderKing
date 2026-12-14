// pics.mjs - reading pictures for the browser tests of this card: decodePng (8-bit PNGs), readPng, near, and shot(g): the real game's
// screen (test/review/_game.mjs openReal) as a 320 x 240 picture, one game pixel read from the middle of its 2 x 2 block.
// mock(file, scale): an approved mock-up of the old 256 x 192 screen drawn at `scale`, read at a point of the 320 x 240 screen
// (every old number x1.25 = the new one), so mock.at(x, y) is the mock's colour where the new screen's (x, y) is. Never game code.
import fs from 'node:fs'; import zlib from 'node:zlib';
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
export async function shot(g) { const p = decodePng(await g.D.screenshot(g.page)); const s = Math.floor(Math.min(p.w / 320, p.h / 240)), ox = (p.w - 320 * s) >> 1, oy = (p.h - 240 * s) >> 1;
  return { w: 320, h: 240, at: (x, y) => p.at(ox + x * s + (s >> 1), oy + y * s + (s >> 1)) }; }
export function mock(file, scale, ox = 0, oy = 0) { const p = readPng(file); return { at: (x, y) => p.at(Math.round(ox + (x / 1.25) * scale), Math.round(oy + (y / 1.25) * scale)) }; }
