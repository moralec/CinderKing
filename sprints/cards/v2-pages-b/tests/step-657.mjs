// step 657 (pages/shop.js): node plans/v2-pages-b/tests/step-657.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-657: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-657: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const S = await load('pages/shop.js');
must(typeof S.openShop === 'function', 'pages/shop.js must export openShop');
const e0 = await mkEngine();
must(await rejects(S.openShop(e0, {shop: 'nowhere'}), /nowhere/), 'an unknown shop rejects naming it');
const e = await mkEngine(); e.state.gold = 15.75;
const p = S.openShop(e, {shop: 'fenn-store'}); let closed = false; p.then(() => { closed = true; });
for (let i = 0; i < 10; i++) await F.flush();
must(e.input.top() && e.input.top().name === 'page:shop', `openShop pushes the mode "page:shop" (top: ${JSON.stringify(e.input.top() && e.input.top().name)})`);
must(e.hud.calls[0] === 'hide', 'the HUD is hidden');
const live = e.draw.live(), box = (x, y, w, h) => live.find((b) => b.kind === 'box' && b.x === x && b.y === y && b.w === w && b.h === h);
must(box(8, 8, 304, 176) && box(8, 8, 304, 176).style.fill === 0xf8f8e8 && box(4, 190, 312, 46), 'the cream panel at layouts.shop.panel and the box at layouts.shop.box');
const t = find(e, /^Buy$/); must(t && t.x === 20 && t.y === 16, `the title "Buy" (texts.shop.buy) at [20, 16] (got ${JSON.stringify(t)})`);
const gold = () => texts(e).find((x) => / gp$/.test(x.str) && x.y === 16);
must(gold() && gold().str === '15 gp' && gold().right && gold().x === 300, `the gold "15 gp" (texts.shop.gold, rounded down) right-aligned at [300, 16] (got ${JSON.stringify(gold())})`);
const listed = () => texts(e).filter((x) => x.x === 20 && x.y >= 32 && x.y < 176).map((x) => x.str);
const ware = e.content.shops['fenn-store'].wares.map((id) => e.content.items[id]);
const want = ware.map((it, i) => (i === 0 ? '>' : ' ') + it.name.padEnd(34 - String(it.cost_gp).length) + String(it.cost_gp));
must(same(listed(), want), `each ware a row: the name, then the price at the row's end (name padded to layouts.shop.cols 34 letters less the price's) (want ${JSON.stringify(want.slice(0, 2))}..., got ${JSON.stringify(listed().slice(0, 2))}...)`);
const line = (i) => { const l = texts(e).find((x) => x.x === 14 && x.y === [197, 209, 221][i]); return l ? l.str : ''; };
const press = async (k) => { e.input.press(k); for (let i = 0; i < 5; i++) await F.flush(); };
const go = async (name) => { for (let i = 0; i < 14 && !(listed().find((s) => s[0] === '>') || '').startsWith('>' + name); i++) await press('down'); };
await go('Dagger');
await press('a');
must(line(0) === 'Buy Dagger for 2 gp?', `the first A asks (texts.shop.ask) (got ${JSON.stringify(line(0))})`);
must(!e.state.bag.dagger && e.state.gold === 15.75, 'nothing is bought on the first A');
await press('b');
must(line(0) === '' && !closed && !e.state.bag.dagger, 'B takes the question back (the line is cleared, the shop stays open, nothing bought)');
await press('a'); await press('a');
must(e.state.bag.dagger === 1 && e.state.gold === 13.75, `the second A buys: the dagger in the bag, 2 gp less (bag ${JSON.stringify(e.state.bag)}, gold ${e.state.gold})`);
must(line(0) === 'Bought Dagger.', `and says so (texts.shop.bought) (got ${JSON.stringify(line(0))})`);
must(gold().str === '13 gp', `the gold shown is written again, rounded down: "13 gp" (got ${gold() && gold().str})`);
await press('a'); await press('down'); await press('a');
must(e.state.bag.dagger === 1 && /^Buy /.test(line(0)), 'moving the cursor drops the question: the next A asks again, it does not buy');
await go('Chain Shirt'); await press('a'); await press('a');
must(line(0) === 'Not enough gold.' && !e.state.bag['chain-shirt'] && e.state.gold === 13.75, `a ware dearer than the gold: texts.shop.poor, nothing changes (line ${JSON.stringify(line(0))})`);
await press('b');
must(closed, 'B with no question asked closes the shop');
must(e.draw.live().length === 0 && texts(e).length === 0 && e.input.top().name === 'walk' && e.hud.calls[e.hud.calls.length - 1] === 'show', 'everything freed, the mode off the stack, the HUD back');
// buying with exactly the price leaves 0 gold
const e2 = await mkEngine(); e2.state.gold = 10;
const p2 = S.openShop(e2, {shop: 'fenn-store'}); for (let i = 0; i < 10; i++) await F.flush();
for (let i = 0; i < 6; i++) { e2.input.press('down'); await F.flush(); }
e2.input.press('a'); e2.input.press('a'); await F.flush();
must(e2.state.gold === 0 && e2.state.bag.shortsword === 1, `the shortsword (the seventh ware) for exactly 10 gp leaves 0 gold (gold ${e2.state.gold}, bag ${JSON.stringify(e2.state.bag)})`);
e2.input.press('b'); await p2;
} catch (e) { failed++; console.log(`FAIL step-657: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/shop.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/shop.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-657: pages/shop.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-657' : 'PASS step-657'); process.exit(failed ? 1 : 0);
