// step 774 (pages/itemcard.js): node plans/v2-items-card/tests/step-774.mjs   (in the build folder; exit 0 = pass; about 30 s)
// Node with stand-ins first, then the real game (main.js on the build folder's data) in headless Chromium through
// test/review/_game.mjs and the suite's harness and driver: the dagger's card against the approved 08-dagger-card.png.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-774: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-774: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await Promise.race([p.then(() => 'resolved'), new Promise((ok) => setTimeout(() => ok('pending'), 1500))]); return false; } catch (e) { return re.test(e && e.message); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-items-card/assets', rel);
const dog = setTimeout(() => { console.log('FAIL step-774: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
let g = null;
try {
const {mkEngine, texts, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/engine.mjs')).href);
const P = await load('pages/itemcard.js');
must(typeof P.openItemCard === 'function', 'pages/itemcard.js must export openItemCard');
const setup = (e) => { e.state.hero.worn = {weapon: 'rapier'}; e.state.bag = {dagger: 1, 'potion-of-healing': 2, 'brass-key': 1}; e.state.gold = 215; };
const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
// an unknown item rejects before anything is pushed or drawn
const e0 = await mkEngine(); setup(e0);
must(await rejects(P.openItemCard(e0, {id: 'no-such'}), /no-such/), 'an unknown item rejects naming it');
must(e0.input.top().name === 'walk' && e0.draw.live().length === 0, 'and nothing was pushed or drawn');
// the dagger's card from the bag
const e = await mkEngine(); setup(e);
const p = P.openItemCard(e, {id: 'dagger'}); let res = 'open'; p.then((v) => { res = v; }); await flush();
must(e.input.top() && e.input.top().name === 'page:card', `the mode "page:card" is pushed (top ${JSON.stringify(e.input.top() && e.input.top().name)})`);
must(e.hud.calls[0] === 'hide', 'the HUD is hidden');
const live = e.draw.live();
must(live.every((h) => h.layer === 'page'), 'everything is on the layer "page"');
const bg = live[0]; must(bg && bg.kind === 'rect' && bg.x === 0 && bg.y === 0 && bg.w === 320 && bg.h === 240 && bg.colour === 0xb8d890, `first the light green ground over the screen (layouts.card.ground) (got ${JSON.stringify(bg && [bg.kind, bg.w, bg.h, bg.colour])})`);
const boxes = live.filter((h) => h.kind === 'box').map((h) => [h.x, h.y, h.w, h.h]);
must(same(boxes, [[5, 5, 310, 48], [5, 58, 310, 50], [5, 113, 310, 62], [5, 180, 310, 55]]), `the four cream boxes of layouts.card.panels (got ${JSON.stringify(boxes)})`);
must(live.filter((h) => h.kind === 'box').every((h) => h.style.fill === 0xf8f8e8), 'the boxes are cream (layouts.parts.card)');
must(!live.some((h) => h.kind === 'image'), 'the dagger has no picture (no icon of its own, none for its kind): none is drawn');
const at = (str, x, y, ink) => { const t = texts(e).find((t) => t.str === str && t.x === x && t.y === y); must(t && (ink === undefined || t.ink === ink), `"${str}" at [${x}, ${y}]${ink ? ' in ' + ink : ''} (got ${JSON.stringify(texts(e).find((t) => t.str === str))})`); };
const ink = '#203020', soft = '#587058';
at('Dagger', 62, 14, ink); at('Simple weapon · 2 gp', 62, 31, soft);
at('1d4 piercing damage.', 15, 65); at('Finesse, light, thrown 20/60.', 15, 77); at('Weighs 1 lb. One in the bag.', 15, 89);
at('ROWAN', 15, 120, soft); at('NOW', 95, 120, soft); at('WITH IT', 195, 120, soft);
at('E Rapier → Dagger', 15, 133); at('Attack', 15, 145); at('+5', 95, 145); at('+5', 195, 145); at('Damage', 15, 157); at('1d8+3', 95, 157); at('1d4+3', 195, 157);
at('↓', 295, 157, '#c03828');
must(!texts(e).some((t) => t.str === '↑' || (t.str === '↓' && t.y !== 157)), 'only the damage row has a mark');
at('A hit does 2 less on average.', 15, 188); at('Worth 2 gp; sells for 1.', 15, 203, ink); at('A wield  B back', 15, 218);
e.input.press('up'); e.input.press('left'); await flush();
must(res === 'open', 'arrows do nothing on the card');
e.input.press('a'); await flush();
must(res === true, `A on a card that can do its thing resolves true (got ${res})`);
must(e.draw.live().length === 0 && texts(e).length === 0 && e.input.top().name === 'walk' && e.hud.calls[e.hud.calls.length - 1] === 'show', 'and the card is freed, its mode off, the HUD back');
// the potion at full HP: its picture at twice its size; A does nothing (it is kept); B resolves false
const e2 = await mkEngine(); setup(e2);
const p2 = P.openItemCard(e2, {id: 'potion-of-healing'}); let r2 = 'open'; p2.then((v) => { r2 = v; }); await flush();
const img = e2.draw.live().find((h) => h.kind === 'image');
must(img && img.key === 'ui:potion' && img.x === 17 && img.y === 13 && img.opts && img.opts.scale === 2, `the potion's picture "ui:potion" at [17, 13] at scale 2 (got ${JSON.stringify(img && [img.key, img.x, img.y, img.opts])})`);
must(e2.screen.calls.some((c) => c.kind === 'image' && c.key === 'ui:potion' && c.url === 'assets/ui/potion.png'), 'loaded from assets/ui/potion.png');
const t2 = texts(e2).map((t) => t.str);
for (const s of ['HP', '12/12', 'AFTER', 'HP is full: it is kept.', 'In a fight: Item, then A.', 'A drink  B back']) must(t2.includes(s), `the potion's card says "${s}" (texts ${JSON.stringify(t2)})`);
e2.input.press('a'); await flush(); must(r2 === 'open', 'A on a potion at full HP does nothing (can is false)');
e2.input.press('b'); await flush(); must(r2 === false && e2.draw.live().length === 0, `B resolves false and frees the card (got ${r2})`);
// buying with too little gold: the money row is red; A does nothing
const e3 = await mkEngine(); setup(e3); e3.state.gold = 3;
const p3 = P.openItemCard(e3, {id: 'shield', ctx: 'buy', price: 10}); let r3 = 'open'; p3.then((v) => { r3 = v; }); await flush();
const m3 = texts(e3).find((t) => t.str === 'Gold 3: 7 short.'); must(m3 && m3.ink === '#c03828' && m3.y === 203, `the money row in red (got ${JSON.stringify(m3)})`);
const u3 = texts(e3).find((t) => t.str === '↑'); must(u3 && u3.ink === '#308030' && u3.y === 145, `the AC row's mark up in green (got ${JSON.stringify(u3)})`);
e3.input.press('a'); await flush(); must(r3 === 'open', 'A cannot buy without the gold');
e3.input.press('b'); await flush();
// the brass key: Rowan's own words, no sentence
const e4 = await mkEngine(); setup(e4);
P.openItemCard(e4, {id: 'brass-key'}); await flush();
const t4 = texts(e4);
must(t4.some((t) => t.str === 'Quest item' && t.y === 31) && t4.some((t) => t.str === 'ROWAN' && t.y === 120) && t4.some((t) => t.y === 133 && /^It should open Father's old chest/.test(t.str)) && t4.some((t) => t.str === 'Not for sale: a quest item.' && t.y === 203) && t4.some((t) => t.str === 'B back' && t.y === 218),
  `the key's card: "Quest item", ROWAN, its use note, not for sale, B back (got ${JSON.stringify(t4.map((t) => [t.str, t.y]))})`);
must(!t4.some((t) => t.y === 188), 'no sentence row for a quest thing');
// the real game: the dagger's card against the approved picture
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/pics.mjs')).href);
g = await openReal(); await g.idle(10000);
await g.ev(`const e = __main.engine; e.state.hero.worn = {weapon: 'rapier'}; e.state.bag = {dagger: 1, 'potion-of-healing': 2}; e.state.gold = 215;
  const P = await import('/pages/itemcard.js?t=' + Date.now()); window.__card = 'open'; P.openItemCard(e, {id: 'dagger'}).then((v) => { window.__card = v; }, (x) => { window.__card = 'threw ' + x.message; }); return 1;`);
await g.wait(500);
const shot = await PX.shot(g), ref = PX.mock(asset('08-dagger-card.png'), 4);
const pts = [[2, 2], [318, 238], [160, 55], [160, 110], [160, 177], [2, 120], [300, 20], [300, 100], [250, 170], [300, 230], [200, 45]];
const bad = pts.filter(([x, y]) => !PX.near(shot.at(x, y), ref.at(x, y), 24));
must(!bad.length, `the card differs from the approved 08-dagger-card.png (its numbers x1.25) at ${bad.map(([x, y]) => `(${x},${y}) ${shot.at(x, y).slice(0, 3)} vs ${ref.at(x, y).slice(0, 3)}`).join('; ')}`);
const drawn = await g.ev('return __main.engine.text.drawn().map((t) => [t.text, t.x, t.y, t.w]);');
must(drawn.filter((t) => t[0]).every((t) => t[1] >= 12 && t[1] + t[3] <= 312), `every text inside the boxes (${JSON.stringify(drawn.filter((t) => t[1] + t[3] > 312))})`);
for (const s of ['Dagger', 'E Rapier → Dagger', '1d4+3', '↓', 'A wield  B back']) must(drawn.some((t) => t[0] === s), `"${s}" is drawn in the real game (drawn ${JSON.stringify(drawn.map((t) => t[0]))})`);
await g.press('Escape'); await g.wait(300);
must(await g.ev('return window.__card === false && __main.engine.input.top().name === "walk"'), 'Escape (B) closes the card in the real game');
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-774: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/itemcard.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/itemcard.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-774: pages/itemcard.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-774' : 'PASS step-774'); process.exit(failed ? 1 : 0);
