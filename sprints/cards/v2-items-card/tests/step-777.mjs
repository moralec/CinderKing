// step 777 (pages/shop.js): node plans/v2-items-card/tests/step-777.mjs   (in the build folder; exit 0 = pass; about 20 s)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-777: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-777: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-items-card/assets', rel);
const dog = setTimeout(() => { console.log('FAIL step-777: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
let g = null;
try {
const {mkEngine, texts, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/engine.mjs')).href);
const SH = await load('pages/shop.js');
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
const press = async (e, k) => { e.input.press(k); await flush(); };
const L = (e) => e.content.layouts.shop;
const cursorOn = (e) => { const t = texts(e).find((t) => t.x === L(e).list[0] && t.str.startsWith('>')); return t ? t.str.slice(1).replace(/\s+\d+$/, '').trim() : null; };
const line = (e, k) => { const t = texts(e).find((t) => t.x === L(e).lines[k][0] && t.y === L(e).lines[k][1]); return t ? t.str : ''; };
const goto = async (e, name) => { for (let i = 0; i < 14 && !(cursorOn(e) || '').startsWith(name); i++) await press(e, 'down'); must((cursorOn(e) || '').startsWith(name), `the cursor reaches "${name}" (on ${cursorOn(e)})`); };
const e = await mkEngine(); const s = e.state; s.gold = 215; s.bag = {dagger: 1};
const p = SH.openShop(e, {shop: 'fenn-store'}); let closed = false; p.then(() => { closed = true; }); await flush();
must(e.input.top().name === 'page:shop', 'the shop is open');
must(line(e, 1) === '', `line 1 no longer says what a ware changes (got "${line(e, 1)}")`);
await goto(e, 'Shield');
must(line(e, 1) === '', 'not after a move either');
await press(e, 'a');
must(e.input.top().name === 'page:card' && e.input.names().includes('page:shop'), `A on a ware opens its item card over the shop (modes ${JSON.stringify(e.input.names())})`);
const tx = texts(e).map((t) => t.str);
must(tx.includes('Gold 215 → 205') && tx.includes('A buy 10 gp  B back') && tx.includes('empty → Shield') && tx.includes('Foes need 2 more to hit you.'), `the shield's card in the buy context (texts ${JSON.stringify(tx.filter((x) => /Gold|buy|Shield|Foes/.test(x)))})`);
must(!tx.some((x) => /^Buy Shield for/.test(x)), 'no "Buy Shield for 10 gp?" question any more');
await press(e, 'b');
must(e.input.top().name === 'page:shop' && s.gold === 215 && !s.bag.shield && !closed, 'B on the card goes back to the list; nothing bought; the shop still open');
await press(e, 'a'); await press(e, 'a');
must(s.bag.shield === 1 && s.gold === 205, `A on the card buys the shield (bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
must(line(e, 0) === 'Bought Shield.' && e.input.top().name === 'page:shop', `the shop says "Bought Shield." (got "${line(e, 0)}")`);
must(texts(e).some((t) => t.str === '205 gp'), 'the gold shown again');
// too little gold: the card cannot buy
s.gold = 3; await press(e, 'down'); await press(e, 'up');
await press(e, 'a');
must(texts(e).some((t) => t.str === 'Not enough gold.  B back'), 'with 3 gp the card says "Not enough gold.  B back"');
await press(e, 'a');
must(e.input.top().name === 'page:card' && s.gold === 3 && s.bag.shield === 1, 'and A does nothing');
await press(e, 'b');
// Sell: the dagger
await press(e, 'right'); await goto(e, 'Dagger');
await press(e, 'a');
must(e.input.top().name === 'page:card' && texts(e).some((t) => t.str === 'A sell for 1 gp  B back') && texts(e).some((t) => t.str === 'Gold 3 → 4'), 'A on the Sell list opens the dagger\'s card in the sell context');
await press(e, 'a');
must(!s.bag.dagger && s.gold === 4 && line(e, 0) === 'Sold Dagger for 1 gp.', `A on the card sells it (bag ${JSON.stringify(s.bag)}, gold ${s.gold}, line "${line(e, 0)}")`);
await press(e, 'left');
await press(e, 'b');
must(closed && e.draw.live().length === 0 && e.input.top().name === 'walk', 'B on the list closes the shop');
// the real game: Space on the shield shows the approved card; Space buys
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/pics.mjs')).href);
g = await openReal(); await g.idle(10000);
await g.ev(`const e = __main.engine; e.state.hero.worn = {}; e.state.bag = {}; e.state.gold = 560;
  const S = await import('/pages/shop.js?t=' + Date.now()); window.__shop = 'open'; S.openShop(e, {shop: 'fenn-store'}).then(() => { window.__shop = 'closed'; }, (x) => { window.__shop = 'threw ' + x.message; }); return 1;`);
await g.wait(400);
for (let i = 0; i < 5; i++) { await g.press('ArrowDown'); await g.wait(90); }
await g.press('Space'); await g.wait(500);
const shot = await PX.shot(g), ref = PX.mock(asset('14-shield-buy.png'), 4);
const pts = [[2, 2], [318, 238], [160, 55], [160, 110], [160, 177], [300, 20], [300, 100], [250, 170], [300, 230], [200, 45]];
const bad = pts.filter(([x, y]) => !PX.near(shot.at(x, y), ref.at(x, y), 24));
must(!bad.length, `the shield's card from the shop is the approved 14-shield-buy.png (differs at ${bad.map(([x, y]) => `(${x},${y}) ${shot.at(x, y).slice(0, 3)} vs ${ref.at(x, y).slice(0, 3)}`).join('; ')})`);
const dr = await g.ev('return __main.engine.text.drawn().map((t) => t.text);');
must(dr.includes('Gold 560 → 550') && dr.includes('A buy 10 gp  B back'), `the card's money row and keys (drawn ${JSON.stringify(dr.filter((x) => /Gold|buy/.test(x)))})`);
await g.press('Space'); await g.wait(400);
const st = await g.ev('const e = __main.engine; return {bag: e.state.bag, gold: e.state.gold, top: e.input.top().name};');
must(st.bag.shield === 1 && st.gold === 550 && st.top === 'page:shop', `Space on the card buys the shield (got ${JSON.stringify(st)})`);
await g.press('Escape'); await g.wait(300);
must(await g.ev('return window.__shop === "closed"'), 'Escape closes the shop');
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-777: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/shop.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-777: pages/shop.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-777' : 'PASS step-777'); process.exit(failed ? 1 : 0);
