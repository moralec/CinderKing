// step 358 (code: js/itemslist.js): the Items list keeps its cream panel behind the rows
import { run } from './lib.mjs';
import { newGame } from './hm.mjs';
run(358, { must: ['ui.items.list', 'ui.items.drink'], also: ['ui.items.equip'] }, async (t) => {
  await newGame(t);
  await t.ev("(() => { for (const id of ['potion-of-healing', 'potion-of-healing', 'chain-shirt']) window.__game.actions.addItem(id); return 1; })()");
  await t.START(300);
  t.must(await t.cursorTo(/^Items\b/i, { max: 12 }), 'START: the cursor never reaches "Items"');
  await t.A(400);
  const p = await t.ev(`(() => { const box = ItemList.text && ItemList.text.parentContainer; if (!box) return null;
    const panel = box.list[0]; return { open: !!Pack.open, vis: box.visible, sep: panel !== ItemList.g, cmds: panel.commandBuffer ? panel.commandBuffer.length : 0 }; })()`);
  t.must(p && p.open && p.vis, `A on Items with things in the bag opens the list (state ${JSON.stringify(p)})`);
  t.must(p && p.sep, 'the list\'s glyph layer must not be its panel (ItemList.g is the panel graphics: every redraw wipes the panel)');
  t.must(p && p.cmds > 0, `the Items list must sit on a drawn panel (the panel graphics is empty: the rows are drawn on the bare map)`);
  const lines = (await t.lines()).join(' ');
  t.must(/potion/i.test(lines), `the list shows the potions (it shows: ${lines.slice(0, 160)})`);
});
