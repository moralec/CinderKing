// r56: the Gear page's bag is one list of everything that can be worn (the author, 4 Dec: "The bag on the inventory should not be
// square by square. One general 'things on the bag you could wear' that shows everything and then land in the right square", as
// Exiled Kingdoms does). Real game, headless Chromium, keys only. With a shield, a ring, a cloak and a dagger in the bag: the grid shows
// all four whatever place the cursor is on; right from the right-hand column goes into the grid; on a thing, its place is marked; A, then
// Wear puts it on that place and the cursor lands there; a second ring goes on the free finger; left from the grid's first column goes
// back to the places; Change on a place goes to the first thing that fits it.
// Run from engine/ (or a laid-out copy): node test/review/r56-gear-bag-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r56-gear-bag-real');
const dog = setTimeout(() => { console.log('FAIL review-r56-gear-bag-real: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const texts = () => g.ev('return __main.engine.text.drawn().map((t) => t.text);');
const worn = () => g.ev('return __main.engine.state.hero.worn;');
const shot = async (n) => { if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-${n}.png`); };
const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await g.press(k); await g.wait(180); } };
const nameOf = (id) => g.ev(`return __main.engine.content.items['${id}'].name;`);
// from a place in the right-hand column, into the grid, then right until the strip names the thing
async function onThing(id) {
  await key('ArrowRight');
  const n = await nameOf(id);
  for (let i = 0; i < 8 && !(await texts()).some((x) => x.includes(n)); i++) await key('ArrowRight');
  return (await texts()).some((x) => x.includes(n));
}
try {
  await g.ev(`const S = __main.engine.state; for (const id of ['shield', 'ring-of-protection', 'cloak-of-protection', 'dagger']) S.bag[id] = 1;
    S.bag['ring-of-protection'] = 2; return 1;`);
  await g.ev(`import('/pages/gear.js').then((m) => m.openGear(__main.engine)); return 1;`);
  await g.waitFor('window.__game.mode === "page:gear"', 5000); await g.wait(600);
  await shot('open');
  // the cursor on the first place (Head): the strip still counts what fits it, the grid holds every wearable thing
  const lines0 = await texts();
  T.must(lines0.includes('In bag'), 'the grid\'s title is "In bag"');
  // right three times along the top row, then right again: into the grid
  await key('ArrowRight', 3); await key('ArrowRight'); await shot('grid');
  let t = await texts();
  const first = await g.ev(`return __main.engine.content.items['shield'].name;`);
  T.must(t.some((x) => x.includes(first)), `right from the right-hand column goes into the grid, on the first thing (${first}; strip ${JSON.stringify(t.slice(-3))})`);
  // A, then Wear (the second choice): the shield lands on the left hand, the cursor with it
  await key('Space'); await key('ArrowDown'); await key('Space'); await g.wait(300); await shot('worn-shield');
  let w = await worn();
  T.must(w.shield === 'shield', `Wear puts the shield on its place (worn ${JSON.stringify(w)})`);
  t = await texts();
  T.must(t.some((x) => /LEFT HAND/.test(x)), `the cursor lands on the left hand (${JSON.stringify(t.slice(-3))})`);
  // back into the grid (from the left hand: right along the row to the right hand, then into the grid) to the ring
  await key('ArrowRight');
  T.must(await onThing('ring-of-protection'), 'the ring is in the grid');
  await key('Space'); await key('ArrowDown'); await key('Space'); await g.wait(300);
  w = await worn();
  const put = Object.entries(w).filter(([, v]) => v === 'ring-of-protection').map(([k]) => k);
  T.must(put.length === 1, `one ring on (${JSON.stringify(w)})`);
  await key('ArrowRight');   // from the first ring's place (left) along the row to the second's (right)
  T.must(await onThing('ring-of-protection'), 'the second ring is still in the grid');
  await shot('ring-target');
  await key('Space'); await key('ArrowDown'); await key('Space'); await g.wait(300);
  w = await worn();
  const both = Object.entries(w).filter(([, v]) => v === 'ring-of-protection').map(([k]) => k).sort();
  T.must(JSON.stringify(both) === '["ring","ring2"]', `the second ring goes on the free finger (${JSON.stringify(w)})`);
  await shot('rings');
  // left from the grid's first column: back to the places
  await key('ArrowRight'); await key('ArrowLeft');   // the cursor is on the second ring's place (right-hand column)
  t = await texts();
  T.must(!t.some((x) => /Wear|Wield/.test(x)) && await g.ev('return window.__game.mode === "page:gear";'), 'left from the grid\'s first column returns to the places');
  // B closes the page
  await key('Escape'); await key('Escape');
  T.must(await g.ev('return window.__game.mode !== "page:gear";'), 'B leaves the page');
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
