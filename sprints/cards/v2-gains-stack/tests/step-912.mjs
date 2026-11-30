// step 912 (systems/gains.js: a second gain stands above the first): node plans/v2-gains-stack/tests/step-912.mjs (build folder)
// Found 30 Nov by ui.layout.battle: two fights in a row drew "+25 XP" over "+450 XP" (and "+3" over "+45"). A gain of a kind that
// is still showing stands higher, by `layouts.gains.stack` for each row still showing in its column (left: HP; right: XP and gold),
// a thing by `layouts.gains.item.stack` for each icon still showing; never on top of it.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-912: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-912: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
try {
  await g.ev(`const e = __main.engine, L = e.content.layouts.gains; if (L.stack === undefined) L.stack = 10; if (L.item.stack === undefined) L.item.stack = 18;
    e.walk.encounters(false); await e.walk.enter({map: 'brindlemere', x: 30, y: 22, facing: 'down'}, null); return 1`);
  const L = await g.ev(`return __main.engine.content.layouts.gains`);
  const texts = () => g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === '${L.layer}')`);
  await g.ev(`__main.engine.gains.show([{kind: 'xp', n: 25}, {kind: 'gold', n: 3}, {kind: 'item', id: 'candle-stub'}]); return 1`);
  await g.wait(200);
  await g.ev(`__main.engine.gains.show([{kind: 'xp', n: 450}, {kind: 'gold', n: 45}, {kind: 'item', id: 'brass-key'}]); return 1`);
  await g.wait(L.slide + 200);
  const ts = await texts(), at = (s) => ts.find((t) => t.text === s);
  const a = at('+25 XP'), b = at('+450 XP'), c = at('+3'), d = at('+45');
  must(a && b && c && d, `all four numbers show (got ${J(ts.map((t) => t.text))})`);
  // the right column (XP and the gold under it) had two rows showing: the new XP and gold stand two rows higher
  if (a && b) must(b.y === a.y - 2 * L.stack, `the second XP stands two rows (${2 * L.stack} px) above the first (y ${a.y - 2 * L.stack}, got ${b.y})`);
  if (c && d) must(d.y === c.y - 2 * L.stack, `the second gold stands two rows above the first (y ${c.y - 2 * L.stack}, got ${d.y})`);
  const icons = await g.ev(`const e = __main.engine, ids = ['candle-stub', 'brass-key'].map((i) => e.content.items[i].icon); return e.draw.drawn().filter((x) => x.kind === 'image' && ids.includes(x.id)).map((x) => ({id: x.id, y: x.y}))`);
  must(icons.length === 2 && Math.abs(Math.abs(icons[0].y - icons[1].y) - L.item.stack) <= 1, `the two things' icons stand ${L.item.stack} px apart (got ${J(icons)})`);
  // overlaps: no two pop-up texts share a box
  const boxes = ts.filter((t) => /^\+/.test(t.text));
  const hit = boxes.some((p, i) => boxes.some((q, j) => j > i && p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h));
  must(!hit, `no two numbers overlap (${J(boxes.map((t) => [t.text, t.x, t.y]))})`);
  // once all have gone, a new gain stands in its own place again
  await g.wait(L.life + 300);
  await g.ev(`__main.engine.gains.show([{kind: 'xp', n: 7}]); return 1`); await g.wait(L.slide + 100);
  const e2 = (await texts()).find((t) => t.text === '+7 XP');
  must(e2 && a && e2.y === a.y, `with nothing left, the next XP is back in its own place (y ${a && a.y}, got ${e2 && e2.y})`);
} catch (x) { failed++; console.log(`FAIL step-912: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-912' : 'PASS step-912'); process.exit(failed ? 1 : 0);
