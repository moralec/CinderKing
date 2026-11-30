// step 863 (systems/talk.js: say's help tab): node plans/v2-help-tab/tests/step-863.mjs   (build folder; exit 0 = pass)
// The author, 28 Nov (option B, board/designs/help-popup/): what to press is not in Rowan's words but on a dark tab with a gold (i)
// above his box; the same A closes both. engine.talk.say(pages, who, mood, {help: [rows]}) draws, with every page, on the 'box' layer:
//  - the tab: a box at x = H.x, w = H.w, height 2*H.pad + n*H.row - 3 (n rows), its bottom H.gap above the talk box's outer edge
//    (the talk box's 2 px edge is a box at layout.box.x - 1, top - 1), style fill/edge/alpha/radius from H;
//  - the badge: a box H.badge.size square at x = H.x + H.badge.x, centred in the tab's height (y = tab top + floor((h - size) / 2)),
//    radius size/2, fill/edge from H.badge; its letter H.badge.text written at (badge x + 2, badge y + 2);
//  - the rows, ink H.ink, at x = H.x + H.text_x, y = tab top + H.pad + i * H.row.
// (H = layouts talk.help.) A row longer than H.cols letters throws before anything is drawn. No help, no tab. The page turns and closes
// as before: after the last A nothing of the tab is left.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-863: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-863: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
try {
  const L = await g.ev(`return __main.engine.content.layouts.talk`), H = L.help;
  must(H && H.badge, 'set-up: data/layouts.json talk.help');
  const rows = ['Press START, then Gear,', 'and choose the rapier.'];
  const snap = () => g.ev(`const e = __main.engine; return {t: e.text.drawn().filter((x) => x.layer === 'box'), d: e.draw.drawn().filter((x) => x.layer === 'box')}`);
  // 1. with help
  await g.ev(`window.__r = undefined; __main.engine.talk.say(["Father's rapier, and I'm carrying it like a loaf of bread."], 'rowan', 'calm', {help: ${J(rows)}}).then((r) => { window.__r = r; }, (e) => { window.__r = 'threw ' + e; }); return 1`);
  await g.wait(900);
  let s = await snap();
  const outer = s.d.find((x) => x.kind === 'box' && x.x === L.box.x - 1 && x.w === L.box.w + 2);
  must(outer, `the talk box is drawn (boxes ${J(s.d.map((x) => [x.x, x.y, x.w, x.h]))})`);
  const h = 2 * H.pad + rows.length * H.row - 3;
  const tab = s.d.find((x) => x.kind === 'box' && x.x === H.x && x.w === H.w);
  must(tab, `a tab box at x ${H.x}, w ${H.w}`);
  if (tab && outer) {
    must(tab.h === h, `the tab is ${h} high (got ${tab.h})`);
    must(tab.y + tab.h === outer.y - H.gap, `its bottom is ${H.gap} above the box's edge (${outer.y - H.gap}, got ${tab.y + tab.h})`);
    const bx = H.x + H.badge.x, by = tab.y + Math.floor((h - H.badge.size) / 2);
    const badge = s.d.find((x) => x.kind === 'box' && x.x === bx && x.y === by && x.w === H.badge.size && x.h === H.badge.size);
    must(badge, `the badge, ${H.badge.size} square at ${bx},${by} (boxes ${J(s.d.map((x) => [x.x, x.y, x.w, x.h]))})`);
    must(s.t.some((x) => x.text === H.badge.text && x.x === bx + 2 && x.y === by + 2), `its letter "${H.badge.text}" at ${bx + 2},${by + 2}`);
    rows.forEach((r, i) => must(s.t.some((x) => x.text === r && x.x === H.x + H.text_x && x.y === tab.y + H.pad + i * H.row),
      `row ${i + 1} "${r}" at ${H.x + H.text_x},${tab.y + H.pad + i * H.row} (texts ${J(s.t.map((x) => [x.text, x.x, x.y]))})`));
  }
  must(s.t.some((x) => /Father's rapier/.test(x.text)), "Rowan's line is drawn as before");
  await g.press('Space'); await g.wait(600);
  s = await snap();
  must(await g.ev('return window.__r') === true, `A closes it: say resolves true (got ${await g.ev('return window.__r')})`);
  must(!s.d.some((x) => x.x === H.x && x.w === H.w) && !s.t.some((x) => rows.includes(x.text) || x.text === H.badge.text), 'nothing of the tab is left');
  // 2. no help, no tab
  await g.ev(`window.__r = undefined; __main.engine.talk.say(['Just a thought.'], 'rowan', 'calm').then((r) => { window.__r = r; }); return 1`);
  await g.wait(900); s = await snap();
  must(!s.d.some((x) => x.x === H.x && x.w === H.w), 'a say with no help draws no tab');
  await g.press('Space'); await g.wait(600);
  // 3. two pages: the tab stays on each
  await g.ev(`window.__r = undefined; __main.engine.talk.say(['One.', 'Two.'], 'rowan', 'calm', {help: ['Press A.']}).then((r) => { window.__r = r; }); return 1`);
  await g.wait(900); s = await snap(); must(s.t.some((x) => x.text === 'Press A.'), 'page 1 has the tab');
  await g.press('Space'); await g.wait(700); s = await snap();
  must(s.t.some((x) => x.text === 'Two.') && s.t.some((x) => x.text === 'Press A.'), `page 2 has it too (texts ${J(s.t.map((x) => x.text))})`);
  await g.press('Space'); await g.wait(600);
  // 4. a row too long throws
  await g.ev(`window.__r = undefined; __main.engine.talk.say(['Hi.'], 'rowan', 'calm', {help: ['${'x'.repeat(H.cols + 1)}']}).then((r) => { window.__r = 'no throw'; }, (e) => { window.__r = String(e); }); return 1`);
  await g.wait(800); const r4 = await g.ev('return window.__r');
  if (r4 === undefined) { await g.press('Space'); await g.wait(500); }
  must(typeof r4 === 'string' && r4 !== 'no throw', `a row of ${H.cols + 1} letters throws (got ${r4})`);
  must(await g.ev(`return __main.engine.input.top().name`) === 'walk', 'and leaves the walk on top');
} catch (x) { failed++; console.log(`FAIL step-863: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-863' : 'PASS step-863'); process.exit(failed ? 1 : 0);
