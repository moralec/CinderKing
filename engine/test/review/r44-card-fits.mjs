// Review 9 (card V2IC, the item card): core/itemfacts.js on the build folder's own data. Every word the card writes stays inside its
// box on the 320x240 screen (8 px a letter: the swap row "E Studded Leather Armor → Red Dragon Scale Mail" and the heavy crossbow's
// properties ran past the right edge), for every item, worn or not, from the bag, the Buy list and the Sell list. Also: "worn" is by
// the slot the thing is worn in, a plain "NdD" heal is read, and a shop's card names the pack and the shop's price.
// Run from the build folder: node test/review/r44-card-fits.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('review-r44-card-fits');
const E = await import(pathToFileURL(path.resolve('test/fixtures/v2-items-card/tests/engine.mjs')).href);
const IF = await load('core/itemfacts.js');
const e = await E.mkEngine(); const c = e.content, L = c.layouts.card, s = e.state;
const LETTER = 8;                                                   // Press Start 2P: every letter 8 px (gfx/text.js)
const edge = Math.min(...L.panels.map(([x, , w]) => x + w)) - 2;    // inside the boxes' right edge
const bad = [];
const fits = (str, x, limit, what) => { if (str && x + str.length * LETTER > limit && bad.length < 12) bad.push(`${what} "${str}" ends at ${x + str.length * LETTER} (limit ${limit})`); };
const slotOf = (i) => i.slot || (['weapon', 'armor', 'shield'].includes(i.kind) ? i.kind : null);
const all = Object.values(c.items);
let cards = 0;
for (const item of all) {
  const slot = slotOf(item);
  // not worn, and worn against every other thing of its slot (the swap row names both)
  const wornSets = [{}, ...(slot ? all.filter((o) => slotOf(o) === slot && o.id !== item.id).map((o) => ({[slot]: o.id})) : [])];
  if (slot) wornSets.push({[slot]: item.id});
  for (const worn of wornSets) {
    s.hero.worn = worn; s.bag = worn[slot] === item.id ? {} : {[item.id]: 3}; s.gold = 215.5; s.hero.hp = 3;
    for (const [ctx, price] of [['bag'], ['buy', 1], ['buy', 1000], ['sell', 1]]) {
      let k; try { k = IF.card(item.id, s, c, ctx, price); } catch (x) { bad.push(`${item.id} (${ctx}) threw ${x.message}`); continue; }
      cards++;
      fits(k.name, L.name[0], edge, 'name'); fits(k.line, L.line[0], edge, 'line');
      k.facts.forEach((f) => fits(f, L.facts[0], edge, 'fact'));
      k.rows.forEach((r, i) => {
        if (Array.isArray(r)) r.forEach((t, j) => fits(t, L.cols_x[j], j < 2 ? L.cols_x[j + 1] - LETTER / 2 : L.mark_x - 2, `column ${j}`));
        else fits(r, L.cols_x[0], k.marks[i] ? L.mark_x - 2 : edge, 'row');
      });
      fits(k.sentence, L.foot[0][0], edge, 'sentence'); fits(k.money, L.foot[1][0], edge, 'money'); fits(k.keys, L.foot[2][0], edge, 'keys');
      T.must(k.facts.length <= 3, `${item.id}: at most three facts (got ${k.facts.length})`);
    }
  }
}
T.must(bad.length === 0, `every card's words stay inside their boxes (${cards} cards; ${bad.join(' | ')})`);
T.must(cards > 300, `the cards of every item were made (${cards})`);

// "worn" is by value: a thing worn in a slot that is not its own kind (a dagger held as the weapon is the usual case; here a shield
// put in a slot named 'offhand') is worn, its card offers "take off" and says what Rowan is WITHOUT it.
s.hero.worn = {offhand: 'shield'}; s.bag = {}; s.hero.hp = null;
const k1 = IF.card('shield', s, c, 'bag');
T.must(k1.act === 'off' && k1.head[2] === c.texts.card.without, `a shield worn in "offhand" is worn: act off, head WITHOUT (got ${k1.act}, ${k1.head[2]})`);
const k2 = IF.card('shield', s, c, 'sell', 5);
T.must(k2.money === c.texts.card.worn_sell && !k2.can, `and the Sell card will not sell it while worn (got "${k2.money}", can ${k2.can})`);

// a plain "NdD" heal (no "+K"): the spec reads it; it threw "bad dice"
c.items['test-tonic'] = {id: 'test-tonic', name: 'Test Tonic', kind: 'potion', cost_gp: 5, effect: {heal: '1d4'}};
s.hero.worn = {}; s.bag = {'test-tonic': 1}; s.hero.hp = 1;
let threw = null, k3 = null; try { k3 = IF.card('test-tonic', s, c, 'bag'); } catch (x) { threw = x.message; }
T.must(!threw && k3.facts[0] === 'Heals 1d4 HP: 1 to 4.', `a "1d4" heal reads "Heals 1d4 HP: 1 to 4." (got ${threw || JSON.stringify(k3.facts[0])})`);

// the shop's card: a pack is named as the Buy list names it, and the line under the name says the shop's price, as the keys do
s.bag = {}; s.gold = 10;
const k4 = IF.card('torch', s, c, 'buy', 1, 10);
T.must(k4.name === 'Torch (x10)' && k4.line === 'Gear · 1 gp' && !k4.keys, `the torches' Buy card: "Torch (x10)", "Gear · 1 gp", no keys line (the author 29 Nov: A selects, B back, no key hints) (got "${k4.name}", "${k4.line}", "${k4.keys}")`);
const k5 = IF.card('club', s, c, 'buy', 1);
T.must(k5.name === 'Club' && k5.line === 'Simple weapon · 1 gp', `a club's Buy card says 1 gp, the shop's price (got "${k5.name}", "${k5.line}")`);
const k6 = IF.card('club', s, c, 'bag');
T.must(/0\.1 gp$/.test(k6.line), `from the bag the club's line keeps its own price (got "${k6.line}")`);
T.end();
