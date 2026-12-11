// Review 9 (card V2IC, the item card): the real game (main.js on the engine's own data and assets) in headless Chromium, played with
// real keys only: Enter for the menu, the arrows, Space (A), Escape (B). Items from the menu: Space opens a thing's card, Escape goes
// back, Space on the card does the thing (wield, drink, take off); a quest thing's card says what it is for and Space does nothing;
// Gear lists only what can be worn. Mabel's shop: the card of a pack is named as the list names it and says the shop's price, Space
// buys the whole pack; with too little gold the card says so in red and Space does nothing; the Sell card sells. Every word on every
// card stays on the 320x240 screen; closing leaves nothing drawn. Screenshots: dev/shots/card-*.png.
// Run from engine/ (or the build folder): node test/review/r45-item-card-real.mjs   (about a minute)
import fs from 'node:fs';
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r45-item-card-real');
const dog = setTimeout(() => { console.log('FAIL review-r45-item-card-real: no answer in 150 s (a page froze?)'); process.exit(1); }, 150000);
const SHOTS = 'dev/shots';
fs.mkdirSync(SHOTS, { recursive: true });
const g = await openReal();
const keys = async (...ks) => { for (const k of ks) { await g.press(k); await g.wait(150); } };
const shot = async (name) => { await g.wait(200); await g.D.screenshot(g.page, `${SHOTS}/card-${name}.png`); };
const top = () => g.ev('return __main.engine.input.top() && __main.engine.input.top().name');
const drawn = () => g.ev('return __main.engine.text.drawn().map((t) => ({s: t.text, x: t.x, y: t.y, w: t.w}));');
const texts = async () => (await drawn()).map((t) => t.s);
const st = () => g.ev('const s = __main.engine.state; return {gold: s.gold, bag: {...s.bag}, worn: {...s.hero.worn}, hp: s.hero.hp};');
const count = () => g.ev('const e = __main.engine; return {drawn: e.draw.drawn().length, texts: e.text.drawn().length};');
// the list's cursor row: '>' then the two spaces for the picture, the name, then E or xN at the end
const cursorOn = async () => { const L = await g.ev('return __main.engine.content.layouts.items.list');
  const r = (await drawn()).find((t) => t.x === L[0] && t.s.startsWith('>')); return r ? r.s.slice(3).replace(/\s+(E|x\d+)$/, '').trim() : null; };
const goto = async (name) => { for (let i = 0; i < 12 && (await cursorOn()) !== name; i++) await keys('ArrowDown'); return (await cursorOn()) === name; };
// every text of the card inside the screen (320 wide) and inside its box (the boxes end at 315)
const onScreen = async (what) => { const out = (await drawn()).filter((t) => t.x < 0 || t.x + t.w > 313);
  T.must(out.length === 0, `${what}: every word inside the boxes (out: ${JSON.stringify(out.map((t) => [t.s, t.x + t.w]))})`); };
try {
  const C = await g.ev('return __main.engine.content.texts.card;');
  await g.ev(`const s = __main.engine.state; s.hero.worn = {weapon: 'rapier'}; s.hero.hp = 4; s.gold = 15.37;
    s.bag = {dagger: 1, 'potion-of-healing': 2, 'brass-key': 1, shield: 1};`);
  const base = await count();
  // My bag from the menu (card V2OP, 29 Nov: it replaces the Items list; what A does on each thing is step-885's): Enter, two
  // down (Party, Gear, Bag), Space; nothing worn in it (the author: "The bag should not show anything equipped"); B, B: the menu, walk
  await keys('Enter'); await g.wait(300); await keys('ArrowDown', 'ArrowDown', 'Space'); await g.wait(400);
  T.must(await top() === 'page:bag', `Enter, Down, Down, Space opens My bag (top ${await top()})`);
  let tx = await texts(), s = await st();
  T.must(tx.includes('MY BAG'), `its title is MY BAG (${JSON.stringify(tx.slice(0, 4))})`);
  T.must(s.worn.weapon === 'rapier' && !tx.includes('Rapier'), `the worn rapier is not in it (${JSON.stringify(tx)})`);
  await keys('Escape'); await g.wait(300);
  T.must(await top() === 'page:menu', `Escape: back on the menu (top ${await top()})`);
  await keys('Escape'); await g.wait(300);
  T.must(await top() === 'walk', `Escape closes the menu (top ${await top()})`);
  // Gear: only what can be worn; the worn rapier's card takes it off (since card V2OP the bag wields nothing first)
  await keys('Enter'); await g.wait(300); await keys('ArrowDown', 'Space'); await g.wait(400);
  tx = await texts();
  // the Gear page (card V2GR): twelve places round Rowan; the cursor starts on Head; the right hand is right x3, down
  T.must(await top() === 'page:gear' && !tx.some((t) => /Potion|Brass Key/.test(t)), `the Gear page shows no bag-only things (${JSON.stringify(tx)})`);
  await keys('ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown'); await g.wait(300); tx = await texts();
  T.must(tx.some((t) => /Rapier/.test(t)), `the right hand names the worn Rapier (${JSON.stringify(tx.slice(-6))})`);
  // A opens the choice box, Look first; Take off is the last choice; no keys line
  await keys('Space'); await g.wait(300); tx = await texts();
  T.must(tx.some((t) => /^\W?Look$/.test(t.trim())) && tx.some((t) => /Take off/.test(t)) && !tx.some((t) => /B back|^A /.test(t)), `the box offers Look ... Take off, no keys line (${JSON.stringify(tx.slice(-6))})`);
  await keys('ArrowDown', 'ArrowDown', 'Space'); await g.wait(300); s = await st();
  T.must(!s.worn.weapon && s.bag.rapier === 1, `Take off puts it in the bag (worn ${JSON.stringify(s.worn)})`);
  await keys('Escape', 'Escape'); await g.wait(300);
  T.must(await top() === 'walk', `and Escape, Escape close the Gear page and the menu (top ${await top()})`);
  let after = await count();
  T.must(after.drawn === base.drawn && after.texts === base.texts, `nothing left drawn after the pages (drawn ${base.drawn} -> ${after.drawn}, texts ${base.texts} -> ${after.texts})`);

  // Mabel's shop (opened as the keeper opens it), Buy list in her order: Dagger, Club, Mace, Handaxe, Leather Armor, Shield,
  // Rope, Torch (x10), Rations (1 day) (x2), Potion of Healing (one-handed weapons only since 10 Dec, 946ad93)
  await g.ev(`window.__shop = 'open'; __main.engine.pages.openShop(__main.engine, {shop: 'fenn-store'}).then(() => { window.__shop = 'closed'; }, (x) => { window.__shop = 'threw ' + x.message; }); return 1;`);
  await g.wait(400);
  await keys(...Array(7).fill('ArrowDown'), 'Space'); await g.wait(300); tx = await texts();
  T.must(await top() === 'page:card' && tx.includes('Torch (x10)') && tx.includes('Gear · 1 gp') && tx.includes('15 gp → 14 gp') && !tx.some((t) => /B back|A buy/.test(t)),
    `the torches' card: "Torch (x10)", "Gear · 1 gp", "15 gp → 14 gp", no keys line (card V2CX; gp, 29 Nov) (${JSON.stringify(tx.slice(-8))})`);
  await onScreen('the torches card'); await shot('torch-buy');
  await keys('Space'); await g.wait(300); s = await st();
  T.must(s.bag.torch === 10 && Math.abs(s.gold - 14.37) < 1e-9, `Space buys the pack: ten torches, 1 gp (bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
  // the Potion of Healing at 50 gp (the shortbow, 25 gp, left the shop on 10 Dec): too little gold, in red; Space does nothing; Escape goes back
  const before_potions = (await st()).bag['potion-of-healing'] || 0;
  await keys('ArrowDown', 'ArrowDown', 'Space'); await g.wait(300); tx = await texts();
  T.must(tx.includes('Potion of Healing') && tx.some((t) => /short\.$/.test(t)) && !tx.includes(C.keys_poor), `the potion's card says how many gp short, and no keys line (item card v3, card V2C3) (${JSON.stringify(tx.slice(-3))})`);
  await shot('potion-poor');
  await keys('Space'); s = await st();
  T.must(await top() === 'page:card' && (s.bag['potion-of-healing'] || 0) === before_potions && Math.abs(s.gold - 14.37) < 1e-9, 'Space does nothing with too little gold');
  await keys('Escape'); T.must(await top() === 'page:shop', 'Escape goes back to the list');
  // Sell: Right, the first row is the Brass Key (a quest thing: not for sale), down to the Dagger, its card sells it for 1 gp
  await keys('ArrowRight', 'Space'); await g.wait(300); tx = await texts();
  T.must(tx.includes(C.not_sale) && tx.includes(C.keys_back), `the key's Sell card: "${C.not_sale}" (${JSON.stringify(tx.slice(-3))})`);
  await keys('Space'); T.must(await top() === 'page:card' && (await st()).bag['brass-key'] === 1, 'Space does not sell a quest thing');
  await keys('Escape');
  const shopCursor = async () => { const L = await g.ev('return __main.engine.content.layouts.shop.list');
    const r = (await drawn()).find((t) => t.x === L[0] && t.s.startsWith('>')); return r ? r.s.slice(1) : ''; };
  for (let i = 0; i < 8 && !(await shopCursor()).startsWith('Dagger '); i++) await keys('ArrowDown');
  T.must((await shopCursor()).startsWith('Dagger '), `the cursor reaches the Dagger on the Sell list (on "${await shopCursor()}")`);
  await keys('Space'); await g.wait(300); tx = await texts();
  T.must(tx.includes('14 gp → 15 gp') && !tx.some((t) => /B back|A sell/.test(t)), `the dagger's Sell card: "14 gp → 15 gp", no keys line (card V2CX) (${JSON.stringify(tx.slice(-3))})`);
  await shot('dagger-sell');
  await keys('Space'); await g.wait(300); s = await st();
  T.must(!s.bag.dagger && Math.abs(s.gold - 15.37) < 1e-9, `Space sells it (bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
  await keys('ArrowLeft', 'Escape'); await g.wait(400);
  T.must(await g.ev('return window.__shop') === 'closed' && await top() === 'walk', `Escape closes the shop (shop ${await g.ev('return window.__shop')}, top ${await top()})`);
  after = await count();
  T.must(after.drawn === base.drawn && after.texts === base.texts, `nothing left drawn after the shop (drawn ${base.drawn} -> ${after.drawn}, texts ${base.texts} -> ${after.texts})`);
  T.must(g.errors.length === 0, `no error in the page (${g.errors.slice(0, 3).join(' | ')})`);
} catch (e) { T.must(false, 'threw: ' + (e && e.stack || e)); }
finally { await g.close(); clearTimeout(dog); }
T.end();
