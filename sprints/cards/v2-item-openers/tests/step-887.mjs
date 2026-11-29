// step 887 (pages/loot.js openLoot): node plans/v2-item-openers/tests/step-887.mjs (build folder)
// A barrel, crate, sack or chest on the one item screen (pages/itemscreen.js). The author, 29 Nov: "exactly the same screen 3 times with
// different titles: My bag, on sale, barrel etc."; containers are the ones painted on the map (story/drafts/KEEPSAKES-V2.md).
// openLoot(engine, {id, title, items}): titled with the container's name; A takes the thing under the cursor; TAKE ALL takes the rest;
// the screen closes when it is empty. What is taken is kept as searched things are today, in state.used (saved with the game):
// "loot:<container>:<item>" per thing, and the container's own id once it is empty, so the story's `used:<id>` and a thing's
// sprite_used work as they do now. Resolves with the ids taken. Self-contained: the words are set here.
import { openReal } from '../../../test/review/_game.mjs';
const STEP = 'step-887';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
const dog = setTimeout(() => { console.log(`FAIL ${STEP}: no answer in 150 s`); process.exit(1); }, 150000);
const WORDS = {"loot": {"note": "a barrel, crate, sack or chest (pages/loot.js, step 887)", "close": "close", "take": "take", "take_all": "TAKE ALL", "take_all_verb": "take all", "in_bag": "In my bag", "count": "{n} things", "one": "1 thing", "many": "{name} x{n}", "all": "Take all {n} things", "all_one": "Take the last thing"}};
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
  const BOX = ['dagger', {id: 'torch', count: 3}, 'potion-of-healing'];
  const N = await g.ev(`const it = __main.engine.content.items; return Object.fromEntries(['dagger', 'torch', 'potion-of-healing'].map((k) => [k, it[k].name]))`);
  await g.ev(`const s = __main.engine.state; s.bag = {}; s.hero.worn = {}; s.used = s.used.filter((u) => !u.includes('test-barrel')); return 1`);
  const open = () => g.ev(`try { const m = await import('/pages/loot.js'); const L = window.__LT = {closed: false, took: null, m};
    m.openLoot(__main.engine, {id: 'test-barrel', title: "THE KETTLE'S BARREL", items: ${J(BOX)}}).then((t) => { L.closed = true; L.took = t; }); return typeof m.openLoot; }
    catch (x) { return 'no pages/loot.js: ' + x.message; }`);
  const ok = await open();
  must(ok === 'function', `pages/loot.js exports openLoot (${ok})`);
  if (ok !== 'function') throw new Error('stop');
  await g.wait(300);
  must(await top() === 'page:loot', `the container is the top mode, "page:loot" (got ${await top()})`);
  let t = await texts();
  must(t.includes("THE KETTLE'S BARREL") && t.includes('TAKE ALL'), `the title is the container's name, and the TAKE ALL button is there (drawn ${J(t)})`);
  must(t.includes('In my bag') && t.includes('0 things'), `the side: "In my bag", "0 things" (drawn ${J(t)})`);
  must(await line(0) === N.dagger && await line(2) === 'A take   START look closer   B close', `the dagger first; keys "A take   START look closer   B close" (got "${await line(0)}" / "${await line(2)}")`);
  // A takes one at once
  await press('a');
  let s = await st();
  must(s.bag.dagger === 1 && s.used.includes('loot:test-barrel:dagger') && !s.used.includes('test-barrel'), `A takes the dagger: in the bag, "loot:test-barrel:dagger" in used, the barrel not yet (bag ${J(s.bag)}, used ${J(s.used)})`);
  must(await line(0) === N.torch + ' x3' && await top() === 'page:loot', `the torches next, "${N.torch} x3"; the barrel stays open (got "${await line(0)}")`);
  must((await texts()).includes('1 thing'), 'the side counts the bag: "1 thing"');
  await press('b'); await g.wait(300);
  must(await g.ev('return window.__LT.closed') && J(await g.ev('return window.__LT.took')) === J(['dagger']), `B closes it; it resolves with what was taken, ["dagger"] (got ${J(await g.ev('return window.__LT.took'))})`);
  // what is left survives a save: the state as JSON (what core/store.js writes) gives the same two things
  const left = await g.ev(`const m = window.__LT.m, s = JSON.parse(JSON.stringify(__main.engine.state)); return m.lootLeft(s, 'test-barrel', ${J(BOX)}).map((e) => e.id + 'x' + e.count)`);
  must(J(left) === J(['torchx3', 'potion-of-healingx1']), `the barrel still holds the torches and the draught, after a save (${J(left)})`);
  // again: the two left; down to TAKE ALL; it takes the rest and closes
  await open(); await g.wait(300);
  must(await line(0) === N.torch + ' x3', `opened again, the torches first: the dagger is gone (got "${await line(0)}")`);
  await press('down');
  must(await line(0) === 'Take all 2 things' && await line(2) === 'A take all   B close', `down: the button, "Take all 2 things", keys "A take all   B close" (got "${await line(0)}" / "${await line(2)}")`);
  await press('a'); await g.wait(300);
  s = await st();
  must(s.bag.torch === 3 && s.bag['potion-of-healing'] === 1 && s.bag.dagger === 1, `TAKE ALL takes the torches and the draught (bag ${J(s.bag)})`);
  must(await g.ev('return window.__LT.closed') && await top() !== 'page:loot', 'and closes the barrel');
  must(s.used.includes('test-barrel'), `the empty barrel is searched: its id is in used, as a searched thing's today (${J(s.used)})`);
  // the last thing taken with A closes it too
  await g.ev(`window.__LT.closed = false; window.__LT.m.openLoot(__main.engine, {id: 'test-crate', title: 'A CRATE', items: ['dagger']}).then(() => { window.__LT.closed = true; }); return 1`);
  await g.wait(300);
  await press('a'); await g.wait(300);
  s = await st();
  must(s.bag.dagger === 2 && await g.ev('return window.__LT.closed') && s.used.includes('test-crate'), `A on the last thing takes it and closes (bag ${J(s.bag)})`);
  // an empty container opens nothing and resolves at once
  const r = await g.ev(`const t = await window.__LT.m.openLoot(__main.engine, {id: 'test-crate', title: 'A CRATE', items: ['dagger']}); return [t, __main.engine.input.top().name]`);
  must(J(r[0]) === '[]' && r[1] !== 'page:loot', `an emptied container opens no screen (${J(r)})`);
  must((await g.errors).length === 0, `no page errors (${J(await g.errors)})`);
} catch (x) { if (x.message !== 'stop') must(false, x.stack); }
clearTimeout(dog); await g.close();
console.log(failed ? `${STEP}: ${failed} failed` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
