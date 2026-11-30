// step 893 (pages/itemscreen.js: A selects, B goes back; the box of choices): node plans/v2-choice-box/tests/step-893.mjs (build folder)
// The author, 29 Nov ("1 OK perfect"): "A: always select B: always back. For items that have more options (equip, look, buy, etc) we use
// the floating options like we have in the battle"; "Default action should always be look before anything that has a real
// implication (buy, drink). We should put the action menu always in the same spot so its predictable". And: remove any "B: Back".
// Checked through the real pages that use the one item screen: My bag (pages/bag.js) and a barrel (pages/loot.js).
// No keys line: nothing on the page says "B ..." or "START ...". A on a thing with an action: a box with ">Look" first and the action
// (a capital), anchored at layouts.itemscreen.choices' bottom right corner whatever slot it is for; A on Look opens the look-only card
// (page:card) and changes nothing; down, A does the action; B closes the box only. A thing with no action (a keepsake): A opens the
// look-only card at once (no box). The button (TAKE ALL) has one choice: A does it. Self-contained: the words are set here.
import { openReal } from '../../../test/review/_game.mjs';
const STEP = 'step-893';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
const dog = setTimeout(() => { console.log(`FAIL ${STEP}: no answer in 150 s`); process.exit(1); }, 150000);
const CHOICES = {"right": 306, "bottom": 166, "pad_x": 6, "pad_top": 6, "pad_bottom": 4, "row": 14};
const g = await openReal();
const J = (x) => JSON.stringify(x);
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(200); } };
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const drawn = () => g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'page').map((t) => ({s: t.text, x: t.x, y: t.y}))`);
const st = () => g.ev(`const s = __main.engine.state; return {bag: s.bag, hp: s.hero.hp, worn: s.hero.worn, used: s.used}`);
// the box's rows as drawn: the texts at the box's x (from its right edge and the widest choice) on its rows
function boxRows(d, words) {
  const B = CHOICES, wide = Math.max(...words.map((w) => w.length)) + 1, w = B.pad_x * 2 + wide * 8, h = B.pad_top + words.length * B.row + B.pad_bottom;
  const x = B.right - w + B.pad_x, y0 = B.bottom - h + B.pad_top;
  return words.map((_, k) => (d.find((t) => t.x === x && t.y === y0 + k * B.row) || {}).s || null);
}
try {
  await g.ev(`const e = __main.engine; e.content.layouts.itemscreen.choices = ${J(CHOICES)}; e.content.texts.itemscreen.look_choice = 'Look';
    const s = e.state; s.bag = {'brass-key': 1, 'potion-of-healing': 2, dagger: 1, 'old-horseshoe': 1}; s.hero.worn = {weapon: 'rapier'}; s.hero.hp = 4; return 1`);
  const order = await g.ev(`const m = await import('/pages/bag.js'); return m.bagThings(__main.engine.state, __main.engine.content).map((t) => t.id)`);
  await g.ev(`const m = await import('/pages/bag.js'); window.__BG = {closed: false}; m.openBag(__main.engine).then(() => { window.__BG.closed = true; }); return 1`);
  await g.wait(400);
  must(await top() === 'page:bag', `My bag is open (top ${await top()})`);
  let d = await drawn();
  must(!d.some((t) => /(^|\s)(B|START)\s/.test(t.s + ' ') && /back|close|leave|look closer/.test(t.s)), `no keys line: nothing says "B ..." or "START look closer" (${J(d.map((t) => t.s))})`);
  // to the potion
  const go = async (id) => { await press(...Array(order.indexOf(id)).fill('right')); };
  await go('potion-of-healing');
  await press('a');
  d = await drawn();
  let rows = boxRows(d, ['Look', 'Drink']);
  must(J(rows) === J(['>Look', ' Drink']), `A on the potion: the box ">Look", " Drink" at the bottom right corner (rows ${J(rows)}; drawn ${J(d.slice(-6))})`);
  let s = await st();
  must(s.bag['potion-of-healing'] === 2, 'opening the box changes nothing');
  // A on Look: the look-only card; nothing drunk; B back to the screen
  await press('a');
  must(await top() === 'page:card', `A on Look opens the look-only card (top ${await top()})`);
  await press('b'); await g.wait(200);
  s = await st();
  must(await top() === 'page:bag' && s.bag['potion-of-healing'] === 2, `B: back on My bag, the potion untouched (top ${await top()}, ${s.bag['potion-of-healing']})`);
  must(boxRows(await drawn(), ['Look', 'Drink']).every((r) => r === null), 'and the box is gone');
  // A, B: the box closes, the screen stays
  await press('a', 'b');
  must(await top() === 'page:bag' && boxRows(await drawn(), ['Look', 'Drink']).every((r) => r === null), 'A then B: the box closes, My bag stays open');
  // A, down, A: drinks
  await press('a', 'down');
  must(J(boxRows(await drawn(), ['Look', 'Drink'])) === J([' Look', '>Drink']), 'down moves the cursor to Drink');
  await press('a'); await g.wait(200);
  s = await st();
  must(s.bag['potion-of-healing'] === 1 && s.hp > 4, `down, A: drinks one (potions ${s.bag['potion-of-healing']}, hp ${s.hp})`);
  // the same spot for another slot: the dagger (Look / Wear: 4 letters each) sits at the same bottom right corner
  await press('left', 'left', 'left', 'left', 'left');
  await go('dagger');
  await press('a');
  rows = boxRows(await drawn(), ['Look', 'Wear']);
  must(J(rows) === J(['>Look', ' Wear']), `A on the dagger: ">Look", " Wear", anchored at the same corner (rows ${J(rows)})`);
  await press('b');
  // a keepsake: no action, A looks at once
  await press('left', 'left', 'left', 'left', 'left');
  await go('old-horseshoe');
  await press('a');
  must(await top() === 'page:card', `A on the horseshoe (only Look): the look-only card at once, no box (top ${await top()})`);
  await press('b'); await g.wait(200);
  await press('b'); await g.wait(300);
  must(await g.ev('return window.__BG.closed') && await top() !== 'page:bag', 'B closes My bag');
  // a barrel: A on a thing opens Look / Take; TAKE ALL has one choice: A does it
  await g.ev(`const s = __main.engine.state; s.used = s.used.filter((u) => !u.includes('cb-barrel')); return 1`);
  await g.ev(`const m = await import('/pages/loot.js'); window.__LT = {closed: false}; m.openLoot(__main.engine, {id: 'cb-barrel', title: 'THE BARREL', items: ['dagger', 'potion-of-healing']}).then(() => { window.__LT.closed = true; }); return 1`);
  await g.wait(400);
  await press('a');
  rows = boxRows(await drawn(), ['Look', 'Take']);
  must(J(rows) === J(['>Look', ' Take']), `A on the barrel's dagger: ">Look", " Take" (rows ${J(rows)})`);
  const before = (await st()).bag.dagger || 0;
  await press('down', 'a'); await g.wait(200);
  must(((await st()).bag.dagger || 0) === before + 1, 'down, A: takes the dagger');
  await press('down', 'a'); await g.wait(300);
  must(await g.ev('return window.__LT.closed') && (await st()).used.includes('cb-barrel'), 'down to TAKE ALL, A: takes the rest at once (no box) and closes the barrel');
  must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { must(false, `threw: ${x && x.stack || x}`); }
clearTimeout(dog); await g.close();
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`);
process.exit(failed ? 1 : 0);
