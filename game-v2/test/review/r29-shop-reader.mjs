// Review 6: pages/shop.js and pages/reader.js on the card's engine (Node stand-ins, real core files).
// Shop: the second line (what a ware changes) is written at opening and on going back to Buy; gold shown rounded down while kept to the
// hundredth; buying at 0.1 gp; not enough gold; a shop with no wares does not throw. Reader: B in a chapter goes back with the cursor on
// that chapter; the cover pushes its mode before its picture loads (the map's walk mode got the arrows meanwhile).
// Run from the build folder: node test/review/r29-shop-reader.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('review-r29-shop-reader');
const E = await import(pathToFileURL(path.resolve('plans/v2-pages-b/tests/engine.mjs')).href); const F = E.F;
const Sp = await load('pages/shop.js'), R = await load('pages/reader.js');
const settle = async () => { for (let i = 0; i < 6; i++) await F.flush(); };
const lineAt = (e, k) => { const [x, y] = e.content.layouts.shop.lines[k]; const t = E.texts(e).find((h) => h.x === x && h.y === y); return t ? t.str : ''; };
const goldShown = (e) => (E.texts(e).find((t) => / gp$/.test(t.str) && t.right) || {}).str;

// --- shop: the comparison line from the opening; the first ware here is gear
let e = await E.mkEngine();
e.content.shops['test-armoury'] = {keeper: 'mabel-fenn', wares: ['leather-armor', 'club', 'torch']};
let p = Sp.openShop(e, {shop: 'test-armoury'}); await settle();
const I = e.content.texts.items;
T.must(/->/.test(lineAt(e, 1)) || lineAt(e, 1) === I.same, `at opening the second line says what the first ware (Leather Armor) changes (got "${lineAt(e, 1)}")`);
e.input.press('right'); await settle(); e.input.press('left'); await settle();
T.must(/->/.test(lineAt(e, 1)) || lineAt(e, 1) === I.same, `back on Buy, the second line is written again (got "${lineAt(e, 1)}")`);
// gold kept to the hundredth, shown rounded down; a club costs 1 gp since 27 Nov (author: weapons never under 1 gp): buy it twice
e.state.gold = 1.25;
e.input.press('down'); await settle(); e.input.press('a'); await settle(); e.input.press('a'); await settle();
T.must(e.state.gold === 0.25 && e.state.bag.club === 1, `a club at 1 gp is bought from 1.25 gp: 0.25 left (got ${e.state.gold})`);
T.must(goldShown(e) === '0 gp', `the gold is shown rounded down: "0 gp" (got "${goldShown(e)}")`);
e.input.press('a'); await settle(); e.input.press('a'); await settle(); e.input.press('a'); await settle(); e.input.press('a'); await settle();
T.must(e.state.gold === 0.25 && e.state.bag.club === 1 && lineAt(e, 0) === e.content.texts.shop.poor, `then 0.25 gp is not enough: "${e.content.texts.shop.poor}" and nothing changes (gold ${e.state.gold}, line "${lineAt(e, 0)}")`);
e.input.press('b'); await p;
T.must(e.text.live().length === 0 && e.draw.live().length === 0, 'closing the shop frees everything it drew');
// a shop with no wares
e = await E.mkEngine(); e.content.shops.bare = {keeper: 'mabel-fenn', wares: []};
let threw = null; p = Sp.openShop(e, {shop: 'bare'}).catch((x) => { threw = x.message; }); await settle();
try { e.input.press('a'); e.input.press('a'); } catch (x) { threw = x.message; }
T.must(threw === null, `A in a shop with no wares does not throw (got ${threw})`);
for (let i = 0; i < 3 && e.input.top().name === 'page:shop'; i++) { e.input.press('b'); await settle(); }
await p;

// --- book: B while reading the second chapter goes back with the cursor on it
e = await E.mkEngine(); const id = Object.keys(e.content.pack.texts)[0]; const book = e.content.pack.texts[id];
p = R.openBook(e, {text: id}); await settle();
e.input.press('down'); await settle(); e.input.press('a'); await settle(); e.input.press('b'); await settle();
const cur = E.texts(e).find((t) => t.str.startsWith(e.content.layouts.parts.cursor));
T.must(cur && cur.str.slice(1) === book.chapters[1].title, `B goes back to the chapters with the cursor on the chapter just read (got "${cur && cur.str}")`);
e.input.press('b'); await p;

// --- cover: its mode is pushed before the picture loads
e = await E.mkEngine(); const walkKeys = []; e.input.top().press = (k) => walkKeys.push(k);
let release; const orig = e.screen.loadImage.bind(e.screen); e.screen.loadImage = (k, u) => new Promise((r) => { release = () => orig(k, u).then(r); });
p = R.openCover(e, {id: e.content.covers.covers[0].id}); await settle();
e.input.press('right'); e.input.press('a');
T.must(walkKeys.length === 0, `while the cover's picture loads the map gets no keys (walk got ${JSON.stringify(walkKeys)})`);
T.must(e.hud.calls[0] === 'hide', `and the HUD is hidden from the start (hud ${JSON.stringify(e.hud.calls)})`);
release(); await settle();
T.must(e.input.top().name === 'page:cover', 'the cover is open when its picture is in');
for (let i = 0; i < 12 && e.input.top().name === 'page:cover'; i++) { e.input.press('a'); await settle(); }
await p;
T.must(e.text.live().length === 0 && e.draw.live().length === 0, 'closing the cover frees everything it drew');
// a picture that fails: the mode does not stay on the stack
e = await E.mkEngine(); e.screen.loadImage = () => Promise.reject(new Error('404'));
threw = null; await R.openCover(e, {id: e.content.covers.covers[0].id}).catch((x) => { threw = x.message; });
T.must(threw && e.input.top().name === 'walk', `a cover whose picture fails rejects and leaves the walk mode on top (got ${threw}, top ${e.input.top().name})`);
T.end();
