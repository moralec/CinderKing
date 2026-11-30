// step 776 (pages/items.js part 2): node plans/v2-items-card/tests/step-776.mjs   (in the build folder; exit 0 = pass; about 20 s)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-776: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-776: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-items-card/assets', rel);
const dog = setTimeout(() => { console.log('FAIL step-776: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
let g = null;
try {
const {mkEngine, texts, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/engine.mjs')).href);
const I = await load('pages/items.js');
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
const listRows = (e) => texts(e).filter((t) => t.x === 20 && t.y >= 32 && t.y < 176).map((t) => t.str);
const cursorOn = (e) => { const r = listRows(e).find((s) => s.startsWith('>')); return r ? r.slice(3).replace(/\s+(E|x\d+)$/, '').trim() : null; };
const line = (e, k) => { const t = texts(e).find((t) => t.x === 14 && t.y === [197, 209, 221][k]); return t ? t.str : ''; };
const goto = async (e, name) => { for (let i = 0; i < 12 && cursorOn(e) !== name; i++) { e.input.press('down'); await flush(); } must(cursorOn(e) === name, `the cursor reaches "${name}" (on ${cursorOn(e)})`); };
const press = async (e, k) => { e.input.press(k); await flush(); };
const e = await mkEngine(); const s = e.state;
s.hero.worn = {weapon: 'rapier'}; s.bag = {dagger: 1, 'potion-of-healing': 2, 'fathers-note': 1, 'brass-key': 1}; s.hero.hp = 3;
const p = I.openItems(e); let closed = false; p.then(() => { closed = true; }); await flush();
// A on the dagger opens its card; B on the card goes back with nothing changed
await goto(e, 'Dagger');
await press(e, 'a');
must(e.input.top() && e.input.top().name === 'page:card' && e.input.names().includes('page:items'), `A opens the item's card over the page (modes ${JSON.stringify(e.input.names())})`);
must(texts(e).some((t) => t.str === 'E Rapier → Dagger') && texts(e).some((t) => t.str === 'A wield  B back'), 'the dagger\'s own card is shown');
await press(e, 'b');
must(e.input.top().name === 'page:items' && !closed && s.hero.worn.weapon === 'rapier' && s.bag.dagger === 1, 'B on the card goes back to the list; nothing changed, the page still open');
must(!texts(e).some((t) => t.str === 'A wield  B back') && line(e, 0) === 'A: look  B: back', 'the card is gone; the box says the keys');
// A, A: wield the dagger
await press(e, 'a'); await press(e, 'a');
must(s.hero.worn.weapon === 'dagger' && s.bag.rapier === 1 && !s.bag.dagger, `A on the card wields the dagger; the rapier goes to the bag (worn ${JSON.stringify(s.hero.worn)}, bag ${JSON.stringify(s.bag)})`);
must(same(e.triggers.fired, [{kind: 'wear', detail: {item: 'dagger'}}]), `the wear trigger fires for the dagger (got ${JSON.stringify(e.triggers.fired)})`);
must(e.actors.outfits.length === 1, 'Rowan\'s outfit is set again');
must(listRows(e)[0].slice(1).startsWith('  Dagger') && listRows(e)[0].endsWith('E'), `the list again: the dagger worn on top with E (got ${JSON.stringify(listRows(e))})`);
must(e.input.top().name === 'page:items', 'back on the list');
// the potion, Rowan hurt: A, A drinks it
await goto(e, 'Potion of Healing');
await press(e, 'a'); await press(e, 'a');
must(s.bag['potion-of-healing'] === 1 && s.hero.hp > 3, `one potion drunk, HP up (bag ${JSON.stringify(s.bag)}, hp ${s.hero.hp})`);
must(/^You drink it\. HP \d+\/12\.$/.test(line(e, 0)), `the box says "You drink it. HP n/12." (got "${line(e, 0)}")`);
await press(e, 'down'); await press(e, 'up');
must(line(e, 0) === 'A: look  B: back' && line(e, 1) === '', 'an arrow puts the keys back in the box');
// at full HP the card's A does nothing: the potion is kept
s.hero.hp = null; await goto(e, 'Potion of Healing');
await press(e, 'a'); await press(e, 'a');
must(e.input.top().name === 'page:card' && s.bag['potion-of-healing'] === 1, 'at full HP, A on the potion\'s card does nothing (it is kept)');
await press(e, 'b');
// the note: A, A reads it on the box's lines
await goto(e, "Father's Note");
await press(e, 'a'); await press(e, 'a');
const note = (await load('core/textfit.js')).rows(e.content.items['fathers-note'].read, 37, 37, 0).map((r) => r.text);
must(same([line(e, 0), line(e, 1), line(e, 2)], [note[0] || '', note[1] || '', note[2] || '']), `the note is read on the box's lines (want ${JSON.stringify(note)}, got ${JSON.stringify([line(e, 0), line(e, 1), line(e, 2)])})`);
// the brass key: its card can only go back
await goto(e, 'Brass Key');
await press(e, 'a'); await press(e, 'a');
must(e.input.top().name === 'page:card', 'A on the key\'s card does nothing (B back only)');
await press(e, 'b');
// take the dagger off
await goto(e, 'Dagger');
await press(e, 'a');
must(texts(e).some((t) => t.str === 'A take off  B back'), 'the worn dagger\'s card says "A take off  B back"');
await press(e, 'a');
must(!s.hero.worn.weapon && s.bag.dagger === 1 && e.triggers.fired.length === 1 && e.actors.outfits.length === 2, `A takes it off: in the bag, no trigger, the outfit again (worn ${JSON.stringify(s.hero.worn)}, fired ${e.triggers.fired.length})`);
await press(e, 'b');
must(closed && e.draw.live().length === 0 && e.input.top().name === 'walk', 'B closes the Items page; everything freed');
// Gear: the same card, wear the shield
const e2 = await mkEngine(); e2.state.bag = {shield: 1, 'potion-of-healing': 1};
I.openGear(e2); await flush();
await press(e2, 'a');
must(e2.input.top().name === 'page:card' && texts(e2).some((t) => t.str === 'empty → Shield'), 'on Gear, A opens the shield\'s card');
await press(e2, 'a');
must(e2.state.hero.worn.shield === 'shield' && e2.input.top().name === 'page:gear', 'A on the card wears it; back on Gear');
// the real game, real keys: Space on the dagger shows the approved card; Space wields it
const {openReal} = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
const PX = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/pics.mjs')).href);
g = await openReal(); await g.idle(10000);
await g.ev(`const e = __main.engine; e.state.hero.worn = {weapon: 'rapier'}; e.state.bag = {dagger: 1, 'potion-of-healing': 2}; e.state.gold = 215;
  const I = await import('/pages/items.js?t=' + Date.now()); window.__items = 'open'; I.openItems(e).then(() => { window.__items = 'closed'; }, (x) => { window.__items = 'threw ' + x.message; }); return 1;`);
await g.wait(400);
await g.press('ArrowDown'); await g.wait(120); await g.press('Space'); await g.wait(500);
const shot = await PX.shot(g), ref = PX.mock(asset('08-dagger-card.png'), 4);
const pts = [[2, 2], [160, 55], [160, 110], [160, 177], [300, 20], [300, 100], [250, 170], [300, 230]];
const bad = pts.filter(([x, y]) => !PX.near(shot.at(x, y), ref.at(x, y), 24));
must(!bad.length, `Space on the dagger shows its card as the approved 08-dagger-card.png (differs at ${bad.map(([x, y]) => `(${x},${y})`).join(' ')})`);
await g.press('Space'); await g.wait(400);
const st = await g.ev('const e = __main.engine; return {worn: e.state.hero.worn, top: e.input.top().name};');
must(st.worn.weapon === 'dagger' && st.top === 'page:items', `Space on the card wields the dagger, back on the list (got ${JSON.stringify(st)})`);
await g.press('Escape'); await g.wait(300);
must(await g.ev('return window.__items === "closed" && __main.engine.input.top().name === "walk"'), 'Escape closes the Items page');
must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (x) { failed++; console.log(`FAIL step-776: ${x && x.message}`); }
finally { if (g) await g.close(); clearTimeout(dog); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/items.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-776: pages/items.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-776' : 'PASS step-776'); process.exit(failed ? 1 : 0);
