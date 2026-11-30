// step 658 (pages/shop.js): node plans/v2-pages-b/tests/step-658.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-658: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-658: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const S = await load('pages/shop.js');
must(typeof S.openShop === 'function', 'pages/shop.js must export openShop');
const e = await mkEngine(); e.state.gold = 5; e.state.hero.worn = {weapon: 'rapier'}; e.state.bag = {torch: 2, dagger: 1, 'potion-of-healing': 1};
const p = S.openShop(e, {shop: 'fenn-store'}); for (let i = 0; i < 10; i++) await F.flush();
const listed = () => texts(e).filter((x) => x.x === 20 && x.y >= 32 && x.y < 176).map((x) => x.str);
const line = (i) => { const l = texts(e).find((x) => x.x === 14 && x.y === [197, 209, 221][i]); return l ? l.str : ''; };
const title = () => (texts(e).find((x) => x.x === 20 && x.y === 16) || {}).str;
const gold = () => (texts(e).find((x) => / gp$/.test(x.str) && x.y === 16) || {}).str;
const press = async (k) => { e.input.press(k); for (let i = 0; i < 5; i++) await F.flush(); };
const go = async (name) => { for (let i = 0; i < 14 && !(listed().find((s) => s[0] === '>') || '').startsWith('>' + name); i++) await press('down'); must((listed().find((s) => s[0] === '>') || '').startsWith('>' + name), `set-up: the cursor reaches ${name}`); };
must(line(2) === 'Right: sell  Left: buy  B: leave', `the third line shows the keys (texts.shop.keys) (got ${JSON.stringify(line(2))})`);
must(line(1) === '', 'a ware that cannot be worn shows no comparison');
await go('Leather Armor'); must(line(1) === 'AC 12 -> 13', `a ware that can be worn shows what it changes, as on the Items page: "AC 12 -> 13" (got ${JSON.stringify(line(1))})`);
await go('Shield'); must(line(1) === 'AC 12 -> 14', `the shield: "AC 12 -> 14" (got ${JSON.stringify(line(1))})`);
await go('Rapier'); must(line(1) === 'No change.', `the rapier he already wields: texts.items.same (got ${JSON.stringify(line(1))})`);
await press('a'); must(/^Buy Rapier/.test(line(0)), 'set-up: a question asked');
await press('right');
must(title() === 'Sell', `Right shows the Sell list (title texts.shop.sell) (got ${JSON.stringify(title())})`);
const row = (name, price) => name.padEnd(34 - String(price).length) + String(price);
const want = [row('Dagger', 1), row('Potion of Healing', 25), row('Torch x2', 0)];
must(same(listed().map((s) => s.slice(1)), want), `the Sell list: what is in the bag (not what is worn), by name with counts, each with its sell price (half, rounded down) (want ${JSON.stringify(want)}, got ${JSON.stringify(listed())})`);
must(line(0) === '' && line(1) === '', 'switching lists drops the question and the comparison');
await press('a');
must(!e.state.bag.dagger && e.state.gold === 6, `A sells at once: the dagger gone, 1 gp more (bag ${JSON.stringify(e.state.bag)}, gold ${e.state.gold})`);
must(line(0) === 'Sold Dagger for 1 gp.', `texts.shop.sold (got ${JSON.stringify(line(0))})`);
must(gold() === '6 gp' && !listed().some((s) => /Dagger/.test(s)), `the gold and the list are written again (gold ${gold()}, list ${JSON.stringify(listed())})`);
await go('Torch'); await press('a');
must(e.state.bag.torch === 2 && line(0) === 'You cannot sell that.', `a thing worth nothing cannot be sold (texts.shop.cant_sell) (line ${JSON.stringify(line(0))})`);
await press('left');
must(title() === 'Buy' && listed().length === 12 && /Rope/.test(listed()[0] + listed()[1]), `Left goes back to the wares (title ${title()}, list ${JSON.stringify(listed().slice(0, 2))})`);
await press('b'); await p;
// nothing to sell
const e2 = await mkEngine(); const p2 = S.openShop(e2, {shop: 'fenn-store'}); for (let i = 0; i < 10; i++) await F.flush();
e2.input.press('right'); await F.flush();
const l2 = texts(e2).filter((x) => x.x === 20 && x.y >= 32 && x.y < 176).map((x) => x.str);
must(same(l2, ['Nothing here.']), `an empty bag: the Sell list has no rows and texts.items.empty at the list's corner (got ${JSON.stringify(l2)})`);
e2.input.press('a'); e2.input.press('b'); await p2;
// in the browser
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const st = await B.openStage();
try {
  await st.ev(`const S = await __stage.use('pages/shop.js'); __stage.engine.state.gold = 15; window.__closed = false; S.openShop(__stage.engine, {shop: 'fenn-store'}).then(() => { window.__closed = true; });`);
  await st.wait(300);
  const rows = await st.ev(`return __stage.engine.text.drawn().filter((t) => t.text !== "" && t.x >= 20 && t.y >= 32 && t.y < 176).map((t) => [t.text, t.x, t.y, t.x + t.w])`);
  must(rows.length === 12 && rows.every((r) => r[3] <= 312), `twelve wares, every row inside the panel (rows ${JSON.stringify(rows.slice(0, 3))})`);
  for (let i = 0; i < 5; i++) { await st.press('ArrowDown'); await st.wait(80); }
  await st.press('Space'); await st.wait(120); await st.press('Space'); await st.wait(150);
  must(await st.ev(`return __stage.engine.state.bag.dagger === 1 && __stage.engine.state.gold === 13`), 'with the keys: five down, A, A buys the dagger for 2 gp');
  await st.press('ArrowRight'); await st.wait(150);
  const w = await st.ev(`return __stage.engine.text.drawn().map((t) => t.text)`);
  must(w.includes('Sell') && w.some((s) => /^>Dagger +1$/.test(s)), `ArrowRight shows the Sell list (drawn ${JSON.stringify(w)})`);
  const shot = await st.shot(); must(B.near(shot.at(300, 120), [248, 248, 232], 8), 'the panel is cream');
  await st.press('Escape'); await st.wait(200);
  must(await st.ev('return window.__closed && __stage.top() === "walk" && __stage.engine.text.drawn().length === 0'), 'Escape (B) leaves the shop and nothing is drawn');
  must(!st.errors.length, `no errors on the page: ${st.errors.join('; ')}`);
} finally { await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-658: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/shop.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/shop.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-658: pages/shop.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-658' : 'PASS step-658'); process.exit(failed ? 1 : 0);
