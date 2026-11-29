// step 886 (pages/trade.js openBuy, openSell): node plans/v2-item-openers/tests/step-886.mjs (build folder)
// Buying and selling on the one item screen (pages/itemscreen.js). The author, 29 Nov: "exactly the same screen 3 times with different
// titles" and "for the buy and sell we can have different entries in the conversation to buy or sell". openBuy: the shop's wares
// (data/shops.json), titled with the shop's name (texts.trade.titles), the strip "name ... N gp" and, for what can be worn, what it would
// change; A asks "Buy the X for N gp?" and buys on yes; short of gold it says so in the strip and asks nothing. openSell: MY BAG, the
// things he carries, is not wearing and a shop pays for (core/shop-rules.js sellPrice > 0, as pages/shop.js); A asks "Sell the X to
// Mabel for N gp?". Prices and the bag change through core/shop-rules.js only. Self-contained: the words are set here.
import { openReal } from '../../../test/review/_game.mjs';
const STEP = 'step-886';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
const dog = setTimeout(() => { console.log(`FAIL ${STEP}: no answer in 150 s`); process.exit(1); }, 150000);
const WORDS = {"trade": {"note": "buying and selling (pages/trade.js, step 886): one talk reply each", "titles": {"fenn-store": "FENN'S STORE"}, "buy_title": "ON SALE", "sell_title": "MY BAG", "leave": "leave", "gold": "{gold} gp", "price": "{price} gp", "pack": "{name} x{n}", "many": "{name} x{n}", "buy": "buy", "sell": "sell", "ask_buy": "Buy the {name} for {price} gp?", "ask_sell": "Sell the {name} to {keeper} for {price} gp?", "poor": "Not enough gold.", "bought": "Bought the {name}.", "sold": "Sold the {name} for {gold} gp.", "cant_sell": "You cannot sell that.", "pays": "{keeper} pays {price} gp.", "dmg": "Dmg {now}, was {was}.", "ac": "AC {now}, was {was}."}};
const g = await openReal();
const J = (x) => JSON.stringify(x);
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(150); } };
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const line = (n) => g.ev(`const L = __main.engine.content.layouts.itemscreen; const at = L.lines[${n}];
  const t = __main.engine.text.drawn().filter((x) => x.layer === 'page' && x.x === at[0] && x.y === at[1]); return t.length ? t[t.length - 1].text : null`);
const texts = () => g.texts();
const st = () => g.ev(`const s = __main.engine.state; return {bag: s.bag, worn: s.hero.worn, gold: s.gold, hp: s.hero.hp, used: s.used}`);
// the words this card's data-proposal adds, set here so the test needs only the build
const setWords = () => g.ev(`const t = __main.engine.content.texts; Object.assign(t, ${J(WORDS)}); return 1`);
try {
  await setWords();
  const W = await g.ev(`const e = __main.engine, it = e.content.items; const w = e.content.shops['fenn-store'].wares.map((x) => typeof x === 'string' ? {id: x, pack: 1} : {id: x.id, pack: x.pack || 1});
    return w.map((x) => ({id: x.id, pack: x.pack, name: it[x.id].name, cost: it[x.id].cost_gp}))`);
  const price = (w) => Math.max(1, Math.ceil(Math.round(w.cost * w.pack * 100) / 100));
  await g.ev(`const s = __main.engine.state; s.bag = {}; s.hero.worn = {}; s.gold = 15; return 1`);
  const ok = await g.ev(`try { const m = await import('/pages/trade.js'); window.__TR = {closed: false, m}; m.openBuy(__main.engine, {shop: 'fenn-store'}).then(() => { window.__TR.closed = true; }); return typeof m.openBuy + ' ' + typeof m.openSell; } catch (x) { return 'no pages/trade.js: ' + x.message; }`);
  must(ok === 'function function', `pages/trade.js exports openBuy and openSell (${ok})`);
  if (ok !== 'function function') throw new Error('stop');
  await g.wait(300);
  must(await top() === 'page:buy', `buying is the top mode, "page:buy" (got ${await top()})`);
  let t = await texts();
  must(t.includes("FENN'S STORE"), `the title is the shop's name, FENN'S STORE (drawn ${J(t)})`);
  must(t.includes('15 gp'), `the side shows his gold, "15 gp" (drawn ${J(t)})`);
  // the first ware: "Dagger ... 2 gp" on one line, what it would change under it, and the keys
  const d = W[0];
  let l0 = await line(0);
  must(l0 && l0.startsWith(d.name) && l0.endsWith(price(d) + ' gp') && l0.length === 37, `the strip: "${d.name}" and "${price(d)} gp" at the right of 37 (got "${l0}")`);
  must(/^Dmg .+, was .+\.$/.test(await line(1) || ''), `a weapon's strip says what it would change: "Dmg X, was Y." (got "${await line(1)}")`);
  must(await line(2) === 'A buy   START look closer   B leave', `keys "A buy   START look closer   B leave" (got "${await line(2)}")`);
  // the shield (AC), the torches (a pack)
  const si = W.findIndex((w) => w.id === 'shield'), ti = W.findIndex((w) => w.pack > 1);
  for (let i = 0; i < si; i++) await press('right');
  must(/^AC \d+, was \d+\.$/.test(await line(1) || ''), `the shield's strip: "AC N, was M." (got "${await line(1)}")`);
  for (let i = si; i < ti; i++) await press('right');
  l0 = await line(0);
  must(l0 && l0.startsWith(W[ti].name + ' x' + W[ti].pack) && l0.endsWith(price(W[ti]) + ' gp'), `a pack: "${W[ti].name} x${W[ti].pack} ... ${price(W[ti])} gp" (got "${l0}")`);
  for (let i = 0; i < 12; i++) await press('left');
  // buy the dagger: asked first, then bought
  await press('a');
  must(await line(0) === `Buy the ${d.name} for ${price(d)} gp?` && await line(2) === 'A yes   B no', `A asks "Buy the ${d.name} for ${price(d)} gp?" (got "${await line(0)}" / "${await line(2)}")`);
  let s = await st();
  must(s.gold === 15 && !s.bag[d.id], 'asking buys nothing yet');
  await press('a');
  s = await st();
  must(s.gold === 15 - price(d) && s.bag[d.id] === 1, `yes buys it: ${15 - price(d)} gp left, a ${d.name} in the bag (gold ${s.gold}, bag ${J(s.bag)})`);
  must(await line(1) === `Bought the ${d.name}.`, `the strip says so: "Bought the ${d.name}." (got "${await line(1)}")`);
  must((await texts()).includes((15 - price(d)) + ' gp'), 'the side shows the new gold');
  // B on the question buys nothing
  await press('a', 'b');
  s = await st();
  must(s.bag[d.id] === 1 && await top() === 'page:buy', `B on the question buys nothing and stays (bag ${J(s.bag)})`);
  // short of gold: no question, the strip says so
  const dear = W.findIndex((w) => price(w) > 1);
  await g.ev(`__main.engine.state.gold = 0; return 1`);
  for (let i = 0; i < dear; i++) await press('right');
  await press('a');
  s = await st();
  must(await line(1) === 'Not enough gold.' && await line(2) !== 'A yes   B no' && JSON.stringify(s.bag) === JSON.stringify({[d.id]: 1}), `with no gold A asks nothing and says "Not enough gold." (got "${await line(1)}" / "${await line(2)}", bag ${J(s.bag)})`);
  await press('b'); await g.wait(300);
  must(await g.ev('return window.__TR.closed') && await top() !== 'page:buy', 'B leaves the shop');

  // selling
  await g.ev(`const s = __main.engine.state; s.bag = {dagger: 1, 'fathers-note': 1, 'thornreach-penny': 1, 'carved-knight': 1, 'potion-of-healing': 2}; s.hero.worn = {weapon: 'club'}; s.gold = 3;
    window.__TR.closed = false; window.__TR.m.openSell(__main.engine, {shop: 'fenn-store'}).then(() => { window.__TR.closed = true; }); return 1`);
  await g.wait(300);
  const N = await g.ev(`const it = __main.engine.content.items; return Object.fromEntries(['dagger', 'potion-of-healing', 'thornreach-penny', 'club', 'fathers-note', 'carved-knight'].map((k) => [k, [it[k].name, Math.floor((it[k].cost_gp || 0) / 2)]]))`);
  must(await top() === 'page:sell', `selling is the top mode, "page:sell" (got ${await top()})`);
  t = await texts();
  must(t.includes('MY BAG') && t.includes('3 gp'), `the title is MY BAG and the side his gold (drawn ${J(t)})`);
  const names = [];
  for (let i = 0; i < 4; i++) { names.push(await line(0)); await press('right'); }
  must(names[0] === N.dagger[0] && names[1] === N['potion-of-healing'][0] + ' x2' && names[2] === N['thornreach-penny'][0],
    `only what a shop pays for and he is not wearing: dagger, draughts, penny (not the club, the note or the knight) (got ${J(names)})`);
  for (let i = 0; i < 6; i++) await press('left');
  must(await line(1) === `Mabel pays ${N.dagger[1]} gp.` && await line(2) === 'A sell   START look closer   B leave', `the strip: "Mabel pays ${N.dagger[1]} gp." and "A sell" (got "${await line(1)}" / "${await line(2)}")`);
  await press('a');
  must(await line(0) === `Sell the ${N.dagger[0]} to Mabel for ${N.dagger[1]} gp?` && await line(2) === 'A yes   B no', `A asks "Sell the ${N.dagger[0]} to Mabel for ${N.dagger[1]} gp?" (got "${await line(0)}" / "${await line(2)}")`);
  await press('a');
  s = await st();
  must(s.gold === 3 + N.dagger[1] && !s.bag.dagger, `yes sells it (gold ${s.gold}, bag ${J(s.bag)})`);
  must(await line(0) === N['potion-of-healing'][0] + ' x2', `the dagger is gone; the cursor is on the next thing (got "${await line(0)}")`);
  await press('a', 'a');
  s = await st();
  must(s.gold === 3 + N.dagger[1] + N['potion-of-healing'][1] && s.bag['potion-of-healing'] === 1, `one draught sold of two (gold ${s.gold}, bag ${J(s.bag)})`);
  must(await line(1) === `Sold the ${N['potion-of-healing'][0]} for ${N['potion-of-healing'][1]} gp.`, `the strip says so (got "${await line(1)}")`);
  await press('b'); await g.wait(300);
  must(await g.ev('return window.__TR.closed') && await top() !== 'page:sell', 'B leaves');
  must((await g.errors).length === 0, `no page errors (${J(await g.errors)})`);
} catch (x) { if (x.message !== 'stop') must(false, x.stack); }
clearTimeout(dog); await g.close();
console.log(failed ? `${STEP}: ${failed} failed` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
