// Review 6: pages/items.js on the card's engine (Node stand-ins, real core files). Gear with nothing to wear must not freeze; the
// Moonpetal Draught (kind potion, no effect) is not drunk; the cursor never rests on a heading after wearing; the hint is written
// again; a ring's hint is a word; taking off uses the slot it is worn in; the empty page says so after the last potion.
// Run from the build folder: node test/review/r27-items.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {spawnSync} from 'node:child_process'; import {harness} from './_lib.mjs';
const T = harness('review-r27-items');
const ENG = pathToFileURL(path.resolve('plans/v2-pages-b/tests/engine.mjs')).href, ITEMS = pathToFileURL(path.resolve('pages/items.js')).href;
const E = await import(ENG); const I = await import(ITEMS); const F = E.F;
const settle = async () => { for (let i = 0; i < 5; i++) await F.flush(); };
const shown = (e) => E.texts(e).map((t) => t.str);
const lineAt = (e, k) => { const [x, y] = e.content.layouts.items.lines[k]; const t = E.texts(e).find((h) => h.x === x && h.y === y); return t ? t.str : ''; };
const cursorRow = (e) => (shown(e).find((s) => s.startsWith(e.content.layouts.parts.cursor)) || '').slice(1);

// 1. Gear with only a potion and a note in the bag, nothing worn (the start of the game): it opened in an endless loop. Run in a child
//    process so a freeze is a failed check, not a stuck test.
const kid = `const E = await import(${JSON.stringify(ENG)}); const I = await import(${JSON.stringify(ITEMS)});
  const e = await E.mkEngine(); e.state.bag = {'potion-of-healing': 1, 'fathers-note': 1}; I.openGear(e);
  console.log(JSON.stringify(E.texts(e).map((t) => t.str)));`;
const r = spawnSync(process.execPath, ['--input-type=module', '-e', kid], {cwd: process.cwd(), timeout: 5000, encoding: 'utf8'});
T.must(r.status === 0 && !r.error, `Gear with nothing to wear opens (got ${r.error ? 'a freeze, killed after 5 s' : 'exit ' + r.status + ' ' + r.stderr.slice(0, 200)})`);
const gearTexts = r.status === 0 ? JSON.parse(r.stdout.trim().split('\n').pop()) : [];
T.must(!gearTexts.some((s) => /Bag$/.test(s)), `and lists no Bag heading with nothing under it (got ${JSON.stringify(gearTexts)})`);

// 2. A potion with no healing effect: the hint is not "drink", and A neither throws nor uses it up.
let e = await E.mkEngine();
e.content.items['moonpetal-draught'] = {id: 'moonpetal-draught', name: 'Moonpetal Draught', kind: 'potion', icon: 'ui:bottle'};
e.state.bag = {'moonpetal-draught': 1}; e.state.hero.hp = 3;
let p = I.openItems(e); await settle();
const T_ = e.content.texts.items;
T.must(lineAt(e, 0) === T_.do.none, `the Moonpetal Draught's hint is "${T_.do.none}" (got "${lineAt(e, 0)}")`);
let threw = null; try { e.input.press('a'); } catch (x) { threw = x.message; } await settle();
T.must(threw === null, `A on it does not throw (got ${threw})`);
T.must(e.state.bag['moonpetal-draught'] === 1 && e.state.hero.hp === 3, 'and the quest thing is still in the bag');
e.input.press('b'); await p;

// 3. Wearing from the bag: the cursor lands on a row, never a heading, and the hint lines are written again (card 655).
e = await E.mkEngine();
e.state.bag = {'leather-armor': 1, 'potion-of-healing': 1};
p = I.openItems(e); await settle();
T.must(cursorRow(e) === 'Leather Armor', `the cursor starts on Leather Armor (got "${cursorRow(e)}")`);
e.input.press('a'); await settle();
T.must(e.state.hero.worn.armor === 'leather-armor', 'A wears the armour');
const under = cursorRow(e);
T.must(under !== '' && under !== T_.worn && under !== T_.bag, `after wearing, the cursor is on a row, not a heading (got "${under}")`);
T.must(lineAt(e, 0) !== '', `and the first line says what A will do with it (got "${lineAt(e, 0)}")`);
// Taking off: the armour goes back to the bag from its own slot.
for (let i = 0; i < 4 && cursorRow(e) !== 'Leather Armor'; i++) { e.input.press('up'); await settle(); }
e.input.press('a'); await settle();
T.must(!e.state.hero.worn.armor && e.state.bag['leather-armor'] === 1, 'A on the worn armour takes it off into the bag');
e.input.press('b'); await p;

// 4. A ring (slot 'ring', no word of its own in texts.items.do): the hint is a word, not "undefined".
e = await E.mkEngine();
e.content.items['ring-of-protection'] = {id: 'ring-of-protection', name: 'Ring of Protection', kind: 'magic', slot: 'ring', cost_gp: null, effect: {ac_bonus: 1}};
e.state.bag = {'ring-of-protection': 1};
p = I.openItems(e); await settle();
T.must(typeof lineAt(e, 0) === 'string' && lineAt(e, 0) !== '' && !/undefined/.test(lineAt(e, 0)), `a ring's hint is a word (got "${lineAt(e, 0)}")`);
e.input.press('b'); await p;

// 5. Drinking the last potion empties the page: it says so, as an empty page does at opening.
e = await E.mkEngine(); e.state.bag = {'potion-of-healing': 1}; e.state.hero.hp = 2;
p = I.openItems(e); await settle(); e.input.press('a'); await settle();
T.must(!e.state.bag['potion-of-healing'] && shown(e).includes(T_.empty), `after the last potion the page says "${T_.empty}" (got ${JSON.stringify(shown(e))})`);
e.input.press('b'); await p;
T.must(e.text.live().length === 0 && e.draw.live().length === 0, `closing frees everything the page drew (left ${e.text.live().length} texts, ${e.draw.live().length} drawings)`);
T.end();
