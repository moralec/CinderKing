// Review 109 (engine audit H4a, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): one page kit, first part. The item screen
// (pages/itemscreen.js) and Gear (pages/gear.js) each wrote their own cursor ring, slot box, box of choices and its keys. They are
// now pages/parts.js ring, slotBox, choicesBox and choiceKey, used by both. Node: the parts' exports and their behaviour on the
// card's stand-ins, and neither page keeping its own copy. Run from the build folder.
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('r109-page-kit');
const PA = await load('pages/parts.js');
for (const n of ['ring', 'slotBox', 'choicesBox', 'choiceKey']) T.must(typeof PA[n] === 'function', `pages/parts.js exports ${n}`);
for (const f of ['pages/itemscreen.js', 'pages/gear.js']) {
  const src = fs.readFileSync(path.resolve(f), 'utf8');
  T.must(!/function ring\(|function drawChoices\(/.test(src), `${f} keeps no ring or drawChoices of its own`);
  T.must(!/draw\.box\('page'/.test(src), `${f} draws no slot box of its own`);
  T.must(!/choosing\.at = Math\.(max|min)/.test(src), `${f} moves no choice cursor of its own`);
}
if (typeof PA.choiceKey === 'function' && typeof PA.ring === 'function') {
  const c = {at: 0, opts: [{text: 'Look'}, {text: 'Wear'}]};
  T.must(PA.choiceKey(c, 'down') === 'moved' && c.at === 1 && PA.choiceKey(c, 'down') === 'moved' && c.at === 1, 'choiceKey: down moves, and stops at the last');
  T.must(PA.choiceKey(c, 'a').pick === c.opts[1] && PA.choiceKey(c, 'b') === 'closed' && PA.choiceKey(c, 'left') === null, 'choiceKey: A picks, B closes, left does nothing');
  const E = await import(pathToFileURL(path.resolve('test/fixtures/v2-items-card/tests/engine.mjs')).href);
  const e = await E.mkEngine(); const rects = [];
  const into = {add: (h) => rects.push(h)};
  PA.ring(e, into, 10, 20, 26, 26, '#ffcc00', 2);
  T.must(rects.length === 4 && rects[0].x === 7 && rects[0].y === 17 && rects[0].w === 32 && rects[0].h === 2, `ring: four rects, the top one at 7,17 32x2 (${JSON.stringify(rects.map((r) => [r.x, r.y, r.w, r.h]))})`);
}
T.end();
