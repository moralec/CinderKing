// Review r43: every painted path of Brindlemere is walkable (author 27 Nov, with a screenshot of Rowan stuck on the dirt lane west of
// Hollis's hut: "lets make sure all paths are walkable"). Loads the real map (data/maps/brindlemere.tmj and its ground picture) and finds
// the path cells by art/machine/mark_area.py's colour rule: a cell is path when more than half of its 16 x 16 pixels are road-coloured.
// The road colours are the ones mark_area.py sampled from the painting at the base run's road cells (p01-painted/roads.json).
// Every path cell must be walk (or a door) and reachable from Rowan's start (game.json start.at, the east gate open), unless it lies in
// a known exception: a building's footprint (its walls and thatch share the road's honey colours), a wall, a fence or the gate.
// Run from the build folder: node test/review/r43-paths-walkable.mjs
import fs from 'node:fs'; import zlib from 'node:zlib';
import {load, harness} from './_lib.mjs';
const T = harness('review-r43-paths-walkable');
const tiled = await load('core/tiled.js');

const ROAD = ['#a87a57', '#b78e67', '#b8875a', '#c39362', '#c78957', '#c9985a', '#cc9a62', '#d59d61', '#d69a5b', '#d9a462', '#e8aa62',
  '#edb16b', '#f4b764'].map((h) => parseInt(h.slice(1), 16));
// The known exceptions: inclusive cell boxes [x0, y0, x1, y1] (art/machine/areas/brindlemere-painted.json solid_boxes).
const EXCEPT = {
  'house:barn': [3, 2, 10, 8], 'house:maren': [3, 10, 10, 17], 'house:beekeeper': [12, 9, 18, 14], 'house:orwyn': [15, 15, 24, 19],
  'house:chapel': [22, 3, 28, 12], 'house:kettle': [35, 12, 43, 19], 'house:fenn': [46, 13, 52, 19], 'house:rowan': [41, 27, 46, 32],
  'house:hollis': [4, 27, 8, 31], 'house:watermill': [18, 34, 26, 40], 'house:waystation': [53, 35, 59, 40],
  'gate:west-wall': [54, 9, 56, 11], 'gate:east-wall+sign': [59, 9, 61, 11], 'wall:hollis': [3, 33, 5, 33],
};

function png(buf) {   // 8-bit PNG, palette (colour type 3), RGB or RGBA, not interlaced -> {w, h, rgb(x, y)}
  let q = 8, w = 0, h = 0, ct = 0, depth = 0, pal = null; const idat = [];
  while (q < buf.length) {
    const len = buf.readUInt32BE(q), type = buf.toString('ascii', q + 4, q + 8), d = buf.subarray(q + 8, q + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; ct = d[9]; if (d[12]) throw new Error('interlaced PNG'); }
    else if (type === 'PLTE') pal = d; else if (type === 'IDAT') idat.push(d);
    q += 12 + len;
  }
  if (depth !== 8) throw new Error(`PNG bit depth ${depth}`);
  const bpp = ct === 3 ? 1 : ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, px = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], s = raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1)), o = y * st;
    for (let x = 0; x < st; x++) {
      const a = x >= bpp ? px[o + x - bpp] : 0, b = y ? px[o - st + x] : 0, c = x >= bpp && y ? px[o - st + x - bpp] : 0; let v = s[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[o + x] = v & 255;
    }
  }
  const rgb = ct === 3 ? (x, y) => { const i = px[y * st + x] * 3; return (pal[i] << 16) | (pal[i + 1] << 8) | pal[i + 2]; }
    : (x, y) => { const i = y * st + x * bpp; return (px[i] << 16) | (px[i + 1] << 8) | px[i + 2]; };
  return {w, h, rgb};
}

const tmj = JSON.parse(fs.readFileSync('data/maps/brindlemere.tmj', 'utf8'));
const map = tiled.parseMap(tmj);
const ground = tmj.layers.find((l) => l.name === 'ground').image.replace(/^(\.\.\/)+/, '');
const pic = png(fs.readFileSync(ground));
T.must(pic.w === map.w * 16 && pic.h === map.h * 16, `the ground picture is ${map.w * 16} x ${map.h * 16} (got ${pic.w} x ${pic.h})`);

const road = new Set(ROAD), path = [];
for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
  let n = 0;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if (road.has(pic.rgb(x * 16 + i, y * 16 + j))) n++;
  if (n > 128) path.push([x, y]);
}
T.must(path.length >= 250, `the colour rule finds the village's roads (at least 250 path cells, got ${path.length})`);

// Rowan's start: game.json's start.at is brindlemere#rowan, the cell outside his door. The east gate's block counts as open here.
const game = JSON.parse(fs.readFileSync('data/game.json', 'utf8'));
const [mid, spot] = game.start.at.split('#');
T.must(mid === 'brindlemere', `Rowan starts in Brindlemere (got ${game.start.at})`);
const start = tiled.placeOf(map, spot);
const walk = (x, y) => x >= 0 && y >= 0 && x < map.w && y < map.h && tiled.kindAt(map, x, y) === 'walk';
const seen = new Set([`${start.x},${start.y}`]), q = [[start.x, start.y]];
while (q.length) {
  const [x, y] = q.shift();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const k = `${x + dx},${y + dy}`;
    if (!seen.has(k) && walk(x + dx, y + dy)) { seen.add(k); q.push([x + dx, y + dy]); }
  }
}
const except = (x, y) => Object.keys(EXCEPT).find((n) => { const [x0, y0, x1, y1] = EXCEPT[n]; return x >= x0 && x <= x1 && y >= y0 && y <= y1; });
const solid = [], cut = [];
for (const [x, y] of path) {
  const k = tiled.kindAt(map, x, y);
  if (k === 'door') continue;
  if (k !== 'walk') { if (!except(x, y)) solid.push(`${x},${y} (${k})`); }
  else if (!seen.has(`${x},${y}`)) cut.push(`${x},${y}`);
}
T.must(!solid.length, `every path cell outside buildings, walls and the gate is walkable (solid: ${solid.join(' ')})`);
T.must(!cut.length, `every walkable path cell is reachable from Rowan's start ${start.x},${start.y} (cut off: ${cut.join(' ')})`);
// the screenshot's lane: west of Hollis's hut (x 3, rows 21..31) bends along row 32, above the low wall, into the south lane (x 6)
T.must([[3, 31], [3, 32], [4, 32], [5, 32], [6, 32], [6, 33]].every(([x, y]) => walk(x, y) && seen.has(`${x},${y}`)),
  'the lane west of Hollis\'s hut bends along row 32 into the lane south of his wall');
// the reverse, on the same picture: the wall south of Hollis's hut and the exceptions' walls are not walkable
for (const [x, y] of [[3, 33], [4, 33], [5, 33]]) T.must(!walk(x, y), `the low stone wall at ${x},${y} is solid`);
T.end();
