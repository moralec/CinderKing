// step 885 (pages/bag.js openBag): node plans/v2-item-openers/tests/step-885.mjs (build folder)
// My bag on the one item screen (pages/itemscreen.js, V2IS/V2IN). The author, 29 Nov: "exactly the same screen 3 times with different
// titles: My bag, on sale, barrel etc." and "The bag should not show anything equipped". Title MY BAG; the things he carries and is not
// wearing, keepsakes too (last); each thing's one action is the item card's (core/itemfacts.js facts().act): drink, read, wear; a
// keepsake has none; the side shows the gold and how many things. Self-contained: the words are set here as the data-proposal has them.
import { openReal } from '../../../test/review/_game.mjs';
const STEP = 'step-885';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
const dog = setTimeout(() => { console.log(`FAIL ${STEP}: no answer in 150 s`); process.exit(1); }, 150000);
const WORDS = {"bag": {"note": "My bag (pages/bag.js, step 885): what he carries and is not wearing", "title": "MY BAG", "gold": "{gold} gp", "count": "{n} things", "one": "1 thing", "many": "{name} x{n}", "drank": "HP {hp}/{max}.", "verbs": {"drink": "drink", "read": "read", "wear": "wear", "wield": "wear"}}};
const g = await openReal();
const J = (x) => JSON.stringify(x);
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(150); } };
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const line = (n) => g.ev(`const L = __main.engine.content.layouts.itemscreen; const at = L.lines[${n}];
  const t = __main.engine.text.drawn().filter((x) => x.layer === 'page' && x.x === at[0] && x.y === at[1]); return t.length ? t[t.length - 1].text : null`);
const texts = () => g.texts();
const st = () => g.ev(`const s = __main.engine.state; return {bag: s.bag, worn: s.hero.worn, gold: s.gold, hp: s.hero.hp, used: s.used}`);
// the words this card's data-proposal adds, set here so the test needs only the build
const setWords = () => g.ev(`const t = __main.engine.content.texts; Object.assign(t, ${J(WORDS)}); return 1`);
try {
  await setWords();
  await g.ev(`const s = __main.engine.state; s.bag = {'potion-of-healing': 2, dagger: 1, 'fathers-note': 1, 'old-horseshoe': 1}; s.hero.worn = {weapon: 'club'};
    s.hero.hp = 1; s.gold = 22; return 1`);
  const N = await g.ev(`const it = __main.engine.content.items; return Object.fromEntries(['potion-of-healing', 'dagger', 'fathers-note', 'old-horseshoe', 'club'].map((k) => [k, it[k].name]))`);
  const ok = await g.ev(`try { const m = await import('/pages/bag.js'); window.__BG = {closed: false}; m.openBag(__main.engine).then(() => { window.__BG.closed = true; }); return typeof m.openBag; } catch (x) { return 'no pages/bag.js: ' + x.message; }`);
  must(ok === 'function', `pages/bag.js exports openBag (${ok})`);
  if (ok !== 'function') throw new Error('stop');
  await g.wait(300);
  must(await top() === 'page:bag', `My bag is the top mode, "page:bag" (got ${await top()})`);
  const t0 = await texts();
  must(t0.includes('MY BAG'), `the title is MY BAG (drawn ${J(t0)})`);
  must(t0.includes('22 gp') && t0.includes('5 things'), `the side: "22 gp" and "5 things" (2 draughts, dagger, note, horseshoe; drawn ${J(t0)})`);
  // the order is core/bag.js rows without the worn: by name, keepsakes last; the worn club is never one of them
  const seen = [];
  for (let i = 0; i < 4; i++) { seen.push([await line(0), await line(2)]); await press('right'); }
  const names = seen.map((s) => s[0]);
  must(!names.some((n) => n && n.startsWith(N.club)), `the worn club is not in the bag (${J(names)})`);
  must(names[0] === N.dagger && names[1] === N['fathers-note'] && names[2] === N['potion-of-healing'] + ' x2' && names[3] === N['old-horseshoe'],
    `the four things, keepsake last: dagger, note, "${N['potion-of-healing']} x2", horseshoe (got ${J(names)})`);
  must(seen[0][1] === 'A wear   START look closer   B back', `the dagger: "A wear" (got "${seen[0][1]}")`);
  must(seen[1][1] === 'A read   START look closer   B back', `the note: "A read" (got "${seen[1][1]}")`);
  must(seen[2][1] === 'A drink   START look closer   B back', `the draught: "A drink" (got "${seen[2][1]}")`);
  must(seen[3][1] === 'START look closer   B back', `the horseshoe has no action: "START look closer   B back" (got "${seen[3][1]}")`);
  // back to the draught
  for (let i = 0; i < 6; i++) await press('left');
  await press('right', 'right');
  must(await line(0) === N['potion-of-healing'] + ' x2', `back on the draught (got "${await line(0)}")`);
  await press('a');
  let s = await st();
  must(s.bag['potion-of-healing'] === 1 && s.hp > 1, `A drinks one: one left, HP up from 1 (bag ${J(s.bag)}, hp ${s.hp})`);
  must(/^HP \d+\/\d+\.$/.test(await line(1) || ''), `the strip says what it did: "HP n/max." (got "${await line(1)}")`);
  must(await top() === 'page:bag', 'and the bag stays open');
  // wear the dagger: it goes to the hand, the club comes back to the bag and shows
  for (let i = 0; i < 6; i++) await press('left');
  must(await line(0) === N.dagger, `the dagger again (got "${await line(0)}")`);
  await press('a');
  s = await st();
  must(s.worn.weapon === 'dagger' && s.bag.club === 1 && !s.bag.dagger, `A wears the dagger; the club goes back in the bag (worn ${J(s.worn)}, bag ${J(s.bag)})`);
  must(await line(0) === N.club, `the club is in the bag now, the dagger is not (first thing "${await line(0)}")`);
  // read: the note's card opens (look only) and B comes back to the bag
  await press('right');
  must(await line(0) === N['fathers-note'], `the note (got "${await line(0)}")`);
  await press('a'); await g.wait(300);
  must(await top() !== 'page:bag', `A on the note opens its card over the bag (top ${await top()})`);
  await press('b'); await g.wait(300);
  must(await top() === 'page:bag' && await line(0) === N['fathers-note'], `B comes back to the note (top ${await top()}, "${await line(0)}")`);
  await press('b'); await g.wait(300);
  must(await g.ev('return window.__BG.closed') && await top() !== 'page:bag', 'B closes My bag');
  must((await g.errors).length === 0, `no page errors (${J(await g.errors)})`);
} catch (x) { if (x.message !== 'stop') must(false, x.stack); }
clearTimeout(dog); await g.close();
console.log(failed ? `${STEP}: ${failed} failed` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
