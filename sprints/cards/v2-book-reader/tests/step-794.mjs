// step 794 (gfx/text.js, for Claude: a cloud file, D32): node plans/v2-book-reader/tests/step-794.mjs   (in the build folder; exit 0 = pass)
// write(layer, x, y, str, {ink, right, scale}): `scale` (a whole number, default 1) draws every letter that many times larger, for the
// book's drop capital. Played on the real game in headless Chromium: the 2x letter is the 1x letter with every pixel doubled.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-794: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-794: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
let g = null;
try {
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-book-reader/tests/pics.mjs')).href);
g = await openReal(); await g.idle(10000);
const r = await g.ev(`const e = __main.engine; e.draw.rect('page', 0, 0, 120, 60, 0xf8f8e8, 1);
  const one = e.text.write('page', 60, 10, 'L', {ink: '#8a4a1c'});
  const two = e.text.write('page', 10, 10, 'L', {ink: '#8a4a1c', scale: 2});
  const right = e.text.write('page', 110, 40, 'Ab', {scale: 2, right: true});
  window.__t = {two, right};
  const d = e.text.drawn();
  return {two: d.find((t) => t.x === 10 && t.y === 10), one: d.find((t) => t.x === 60), right: d.find((t) => t.text === 'Ab')};`);
must(r.two && r.two.w === 16 && r.two.h === 16, `drawn() reports the 2x letter as 16 x 16 (got ${JSON.stringify(r.two)})`);
must(r.one && r.one.w === 8 && r.one.h === 8, `a letter written without scale is still 8 x 8 (got ${JSON.stringify(r.one)})`);
must(r.right && r.right.x === 78 && r.right.w === 32 && r.right.h === 16, `right: true with scale 2 puts the right edge at x (110 - 32 = 78) (got ${JSON.stringify(r.right)})`);
await g.wait(200);
let s = await PX.shot(g); const diff = [];
for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
  if (!PX.near(s.at(10 + 2 * x + dx, 10 + 2 * y + dy), s.at(60 + x, 10 + y), 8)) diff.push(`${x},${y}`); }
must(diff.length === 0, `the 2x letter is the 1x letter, every pixel doubled, on the screen (differs at ${[...new Set(diff)].slice(0, 8).join(' ')})`);
let brown = 0; for (let y = 10; y < 26; y++) for (let x = 10; x < 26; x++) if (PX.near(s.at(x, y), [0x8a, 0x4a, 0x1c], 10)) brown++;
must(brown >= 40, `the 2x letter is drawn in its ink (${brown} brown pixels)`);
const r2 = await g.ev(`window.__t.two.set('T'); window.__t.right.set('Abc'); const d = __main.engine.text.drawn(); return {two: d.find((t) => t.text === 'T'), right: d.find((t) => t.text === 'Abc')};`);
must(r2.two && r2.two.w === 16 && r2.right && r2.right.x === 62 && r2.right.w === 48, `set() keeps the scale (and the right edge) (got ${JSON.stringify(r2)})`);
const bad = await g.ev(`try { __main.engine.text.write('page', 0, 0, 'x', {scale: 0}); return 'no throw'; } catch (x) { return x.message; }`);
must(/scale/.test(bad), `a scale that is not a whole number above 0 throws naming it (got ${JSON.stringify(bad)})`);
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-794: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
console.log(failed ? 'FAIL step-794' : 'PASS step-794'); process.exit(failed ? 1 : 0);
