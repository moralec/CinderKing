// step 656 (pages/items.js): node plans/v2-pages-b/tests/step-656.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-656: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-656: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-pages-b/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine, texts, find, F} = await import(pathToFileURL(asset('../tests/engine.mjs')).href);
const I = await load('pages/items.js');
for (const f of ['openItems', 'openGear']) must(typeof I[f] === 'function', `pages/items.js must export ${f}`);
const e = await mkEngine(); e.state.hero.worn = {weapon: 'rapier'}; e.state.bag = {'potion-of-healing': 1, 'fathers-note': 1, torch: 1, shield: 1, 'leather-armor': 1};
const p = I.openGear(e); let closed = false; p.then(() => { closed = true; }); for (let i = 0; i < 10; i++) await F.flush();
must(e.input.top() && e.input.top().name === 'page:gear', `openGear pushes the mode "page:gear" (top: ${JSON.stringify(e.input.top() && e.input.top().name)})`);
must(e.hud.calls[0] === 'hide', 'the HUD is hidden');
const t = find(e, /^Gear$/); must(t && t.x === 20 && t.y === 16, `the title "Gear" (texts.menu.gear) at [20, 16] (got ${JSON.stringify(t)})`);
const listed = () => texts(e).filter((x) => x.x === 20 && x.y >= 32 && x.y < 176).map((x) => x.str);
must(same(listed(), [' Worn', '>Rapier', ' Bag', ' Leather Armor', ' Shield']), `Gear lists only what is worn and what can be worn (a slot, or kind weapon, armor or shield): no potion, note or torch (got ${JSON.stringify(listed())})`);
e.input.press('down'); await F.flush(); e.input.press('a'); for (let i = 0; i < 5; i++) await F.flush();
must(e.state.hero.worn.armor === 'leather-armor' && same(e.triggers.fired, [{kind: 'wear', detail: {item: 'leather-armor'}}]) && e.actors.outfits.length === 1, 'A on Gear wears as on Items (the trigger fired, the outfit set)');
e.input.press('b'); for (let i = 0; i < 5; i++) await F.flush();
must(closed && e.draw.live().length === 0 && texts(e).length === 0 && e.input.top().name === 'walk', 'B closes Gear and frees all it drew');
// Items still lists everything
const e2 = await mkEngine(); e2.state.bag = {'potion-of-healing': 1, shield: 1};
const p2 = I.openItems(e2); for (let i = 0; i < 10; i++) await F.flush();
must(texts(e2).some((x) => /Potion of Healing/.test(x.str)) && e2.input.top().name === 'page:items', 'openItems still lists the potion, in the mode "page:items"');
e2.input.press('b'); await p2;
// in the browser: the real keys and the real drawing layer
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const st = await B.openStage();
try {
  await st.ev(`const I = await __stage.use('pages/items.js'); const s = __stage.engine.state; s.hero.worn = {weapon: 'rapier'}; s.bag = {'potion-of-healing': 2, 'leather-armor': 1, torch: 1}; s.hero.hp = 4;
    window.__closed = false; I.openItems(__stage.engine).then(() => { window.__closed = true; });`);
  await st.wait(300);
  const words = async () => st.ev(`return __stage.engine.text.drawn().map((t) => t.text)`);
  let w = await words();
  must(w.includes('>Rapier') && w.includes(' Potion of Healing x2') && w.includes('A: take off'), `the Items page is drawn (drawn: ${JSON.stringify(w)})`);
  const shot = await st.shot();
  must(B.near(shot.at(300, 100), [248, 248, 232], 8) && B.near(shot.at(300, 230), [248, 248, 232], 8), `the panel and the box are cream (${shot.at(300, 100).slice(0, 3)}, ${shot.at(300, 230).slice(0, 3)})`);
  const rows = await st.ev(`return __stage.engine.text.drawn().filter((t) => t.text !== "" && t.x >= 20 && t.y >= 32 && t.y < 176).map((t) => [t.text, t.x, t.y, t.x + t.w])`);
  must(rows.length >= 6 && rows.every((r) => r[1] >= 8 && r[3] <= 312), `every row inside the panel (rows ${JSON.stringify(rows)})`);
  await st.press('ArrowDown'); await st.wait(120); await st.press('Space'); await st.wait(200);
  must(await st.ev(`return __stage.engine.state.hero.worn.armor === 'leather-armor' && __stage.fired.length === 1 && __stage.outfits.slice(-1)[0] === 'rowan-1'`), 'ArrowDown then Space (A) wears the leather armour: trigger fired, outfit "rowan-1"');
  for (let i = 0; i < 6 && !(await words()).includes('>Potion of Healing x2'); i++) { await st.press('ArrowDown'); await st.wait(100); }
  await st.press('Space'); await st.wait(200);
  must(await st.ev(`return __stage.engine.state.bag['potion-of-healing'] === 1 && __stage.engine.state.hero.hp > 4`), 'Space on the potion drinks it');
  w = await words(); must(w.some((s) => /^You drink it\. HP \d+\/12\.$/.test(s)), `the drink is told (drawn: ${JSON.stringify(w)})`);
  await st.press('Escape'); await st.wait(200);
  must(await st.ev('return window.__closed && __stage.top() === "walk" && __stage.engine.draw.drawn().length === 0 && __stage.engine.text.drawn().length === 0'), 'Escape (B) closes the page and leaves nothing drawn');
  must(!st.errors.length, `no errors on the page: ${st.errors.join('; ')}`);
} finally { await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-656: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'pages/items.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'pages/items.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-656: pages/items.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-656' : 'PASS step-656'); process.exit(failed ? 1 : 0);
