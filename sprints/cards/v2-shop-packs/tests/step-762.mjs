// step 762 (pages/shop.js): node plans/v2-shop-packs/tests/step-762.mjs   (in the build folder; exit 0 = pass; about 20 s)
// The real game (main.js on game-v2's own data) in headless Chromium, through test/review/_game.mjs and the suite's harness and
// driver; the shop page's layout and words come from plans/v2-shop-packs/assets/shop-words.json (the real data has none yet), and
// Mabel's wares are set to the packs of step 763 (the data step comes after this one). Real keys: arrows, Space (A), Escape (B).
// Updated for card V2IC (27 Nov): A on a ware opens the item card and A on the card buys (the ask-twice question is gone).
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-762: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (!fs.existsSync(path.resolve(process.cwd(), 'pages/shop.js'))) { console.log('FAIL step-762: pages/shop.js is missing'); process.exit(1); }
const dog = setTimeout(() => { console.log('FAIL step-762: the page froze (no answer in 90 s)'); process.exit(1); }, 90000);
let g = null;
try {
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
g = await openReal();
await g.idle(10000);
await g.ev(`const e = __main.engine, c = e.content, w = await (await fetch('/plans/v2-shop-packs/assets/shop-words.json')).json();
  c.layouts.shop = w.layouts.shop; c.texts.shop = Object.assign({}, w.texts.shop, c.texts.shop); c.texts.items = c.texts.items || w.texts.items;
  c.shops['fenn-store'].wares = ['dagger', 'club', 'quarterstaff', 'shortbow', 'leather-armor', 'shield', 'rope-hempen-50-feet',
    {id: 'torch', pack: 10}, {id: 'rations-1-day', pack: 2}, 'potion-of-healing'];
  e.state.gold = 3.37; e.state.bag = {};
  const S = await import('/pages/shop.js?t=' + Date.now());
  window.__done = false; S.openShop(e, {shop: 'fenn-store'}).then(() => { window.__done = true; }, (x) => { window.__done = 'threw ' + x.message; }); return 1;`);
await g.wait(400);
const L = await g.ev('return __main.engine.content.layouts.shop;'), T = await g.ev('return __main.engine.content.texts.shop;');
const drawn = () => g.ev('return __main.engine.text.drawn().map((t) => ({s: t.text, x: t.x, y: t.y}));');
const rows = async () => (await drawn()).filter((t) => t.x === L.list[0] && t.y >= L.list[1] && t.y < L.list[1] + L.list[3] && t.s !== "").map((t) => t.s);
const line = async (k) => { const t = (await drawn()).find((t) => t.x === L.lines[k][0] && t.y === L.lines[k][1]); return t ? t.s : ''; };
const gold = async () => { const t = (await drawn()).find((t) => t.y === L.gold.y && / gp$/.test(t.s)); return t ? t.s : ''; };
const st = () => g.ev('const s = __main.engine.state; return {gold: s.gold, bag: s.bag};');
const keys = async (...ks) => { for (const k of ks) { await g.press(k); await g.wait(90); } };
const row = (name, price) => name.padEnd(L.cols - String(price).length) + String(price);
const want = [['Dagger', 2], ['Club', 1], ['Quarterstaff', 1], ['Shortbow', 25], ['Leather Armor', 10], ['Shield', 10], ['Rope, hempen (50 feet)', 1],
  ['Torch (x10)', 1], ['Rations (1 day) (x2)', 1], ['Potion of Healing', 50]].map(([n, p], i) => (i === 0 ? '>' : ' ') + row(n, p));
const got = await rows();
must(same(got, want), `the Buy list: a pack's row says "Name (xN)", every price a whole gp (want ${JSON.stringify(want.slice(1, 3).concat(want.slice(7, 9)))}, got ${JSON.stringify(got.slice(1, 3).concat(got.slice(7, 9)))})`);
// the torches: 7 down, A opens the item card (card V2IC: it replaced the question), A on the card buys the whole pack
const texts = async () => (await drawn()).map((t) => t.s);
const top = () => g.ev('return __main.engine.input.top().name');
await keys(...Array(7).fill('ArrowDown'), 'Space');
let tx = await texts();
must(await top() === 'page:card' && tx.includes('Torch (x10)') && tx.includes('A buy 1 gp  B back') && tx.includes('Gear · 1 gp'),
  `the first A on the torches opens their card: "Torch (x10)", "Gear · 1 gp", "A buy 1 gp  B back" (top ${await top()}, texts ${JSON.stringify(tx.slice(0, 4))})`);
await keys('Space'); let s = await st(); let l = await line(0);
must(s.bag.torch === 10 && s.gold === 2.37, `A on the card buys the pack: 10 torches in the bag, 1 gp less (bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
must(l === T.bought.replace('{name}', 'Torch (x10)'), `and says "${T.bought.replace('{name}', 'Torch (x10)')}" (got "${l}")`);
must(await gold() === '2 gp', `the gold shown, rounded down: "2 gp" (got "${await gold()}")`);
// the rations (x2), one down
await keys('ArrowDown', 'Space', 'Space'); s = await st();
must(s.bag['rations-1-day'] === 2 && s.gold === 1.37, `rations (x2) for 1 gp: 2 in the bag (bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
// a club: a weapon, one at a time, 1 gp (the shop's price on the card, not the SRD's 0.1 gp)
await keys(...Array(7).fill('ArrowUp'), 'Space'); tx = await texts();
must(tx.includes('Club') && tx.includes('Simple weapon · 1 gp') && tx.includes('A buy 1 gp  B back'), `a club's card: alone, at 1 gp (texts ${JSON.stringify(tx.slice(0, 4))})`);
await keys('Space'); s = await st();
must(s.bag.club === 1 && s.gold === 0.37, `a club bought: one in the bag, 1 gp less (bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
// 0.37 gp cannot pay for a 1 gp pack: the card says so, A does nothing, B goes back to the list
await keys(...Array(6).fill('ArrowDown'), 'Space'); tx = await texts();
must(tx.includes('Not enough gold.  B back'), `with 0.37 gp the torches' card says "Not enough gold.  B back" (texts ${JSON.stringify(tx.slice(-3))})`);
await keys('Space'); s = await st();
must(await top() === 'page:card' && s.bag.torch === 10 && s.gold === 0.37, `and A does nothing (top ${await top()}, bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
await keys('Escape');
must(await top() === 'page:shop', `B on the card goes back to the list (top ${await top()})`);
// Sell and back: the Buy rows are the pack rows again
await keys('ArrowRight', 'ArrowLeft');
must(same(await rows(), want), `back on Buy from Sell, the rows say the packs again (got ${JSON.stringify((await rows()).slice(7, 9))})`);
await keys('Escape'); await g.wait(300);
const done = await g.ev('return window.__done'), topNow = await top();
must(done === true && topNow === 'walk', `Escape closes the shop, the walk mode on top (done ${done}, top ${topNow})`);
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL step-762: ${e && e.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/shop.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-762: pages/shop.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-762' : 'PASS step-762'); process.exit(failed ? 1 : 0);
