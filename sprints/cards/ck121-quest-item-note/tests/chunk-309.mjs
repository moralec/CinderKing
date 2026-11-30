// step 309 (card CK-121): js/itemtable.js - a quest thing's card: the ROWAN box says what it is for in Rowan's words (ItemNote.note);
// no "No use from the bag.", no quest step, no "Quest things stay in the bag." (the author, 25 Nov, playing CK58D)
import { run } from './lib.mjs';
import { USE, USED, flat, openChest, cardOf } from './notes.mjs';
const rowsOf = (tx) => { const h = tx.find((x) => x.text === 'ROWAN'); return h ? tx.filter((x) => x.x === h.x && x.y > h.y && x.y < h.y + 40).map((x) => x.text) : null; };
run(309, { must: [], also: ['ui.items.list', 'ui.items.compare', 'ui.chests.loot', 'ui.shop.buy'] }, async (t) => {
  const W = t.json(), log = W.quests.side.find((q) => q.id === 'lost-things').steps.find((s) => s.thing === 'brass-key').log;
  await t.play(); await t.ev(`window.__game.actions.setEncounters(false)`);
  await t.ev(`window.__game.actions.addItem('brass-key')`);
  let tx = await cardOf(t, 'Brass Key'), all = tx.map((x) => flat(x.text));
  const rows = rowsOf(tx);
  t.must(rows, `the Brass Key's card has no ROWAN box (${JSON.stringify(all)})`);
  t.must(flat(rows.join(' ')) === USE['brass-key'], `the Brass Key's ROWAN box must say ${JSON.stringify(USE['brass-key'])} in its rows (it says ${JSON.stringify(rows)})`);
  t.must(rows.every((r) => r.length <= 29), `every row of the box fits 29 letters (${JSON.stringify(rows)})`);
  t.must(!all.includes('No use from the bag.'), `a quest thing's card must not say "No use from the bag." (${JSON.stringify(all)})`);
  t.must(!all.some((x) => x.startsWith(flat(log).slice(0, 20))), `a quest thing's card must not show the quest step ${JSON.stringify(log)} (${JSON.stringify(all)})`);
  t.must(!all.includes('Quest things stay in the bag.'), `"Quest things stay in the bag." must go (${JSON.stringify(all)})`);
  t.must(all.includes('Not for sale: a quest item.') && all.includes('B back'), `the card still says "Not for sale: a quest item." and "B back" (${JSON.stringify(all)})`);
  // used: the chest by the bed opened with it (if it were in the bag again, its card says what it did)
  await openChest(t);
  await t.ev(`window.__game.actions.addItem('brass-key')`);
  tx = await cardOf(t, 'Brass Key');
  t.must(flat((rowsOf(tx) || []).join(' ')) === USED['brass-key'], `once its chest is open the Brass Key's box must say ${JSON.stringify(USED['brass-key'])} (it says ${JSON.stringify(rowsOf(tx))})`);
  // another quest thing, from its data
  await t.ev(`window.__game.actions.addItem('crypt-key')`);
  tx = await cardOf(t, 'Crypt Key');
  t.must(flat((rowsOf(tx) || []).join(' ')) === USE['crypt-key'], `the Crypt Key's box must say ${JSON.stringify(USE['crypt-key'])} (it says ${JSON.stringify(rowsOf(tx))})`);
  // a thing that is no quest thing and has no use keeps its words
  await t.ev(`window.__game.actions.addItem('rope-hempen-50-feet')`);
  tx = await cardOf(t, 'Rope, hempen (50 feet)'); all = tx.map((x) => flat(x.text));
  t.must(all.includes('No use from the bag.') && all.includes('Nothing to wear or drink.'), `a rope (no quest thing) still says "No use from the bag." and "Nothing to wear or drink." (${JSON.stringify(all)})`);
});
