// step 357 (code: js/packpage.js): A on Items with an empty bag says "The bag is empty." and the menu stays
import { run } from './lib.mjs';
import { newGame } from './hm.mjs';
run(357, { must: ['ui.items.list'], also: ['ui.menu'] }, async (t) => {
  await newGame(t);
  const bag = await t.ev('Pack.rows().length');
  t.must(bag === 0, `a new game starts with an empty bag (it has ${bag} rows): the test needs that`);
  await t.START(300);
  t.must(await t.cursorTo(/^Items\b/i, { max: 12 }), 'START: the cursor never reaches "Items"');
  await t.A(400);
  const all = (await t.lines()).join(' ') + ' ' + JSON.stringify((await t.state()).dialogue || '');
  t.must(/bag is empty/i.test(all), `A on Items with an empty bag must say "The bag is empty." (the screen shows: ${all.slice(0, 200)})`);
  await t.readAll();
  const vis = await t.ev('!!(Menu.box && Menu.box.visible)');
  t.must(vis, 'after the message the menu must still be on screen (it is hidden: the screen is blank)');
  await t.B(300);
});
