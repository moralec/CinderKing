// step 894 (pages/trade.js: buying and selling with the box of choices): node plans/v2-choice-box/tests/step-894.mjs (build folder)
// The author, 29 Nov: "Default action should always be look before anything that has a real implication (buy, drink)". Buy and Sell are
// the box's second choice (Look first, step 893), so they no longer ask in the strip: down, A buys (or sells) at once. With too little
// gold Buy is drawn in the soft ink (layouts.parts.soft); A on it buys nothing and the strip says texts.trade.poor. Self-contained.
import { openReal } from '../../../test/review/_game.mjs';
const STEP = 'step-894';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
const dog = setTimeout(() => { console.log(`FAIL ${STEP}: no answer in 150 s`); process.exit(1); }, 150000);
const CHOICES = {"right": 306, "bottom": 166, "pad_x": 6, "pad_top": 6, "pad_bottom": 4, "row": 14};
const g = await openReal();
const J = (x) => JSON.stringify(x);
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(200); } };
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const texts = () => g.texts();
const st = () => g.ev(`const s = __main.engine.state; return {bag: s.bag, gold: s.gold}`);
try {
  // every write is logged with its ink, to see Buy grey
  await g.ev(`const e = __main.engine; e.content.layouts.itemscreen.choices = ${J(CHOICES)}; e.content.texts.itemscreen.look_choice = 'Look';
    window.__INK = []; const w = e.text.write; e.text.write = (layer, x, y, text, o) => { const h = w(layer, x, y, text, o); window.__INK.push([text, o && o.ink]); const set = h.set; h.set = (t) => { window.__INK.push([t, o && o.ink]); return set.call(h, t); }; return h; };
    const s = e.state; s.bag = {}; s.hero.worn = {weapon: 'rapier'}; s.gold = 1; return 1`);
  const T = await g.ev(`return __main.engine.content.texts.trade`);
  const soft = await g.ev(`return __main.engine.content.layouts.parts.soft`);
  const openBuy = () => g.ev(`const m = await import('/pages/trade.js'); window.__TB = {closed: false}; m.openBuy(__main.engine, {shop: 'fenn-store'}).then(() => { window.__TB.closed = true; }); return 1`);
  await openBuy(); await g.wait(400);
  must(await top() === 'page:buy', `the store is open (top ${await top()})`);
  // the dagger (2 gp) with 1 gp: Buy grey
  await g.ev(`window.__INK = []; return 1`);
  await press('a');
  const ink = await g.ev(`return window.__INK.filter(([t]) => t === ' Buy').map(([, k]) => k)`);
  must(ink.length > 0 && ink.every((k) => k === soft), `with 1 gp the dagger's " Buy" is drawn in the soft ink ${soft} (inks ${J(ink)})`);
  await press('down', 'a'); await g.wait(200);
  let s = await st();
  must(!s.bag.dagger && s.gold === 1, `A on the grey Buy buys nothing (bag ${J(s.bag)}, gold ${s.gold})`);
  must((await texts()).includes(T.poor), `and the strip says "${T.poor}"`);
  must(!(await texts()).some((t) => t.endsWith('?')), 'no question in the strip');
  await press('b'); await g.wait(300);
  // with gold: down, A buys at once
  await g.ev(`__main.engine.state.gold = 15; return 1`);
  await openBuy(); await g.wait(400);
  await press('a');
  const plain = await g.ev(`return window.__INK.filter(([t]) => t === ' Buy').slice(-1).map(([, k]) => k)[0]`);
  must(plain !== soft, `with 15 gp " Buy" is in the normal ink (${plain})`);
  await press('down', 'a'); await g.wait(200);
  s = await st();
  must(s.bag.dagger === 1 && s.gold === 13, `down, A buys the dagger at once, no question (bag ${J(s.bag)}, gold ${s.gold})`);
  await press('b'); await g.wait(300);
  must(await g.ev('return window.__TB.closed'), 'B closes the store');
  // selling: down, A sells at once
  await g.ev(`const m = await import('/pages/trade.js'); window.__TS = {closed: false}; m.openSell(__main.engine, {shop: 'fenn-store'}).then(() => { window.__TS.closed = true; }); return 1`);
  await g.wait(400);
  must(await top() === 'page:sell', `the Sell screen is open (top ${await top()})`);
  await press('a', 'down', 'a'); await g.wait(200);
  s = await st();
  must(!s.bag.dagger && s.gold === 14, `A, down, A sells the dagger at once (bag ${J(s.bag)}, gold ${s.gold})`);
  await press('b'); await g.wait(300);
  must(await g.ev('return window.__TS.closed'), 'B closes the Sell screen');
  must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { must(false, `threw: ${x && x.stack || x}`); }
clearTimeout(dog); await g.close();
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`);
process.exit(failed ? 1 : 0);
