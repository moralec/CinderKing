// make-pictures.mjs - the two small test pictures the draw tests load (node make-pictures.mjs <out dir>). Node built-ins only.
//   test-pic.png    24x16, red (#ff0000) with a 1 px yellow (#ffff00) edge
//   test-sheet.png  64x16, four 16x16 frames: red, green, blue, white (frame 0 to 3)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
function png(w, h, rgbaAt) {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b, a] = rgbaAt(x, y); raw.set([r, g, b, a], y * (w * 4 + 1) + 1 + x * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const out = process.argv[2] || '.';
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'test-pic.png'), png(24, 16, (x, y) => (x === 0 || y === 0 || x === 23 || y === 15) ? [255, 255, 0, 255] : [255, 0, 0, 255]));
const F = [[255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255], [255, 255, 255, 255]];
fs.writeFileSync(path.join(out, 'test-sheet.png'), png(64, 16, (x) => F[Math.floor(x / 16)]));
console.log('wrote test-pic.png and test-sheet.png in ' + out);
