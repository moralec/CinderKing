// make-font.mjs - turns Press Start 2P (the TTF) into the bitmap font the engine draws with (DESIGN 7.3).
//
//   node make-font.mjs <PressStart2P-Regular.ttf> <out dir>
//
// Writes <out>/press-start-8.png (white letters on transparent, 8x8 cells, 16 to a row) and <out>/press-start-8.json (the
// fields Phaser's RetroFont.Parse reads, minus `image`, plus `lineHeight`). The letters are drawn once by headless Chromium at
// 8 px, the size the font is designed on, and every pixel is made fully on or fully off, so the font is the same in every browser.
// Uses the suite's own driver (tests/lib/driver.mjs): no other dependency.
import fs from 'node:fs';
import path from 'node:path';
import * as D from '/home/moralec/Work/CinderKing/tests/lib/driver.mjs';

const [ttf, out] = process.argv.slice(2);
if (!ttf || !out) { console.error('usage: node make-font.mjs <font.ttf> <out dir>'); process.exit(2); }

// ASCII, then the few letters the story and the pages use (quotes, dashes, the ellipsis, the cursor, arrows, accents).
let chars = '';
for (let c = 32; c < 127; c++) chars += String.fromCharCode(c);
chars += '…—–‘’“”•▶→←↑↓éèàçêëïôöüñáíóú·×♥★';
const CELL = 8, PER_ROW = 16, LINE = 10;

const b = await D.launch({ width: 400, height: 300 });
try {
  const p = await D.openPage(b, 'about:blank');
  const b64 = fs.readFileSync(ttf).toString('base64');
  const res = await D.evaluate(p, `(async () => {
    const bin = Uint8Array.from(atob(${JSON.stringify(b64)}), c => c.charCodeAt(0));
    const face = new FontFace('PS2P', bin.buffer); await face.load(); document.fonts.add(face);
    const chars = ${JSON.stringify(chars)}, CELL = ${CELL}, PER = ${PER_ROW};
    // draw each letter on its own small canvas with the baseline at y = 16, then find where the lit rows fall for all letters
    const one = (ch) => { const c = document.createElement('canvas'); c.width = 32; c.height = 32; const g = c.getContext('2d');
      g.font = '8px PS2P'; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(ch, 8, 16);
      const d = g.getImageData(0, 0, 32, 32).data, on = [];
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (d[(y * 32 + x) * 4 + 3] >= 128) on.push([x - 8, y - 16]);
      return on; };
    const all = [...chars].map(one);
    let top = 99, bot = -99, left = 99, right = -99;
    for (const on of all) for (const [x, y] of on) { top = Math.min(top, y); bot = Math.max(bot, y); left = Math.min(left, x); right = Math.max(right, x); }
    const rows = Math.ceil(chars.length / PER), W = PER * CELL, H = rows * CELL;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const img = g.createImageData(W, H);
    [...chars].forEach((ch, i) => { const cx = (i % PER) * CELL, cy = Math.floor(i / PER) * CELL;
      for (const [x, y] of all[i]) { const px = cx + x - left, py = cy + y - top; if (x - left >= CELL || y - top >= CELL) continue;
        const k = (py * W + px) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = 255; } });
    g.putImageData(img, 0, 0);
    return { png: c.toDataURL('image/png').split(',')[1], top, bot, left, right, n: chars.length };
  })()`);
  if (res.bot - res.top >= CELL || res.right - res.left >= CELL) throw new Error(`letters do not fit an ${CELL} px cell: rows ${res.top}..${res.bot}, columns ${res.left}..${res.right}`);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'press-start-8.png'), Buffer.from(res.png, 'base64'));
  const json = { font: 'Press Start 2P (SIL Open Font License 1.1), as a bitmap', width: CELL, height: CELL, chars, charsPerRow: PER_ROW,
    spacing: { x: 0, y: 0 }, offset: { x: 0, y: 0 }, lineSpacing: LINE - CELL, lineHeight: LINE };
  fs.writeFileSync(path.join(out, 'press-start-8.json'), JSON.stringify(json, null, 1) + '\n');
  console.log(`wrote ${res.n} letters; lit rows ${res.top}..${res.bot}, columns ${res.left}..${res.right} (relative to the pen)`);
} finally { await D.close(b); }
