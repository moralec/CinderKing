// step 908 (systems/gains.js: the gain pop-ups): node plans/v2-gains/tests/step-908.mjs (build folder; exit 0 = pass)
// The author, 30 Nov: "we have way too many text"; gains are shown "around the subject. It's a simple overlay" (the Exiled Kingdoms
// screenshot), then "This is approved" (mock-up v5): the number next to Rowan (XP on his right, HP on his left at the same height,
// gold under the XP with a coin), a thing's icon over him, specks of the effect's colour around his body, many for magic. No box, no
// key; everything follows him and is gone after its time (layouts.gains.life, specks.life).
import fs from 'node:fs'; import path from 'node:path';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-908: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-908: no answer in 150 s'); process.exit(1); }, 150000);
if (!fs.existsSync(path.resolve(process.cwd(), 'systems/gains.js'))) { console.log('FAIL step-908: systems/gains.js is missing'); process.exit(1); }
const data = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-gains/assets/gains.json'), 'utf8'));
const g = await openReal();
const J = (x) => JSON.stringify(x);
try {
  // the card's words and places (main.js's data comes with the landing); a gains maker on the real engine, updated by hand
  await g.ev(`const e = __main.engine; const d = ${J(data)}; if (!e.content.layouts.gains) e.content.layouts.gains = d.layouts.gains;
    if (!e.content.texts.gains) e.content.texts.gains = d.texts.gains; e.walk.encounters(false);
    await e.walk.enter({map: 'brindlemere', x: 30, y: 22, facing: 'down'}, null);
    const M = await import('/systems/gains.js'); window.__G = M.createGains(e); window.__tick = setInterval(() => window.__G.update(), 16); return 1`);
  await g.wait(300);
  const at = await g.ev(`const e = __main.engine, p = e.actors.where('rowan'), T = e.config.TILE; return e.map.toScreen(p.x * T + T / 2, p.y * T)`);
  const L = data.layouts.gains;
  const texts = () => g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === '${L.layer}')`);
  const pics = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === '${L.layer}')`);
  const dots = async () => (await pics()).filter((d) => d.kind === 'rect' && d.w === 1 && d.h === 1);
  // 1. HP, XP and gold at once
  await g.ev(`window.__G.show([{kind: 'hp', n: 7}, {kind: 'xp', n: 25}, {kind: 'gold', n: 3}]); return 1`);
  await g.wait(L.slide + 250);
  let ts = await texts();
  const hp = ts.find((t) => t.text === '+7'), xp = ts.find((t) => t.text === '+25 XP'), gold = ts.find((t) => t.text === '+3');
  must(hp && xp && gold, `"+7", "+25 XP" and "+3" are written on "${L.layer}" (got ${J(ts.map((t) => t.text))})`);
  if (hp && xp && gold) {
    must(hp.x + hp.w <= at.x && Math.abs(hp.x + hp.w - (at.x + L.hp.dx)) <= 1, `the HP number is on Rowan's left: its right edge at ${at.x + L.hp.dx} (got ${hp.x + hp.w})`);
    must(xp.x >= at.x && Math.abs(xp.x - (at.x + L.xp.dx)) <= 1, `the XP number is on his right, at ${at.x + L.xp.dx} (got ${xp.x})`);
    must(hp.y === xp.y && hp.y === at.y + L.hp.dy, `HP and XP at the same height, ${at.y + L.hp.dy} (got ${hp.y}, ${xp.y})`);
    must(gold.y === at.y + L.gold.dy && gold.y > xp.y, `the gold number under the XP (y ${at.y + L.gold.dy}, got ${gold.y})`);
    must(gold.x === at.x + L.gold.dx + L.gold.icon_w + L.gold.gap, `the gold number after its coin (x ${at.x + L.gold.dx + L.gold.icon_w + L.gold.gap}, got ${gold.x})`);
  }
  let ps = await pics();
  must(ps.some((d) => d.kind === 'image' && d.id === L.gold.icon && d.x === at.x + L.gold.dx), `the coin (${L.gold.icon}) is drawn before the gold number (got ${J(ps.filter((d) => d.kind === 'image'))})`);
  const n1 = (await dots()).length;
  must(n1 > 0 && n1 <= L.specks.hp.n + L.specks.xp.n, `specks (1 x 1 rects) around him, up to ${L.specks.hp.n + L.specks.xp.n} for HP and XP (got ${n1})`);
  const box = (await dots()).every((d) => d.x >= at.x + L.specks.area[0] && d.x < at.x + L.specks.area[0] + L.specks.area[2] && d.y <= at.y + L.specks.area[1] + L.specks.area[3] && d.y >= at.y + L.specks.area[1] - L.specks.rise - 1);
  must(box, 'every speck is inside the specks area around him');
  // 2. it follows Rowan: walk him one cell right, the XP number moves with him
  await g.ev(`await __main.engine.actors.put('rowan', 31, 22, 'down'); return 1`); await g.wait(80);
  const at2 = await g.ev(`const e = __main.engine, p = e.actors.where('rowan'), T = e.config.TILE; return e.map.toScreen(p.x * T + T / 2, p.y * T)`);
  const xp2 = (await texts()).find((t) => t.text === '+25 XP');
  must(xp2 && xp2.x - xp.x === at2.x - at.x, `the numbers follow Rowan (moved ${at2.x - at.x}, the XP moved ${xp2 && xp.x !== undefined ? xp2.x - xp.x : 'gone'})`);
  // 3. all gone after its time
  await g.wait(L.life + 200);
  ts = await texts(); ps = await pics();
  must(!ts.some((t) => /^\+/.test(t.text)) && !ps.some((d) => d.kind === 'image' && d.id === L.gold.icon) && (await dots()).length === 0,
    `after ${L.life} ms nothing is left (texts ${J(ts.map((t) => t.text))}, ${(await dots()).length} specks)`);
  must(await g.ev(`return window.__G.count()`) === 0, 'count() is 0 when all is gone');
  // 4. a thing: its icon over him; magic: many specks; nothing for n 0
  const icon = await g.ev(`return __main.engine.content.items['candle-stub'].icon`);
  await g.ev(`window.__G.show([{kind: 'item', id: 'candle-stub'}, {kind: 'magic'}, {kind: 'xp', n: 0}]); return 1`); await g.wait(L.specks.life / 2 + 100);
  ps = await pics();
  must(ps.some((d) => d.kind === 'image' && d.id === icon && d.x === at2.x + L.item.dx), `the candle's icon (${icon}) over him at x ${at2.x + L.item.dx} (got ${J(ps.filter((d) => d.kind === 'image').map((d) => [d.id, d.x, d.y]))})`);
  const mag = L.specks.magic.reduce((a, m) => a + m.n, 0), n2 = (await dots()).length;
  must(n2 >= Math.floor(mag * 0.8), `magic: many specks (about ${mag}, got ${n2})`);
  must(!(await texts()).some((t) => /XP/.test(t.text)), 'an XP of 0 writes nothing');
  await g.wait(L.life + 200);
  // 5. clear() takes everything away at once
  await g.ev(`window.__G.show([{kind: 'hp', n: 3}, {kind: 'magic'}]); window.__G.clear(); return 1`); await g.wait(50);
  must((await texts()).every((t) => t.text !== '+3') && (await dots()).length === 0, 'clear() takes everything away');
  await g.ev(`clearInterval(window.__tick); return 1`);
} catch (x) { failed++; console.log(`FAIL step-908: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/gains.js'), 'utf8');
if (/setTimeout|setInterval|requestAnimationFrame|export default|Phaser|document\./.test(src)) { failed++; console.log('FAIL step-908: systems/gains.js draws only through the engine and times only with engine.clock (no setTimeout, Phaser, document; named exports)'); }
console.log(failed ? 'FAIL step-908' : 'PASS step-908'); process.exit(failed ? 1 : 0);
