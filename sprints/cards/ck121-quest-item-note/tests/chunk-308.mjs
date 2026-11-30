// step 308 (card CK-121): js/itemnote.js - ItemNote.note(id): the line a quest thing's card says for Rowan: its used_note once
// used, else its use_note, else 'I should keep this safe.'; null for a thing that is no quest thing
import { run } from './lib.mjs';
import { USE, USED, openChest } from './notes.mjs';
run(308, { also: ['ui.chests.loot', 'ui.title.new'] }, async (t) => {
  await t.play();
  t.must(await t.ev(`typeof ItemNote === 'object' && typeof ItemNote.note === 'function' && typeof ItemNote.used === 'function'`), 'js/itemnote.js must define ItemNote.note(id) beside ItemNote.used(id)');
  const n = (id) => t.ev(`ItemNote.note(${JSON.stringify(id)})`);
  t.must((await t.ev('ItemNote.KEEP')) === 'I should keep this safe.', 'ItemNote.KEEP must be "I should keep this safe."');
  t.must((await n('brass-key')) === USE['brass-key'], `the Brass Key, not used yet: ItemNote.note must be its use_note ${JSON.stringify(USE['brass-key'])} (it is ${JSON.stringify(await n('brass-key'))})`);
  t.must((await n('gravecallers-bell')) === USE['gravecallers-bell'], 'a quest thing with only a use_note: ItemNote.note is its use_note');
  t.must((await n('rapier')) === null && (await n('potion-of-healing')) === null, 'a thing that is no quest thing (rapier, potion of healing): ItemNote.note must be null');
  await t.ev(`DB.world.quest_items.push({ id: 'test-pebble', name: 'Pebble', desc: 'A pebble.' })`);
  t.must((await n('test-pebble')) === 'I should keep this safe.', 'a quest thing with no use_note: ItemNote.note must be ItemNote.KEEP');
  await t.ev(`DB.world.quest_items.pop()`);
  await openChest(t);
  t.must((await n('brass-key')) === USED['brass-key'], `once the chest by the bed is open, the Brass Key's ItemNote.note must be its used_note ${JSON.stringify(USED['brass-key'])} (it is ${JSON.stringify(await n('brass-key'))})`);
  t.must((await n('crypt-key')) === USE['crypt-key'], 'the Crypt Key, not used yet: its use_note');
});
