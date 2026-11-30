// Review 6: pages/items.js on the card's engine (Node stand-ins, real core files). Gear with nothing to wear must not freeze; the
// Moonpetal Draught (kind potion, no effect) is not drunk; the cursor stays on a row after wearing; the keys line is written again;
// a ring can be worn (and is on the Gear page); taking off uses the slot it is worn in; the empty page says so after the last potion.
// Updated for card V2IC (27 Nov): the list has no headings and no hint lines any more, and A opens the item card, A on the card does
// the thing; so these checks go through the card (on the build folder's own data: plans/v2-items-card/tests/engine.mjs).
// Run from the build folder: node test/review/r27-items.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {spawnSync} from 'node:child_process'; import {harness} from './_lib.mjs';
const T = harness('review-r27-items');
const ENG = pathToFileURL(path.resolve('plans/v2-items-card/tests/engine.mjs')).href, ITEMS = pathToFileURL(path.resolve('pages/items.js')).href;
const E = await import(ENG); const I = await import(ITEMS); const F = E.F;
const settle = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
const shown = (e) => E.texts(e).map((t) => t.str);
const lineAt = (e, k) => { const [x, y] = e.content.layouts.items.lines[k]; const t = E.texts(e).find((h) => h.x === x && h.y === y); return t ? t.str : ''; };
const cursorRow = (e) => { const L = e.content.layouts.items; const r = E.texts(e).find((t) => t.x === L.list[0] && t.str.startsWith(e.content.layouts.parts.cursor));
  return r ? r.str.slice(3).replace(/\s+(E|x\d+)$/, '').trim() : ''; };
const press = async (e, k) => { e.input.press(k); await settle(); };
const top = (e) => e.input.top().name;

// 1. Gear with only a potion and a note in the bag, nothing worn (the start of the game): it opened in an endless loop. Run in a child
//    process so a freeze is a failed check, not a stuck test.
const kid = `const E = await import(${JSON.stringify(ENG)}); const I = await import(${JSON.stringify(ITEMS)});
  const e = await E.mkEngine(); e.state.bag = {'potion-of-healing': 1, 'fathers-note': 1}; I.openGear(e);
  for (let i = 0; i < 12; i++) await E.F.flush(); console.log(JSON.stringify(E.texts(e).map((t) => t.str)));`;
const r = spawnSync(process.execPath, ['--input-type=module', '-e', kid], {cwd: process.cwd(), timeout: 5000, encoding: 'utf8'});
T.must(r.status === 0 && !r.error, `Gear with nothing to wear opens (got ${r.error ? 'a freeze, killed after 5 s' : 'exit ' + r.status + ' ' + r.stderr.slice(0, 200)})`);
const gearTexts = r.status === 0 ? JSON.parse(r.stdout.trim().split('\n').pop()) : [];
T.must(!gearTexts.some((s) => /Potion|Note/.test(s)), `and lists neither the potion nor the note (got ${JSON.stringify(gearTexts)})`);

// 2. A potion with no healing effect: its card offers no drink, and A on it neither throws nor uses it up.
let e = await E.mkEngine();
e.content.items['moonpetal-draught'] = {...e.content.items['moonpetal-draught'], effect: undefined};
e.state.bag = {'moonpetal-draught': 1}; e.state.hero.hp = 3;
let p = I.openItems(e); await settle();
await press(e, 'a');
const C = e.content.texts.card;
// card V2CX (the author, 29 Nov: no keys line anywhere, A selects, B back): the card shows no key hint, and no drink
T.must(top(e) === 'page:card' && !shown(e).some((s) => /\bB:? ?(back|close)\b|\bA: |\bA (choose|look|drink)\b|drink/.test(s)), `the Moonpetal Draught's card shows no key hint and no drink (got ${JSON.stringify(shown(e).slice(-3))})`);
let threw = null; try { e.input.press('a'); } catch (x) { threw = x.message; } await settle();
T.must(threw === null && top(e) === 'page:card', `A on its card does not throw and does nothing (got ${threw}, top ${top(e)})`);
await press(e, 'b');
T.must(e.state.bag['moonpetal-draught'] === 1 && e.state.hero.hp === 3 && top(e) === 'page:items', 'B goes back; the quest thing is still in the bag');
await press(e, 'b'); await p;

// 3. Wearing from the bag: the cursor stays on a row and the keys line is written again; taking off goes back to the bag.
e = await E.mkEngine();
e.state.bag = {'leather-armor': 1, 'potion-of-healing': 1};
p = I.openItems(e); await settle();
T.must(cursorRow(e) === 'Leather Armor', `the cursor starts on Leather Armor (got "${cursorRow(e)}")`);
await press(e, 'a'); await press(e, 'a');
T.must(e.state.hero.worn.armor === 'leather-armor', 'A, A wears the armour');
T.must(cursorRow(e) !== '', `after wearing, the cursor is on a row (got "${cursorRow(e)}")`);
T.must(lineAt(e, 0) === e.content.texts.items.look, `and the box says the keys again (got "${lineAt(e, 0)}")`);
for (let i = 0; i < 4 && cursorRow(e) !== 'Leather Armor'; i++) await press(e, 'up');
await press(e, 'a');
T.must(!shown(e).some((t) => /^A (wear|wield|remove|take off|drink|use|buy|sell|read)\b|B back/i.test(t)), `the worn armour's card shows no keys line (the author 29 Nov: no key hints; Remove is a choice in the box)`);
await press(e, 'a');
T.must(!e.state.hero.worn.armor && e.state.bag['leather-armor'] === 1, 'A on its card takes it off into the bag');
await press(e, 'b'); await p;

// 4. A ring (slot 'ring', kind 'magic'): the card offers to wear it (no "undefined"), A wears it in the ring slot, the Gear page lists
//    it (a bag row has no slot: the Gear page left it out) and keeps it while worn; taking it off empties the ring slot.
e = await E.mkEngine();
e.content.items['ring-of-protection'] = {id: 'ring-of-protection', name: 'Ring of Protection', kind: 'magic', slot: 'ring', cost_gp: null, effect: {ac_bonus: 1}};
e.state.bag = {'ring-of-protection': 1, 'potion-of-healing': 1};
p = I.openGear(e); await settle();
T.must(cursorRow(e) === 'Ring of Protection' && !shown(e).some((s) => /Potion/.test(s)), `the Gear page lists the ring and not the potion (got ${JSON.stringify(shown(e))})`);
await press(e, 'a');
T.must(!shown(e).some((s) => /undefined/.test(s)) && !shown(e).some((t) => /^A (wear|wield|remove|take off|drink|use|buy|sell|read)\b|B back/i.test(t)), `the ring's card shows no keys line (got ${JSON.stringify(shown(e).slice(-3))})`);
await press(e, 'a');
T.must(e.state.hero.worn.ring === 'ring-of-protection' && !e.state.bag['ring-of-protection'], `A wears the ring in the ring slot (worn ${JSON.stringify(e.state.hero.worn)})`);
T.must(cursorRow(e) === 'Ring of Protection', `the worn ring stays on the Gear page (got ${JSON.stringify(shown(e))})`);
await press(e, 'a'); await press(e, 'a');
T.must(!e.state.hero.worn.ring && e.state.bag['ring-of-protection'] === 1, `taking it off empties its own slot (worn ${JSON.stringify(e.state.hero.worn)}, bag ${JSON.stringify(e.state.bag)})`);
await press(e, 'b'); await p;

// 5. Drinking the last potion empties the page: it says so, as an empty page does at opening.
e = await E.mkEngine(); e.state.bag = {'potion-of-healing': 1}; e.state.hero.hp = 2;
p = I.openItems(e); await settle(); await press(e, 'a'); await press(e, 'a');
T.must(!e.state.bag['potion-of-healing'] && shown(e).includes(e.content.texts.items.empty), `after the last potion the page says "${e.content.texts.items.empty}" (got ${JSON.stringify(shown(e))})`);
await press(e, 'b'); await p;
T.must(e.text.live().length === 0 && e.draw.live().length === 0, `closing frees everything the page drew (left ${e.text.live().length} texts, ${e.draw.live().length} drawings)`);

// 6. A card that cannot open (an item the data does not know) leaves the page answering B.
e = await E.mkEngine(); e.state.bag = {'potion-of-healing': 1};
p = I.openItems(e); await settle();
const keep = e.content.items['potion-of-healing']; delete e.content.items['potion-of-healing'];
await press(e, 'a'); e.content.items['potion-of-healing'] = keep;
let closed = false; p.then(() => { closed = true; });
await press(e, 'b');
T.must(closed && top(e) === 'walk', `after a card that failed, B still closes the page (top ${top(e)})`);
T.end();
