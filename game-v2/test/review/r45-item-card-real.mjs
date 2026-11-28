// Review 9 (card V2IC, the item card): the real game (main.js on game-v2's own data and assets) in headless Chromium, played with
// real keys only: Enter for the menu, the arrows, Space (A), Escape (B). Items from the menu: Space opens a thing's card, Escape goes
// back, Space on the card does the thing (wield, drink, take off); a quest thing's card says what it is for and Space does nothing;
// Gear lists only what can be worn. Mabel's shop: the card of a pack is named as the list names it and says the shop's price, Space
// buys the whole pack; with too little gold the card says so in red and Space does nothing; the Sell card sells. Every word on every
// card stays on the 320x240 screen; closing leaves nothing drawn. Screenshots: dev/shots/card-*.png.
// Run from game-v2/ (or the build folder): node test/review/r45-item-card-real.mjs   (about a minute)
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
  // Items from the menu: Enter, two down (Party, Gear, Items), Space
  await keys('Enter'); await g.wait(300); await keys('ArrowDown', 'ArrowDown', 'Space'); await g.wait(400);
  T.must(await top() === 'page:items', `Enter, Down, Down, Space opens Items (top ${await top()})`);
  T.must((await texts()).includes(await g.ev('return __main.engine.content.texts.items.look')), 'the box says "A: look  B: back"');
  // the dagger: its card, Escape back, nothing changed
  T.must(await goto('Dagger'), 'the cursor reaches the Dagger');
  await keys('Space'); await g.wait(300);
  let tx = await texts();
  T.must(await top() === 'page:card' && tx.includes('Dagger') && tx.includes('E Rapier → Dagger') && tx.includes('A wield  B back'),
    `Space opens the dagger's card: "E Rapier → Dagger", "A wield  B back" (top ${await top()}, ${JSON.stringify(tx.slice(0, 6))})`);
  await onScreen('the dagger card'); await shot('dagger');
  await keys('Escape');
  T.must(await top() === 'page:items' && (await st()).worn.weapon === 'rapier', 'Escape on the card goes back to the list, the rapier still worn');
  T.must(!(await texts()).includes('A wield  B back'), 'and the card is gone');
  // Space, Space: wield it
  await keys('Space'); await g.wait(300); await keys('Space'); await g.wait(300);
  let s = await st();
  T.must(s.worn.weapon === 'dagger' && s.bag.rapier === 1 && !s.bag.dagger, `Space on the card wields the dagger (worn ${JSON.stringify(s.worn)}, bag ${JSON.stringify(s.bag)})`);
  T.must(await top() === 'page:items', 'and goes back to the list');
  // the potion while hurt: the card shows HP now and after, Space drinks
  T.must(await goto('Potion of Healing'), 'the cursor reaches the Potion of Healing');
  await keys('Space'); await g.wait(300); tx = await texts();
  T.must(tx.includes('A drink  B back') && tx.some((t) => /^4\/\d+$/.test(t)), `the potion's card: HP 4 now, "A drink  B back" (${JSON.stringify(tx.slice(5, 12))})`);
  await onScreen('the potion card'); await shot('potion');
  await keys('Space'); await g.wait(300); s = await st();
  T.must(s.bag['potion-of-healing'] === 1 && s.hp > 4, `Space drinks one (bag ${s.bag['potion-of-healing']}, hp ${s.hp})`);
  T.must((await texts()).some((t) => /^You drink it\. HP \d+\/\d+\.$/.test(t)), 'the box says "You drink it. HP n/max."');
  // the brass key: a quest thing; its card says what it is for in Rowan's words, and Space does nothing
  T.must(await goto('Brass Key'), 'the cursor reaches the Brass Key');
  await keys('Space'); await g.wait(300); tx = await texts();
  const note = await g.ev(`return __main.engine.content.items['brass-key'].use_note`);
  T.must(tx.join(' ').includes(note.split(' ').slice(0, 4).join(' ')) && tx.includes(C.not_sale) && tx.includes(C.keys_back),
    `the key's card: Rowan's note, "${C.not_sale}", "${C.keys_back}" (${JSON.stringify(tx)})`);
  await onScreen('the brass key card'); await shot('brass-key');
  await keys('Space'); T.must(await top() === 'page:card' && (await st()).bag['brass-key'] === 1, 'Space on it does nothing');
  await keys('Escape', 'Escape'); await g.wait(300);
  T.must(await top() === 'page:menu', `Escape, Escape: the card, then Items close, back on the menu (top ${await top()})`);
  await keys('Escape'); await g.wait(300);
  T.must(await top() === 'walk', `Escape closes the menu (top ${await top()})`);
  // Gear: only what can be worn; the worn dagger's card takes it off
  await keys('Enter'); await g.wait(300); await keys('ArrowDown', 'Space'); await g.wait(400);
  tx = await texts();
  T.must(await top() === 'page:gear' && !tx.some((t) => /Potion|Brass Key/.test(t)) && tx.some((t) => /Shield/.test(t)), `Gear lists the gear only (${JSON.stringify(tx)})`);
  T.must(await goto('Dagger'), 'the cursor reaches the worn Dagger');
  await keys('Space'); await g.wait(300);
  T.must((await texts()).includes(C.keys_do.replace('{act}', C.acts.off)), `its card offers "${C.keys_do.replace('{act}', C.acts.off)}"`);
  await keys('Space'); await g.wait(300); s = await st();
  T.must(!s.worn.weapon && s.bag.dagger === 1, `Space takes it off into the bag (worn ${JSON.stringify(s.worn)})`);
  await keys('Escape', 'Escape'); await g.wait(300);
  T.must(await top() === 'walk', `and Escape, Escape close the Gear page and the menu (top ${await top()})`);
  let after = await count();
  T.must(after.drawn === base.drawn && after.texts === base.texts, `nothing left drawn after the pages (drawn ${base.drawn} -> ${after.drawn}, texts ${base.texts} -> ${after.texts})`);

  // Mabel's shop (opened as the keeper opens it), Buy list in her order: Dagger, Club, Quarterstaff, Shortbow, Leather Armor, Shield,
  // Rope, Torch (x10), Rations (1 day) (x2), Potion of Healing
  await g.ev(`window.__shop = 'open'; __main.engine.pages.openShop(__main.engine, {shop: 'fenn-store'}).then(() => { window.__shop = 'closed'; }, (x) => { window.__shop = 'threw ' + x.message; }); return 1;`);
  await g.wait(400);
  await keys(...Array(7).fill('ArrowDown'), 'Space'); await g.wait(300); tx = await texts();
  T.must(await top() === 'page:card' && tx.includes('Torch (x10)') && tx.includes('Gear · 1 gp') && tx.includes('A buy 1 gp  B back') && tx.includes('Gold 15 → 14'),
    `the torches' card: "Torch (x10)", "Gear · 1 gp", "Gold 15 → 14", "A buy 1 gp  B back" (${JSON.stringify(tx.slice(0, 8))})`);
  await onScreen('the torches card'); await shot('torch-buy');
  await keys('Space'); await g.wait(300); s = await st();
  T.must(s.bag.torch === 10 && Math.abs(s.gold - 14.37) < 1e-9, `Space buys the pack: ten torches, 1 gp (bag ${JSON.stringify(s.bag)}, gold ${s.gold})`);
  // the Shortbow at 25 gp: too little gold, in red; Space does nothing; Escape goes back
  await keys('ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Space'); await g.wait(300); tx = await texts();
  T.must(tx.includes('Shortbow') && tx.includes(C.keys_poor) && tx.some((t) => /short\.$/.test(t)), `the shortbow's card says "${C.keys_poor}" (${JSON.stringify(tx.slice(-3))})`);
  await shot('shortbow-poor');
  await keys('Space'); s = await st();
  T.must(await top() === 'page:card' && !s.bag.shortbow && Math.abs(s.gold - 14.37) < 1e-9, 'Space does nothing with too little gold');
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
  T.must(tx.includes('A sell for 1 gp  B back'), `the dagger's Sell card: "A sell for 1 gp  B back" (${JSON.stringify(tx.slice(-3))})`);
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
