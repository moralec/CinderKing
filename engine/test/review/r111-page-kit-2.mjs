// Review 111 (engine audit H4b, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): one page kit, second part. The page
// frame (ground, panel, strip, title) was drawn by the item screen, Gear and the sheet each; fill/tpl was written 7 times and wrap
// 3 times; the item screen and Gear each moved their own grid cursor. Now pages/parts.js frame and gridStep, and core/words.js
// fill and wrap. Node: the exports, their behaviour, and no copies left. Run from the build folder.
import fs from 'node:fs'; import path from 'node:path'; import {load, harness} from './_lib.mjs';
const T = harness('r111-page-kit-2');
const PA = await load('pages/parts.js');
let W = {}; try { W = await load('core/words.js'); } catch (e) { /* the old code has no core/words.js */ }
T.must(typeof PA.frame === 'function' && typeof PA.gridStep === 'function', 'pages/parts.js exports frame and gridStep');
T.must(typeof W.fill === 'function' && typeof W.wrap === 'function', 'core/words.js exports fill and wrap');
if (W.fill) {
  T.must(W.fill('{n} gold, {x}', {n: 3}) === '3 gold, ', 'fill: a key fills in, a missing key is empty');
  T.must(JSON.stringify(W.wrap('a bb ccc dddd', 6)) === '["a bb","ccc","dddd"]' && W.wrap('', 6).length === 0, 'wrap: rows at spaces, nothing for nothing');
}
if (PA.gridStep) {
  const s = PA.gridStep;   // 7 things, 3 wide: rows 0-2, 3-5, 6
  T.must(s(0, 7, 3, 'left') === 0 && s(2, 7, 3, 'right') === 3 && s(6, 7, 3, 'right') === 6, 'gridStep: left and right step and stop at the ends');
  T.must(s(4, 7, 3, 'up') === 1 && s(1, 7, 3, 'up') === 1, 'gridStep: up a row, not past the top');
  T.must(s(1, 7, 3, 'down') === 4 && s(5, 7, 3, 'down') === 6 && s(6, 7, 3, 'down') === 6, 'gridStep: down a row, onto the last thing, then stays');
}
const src = (f) => fs.readFileSync(path.resolve(f), 'utf8');
for (const f of ['pages/bag.js', 'pages/loot.js', 'pages/trade.js', 'pages/gear.js', 'pages/itemcard.js', 'pages/sheet.js', 'systems/gains.js'])
  T.must(!/(const fill = |function (fill|tpl|wrap)\()/.test(src(f)), `${f} keeps no fill, tpl or wrap of its own`);
for (const f of ['pages/itemscreen.js', 'pages/gear.js', 'pages/sheet.js'])
  T.must(!/panel\(engine, L\.strip/.test(src(f)), `${f} draws no frame of its own`);
for (const f of ['pages/itemscreen.js', 'pages/gear.js'])
  T.must(!/Math\.floor\((cur|k) \/ cols\) < Math\.floor/.test(src(f)), `${f} moves no grid cursor of its own`);
T.end();
