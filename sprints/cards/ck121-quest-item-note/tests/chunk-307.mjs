// step 307 (card CK-121): js/itemnote.js (new) - ItemNote.used(id): has this quest thing done its work? (its locked chest is open, or
// the quest step that needs it is behind)
import { run } from './lib.mjs';
import { openChest } from './notes.mjs';
run(307, { also: ['ui.chests.loot', 'ui.title.new'] }, async (t) => {
  t.newTag('itemnote', 'itemtable');
  await t.play();
  t.must(await t.ev(`typeof ItemNote === 'object' && typeof ItemNote.used === 'function'`), 'js/itemnote.js must define const ItemNote = { used(id), ... }');
  const u = (id) => t.ev(`ItemNote.used(${JSON.stringify(id)})`);
  t.must((await u('brass-key')) === false && (await u('crypt-key')) === false, 'a new game: neither the Brass Key nor the Crypt Key has been used');
  t.must((await u('gravecallers-bell')) === false && (await u('rapier')) === false && (await u('no-such-thing')) === false, 'a thing nothing needs is never "used": the bell, a rapier, an unknown id');
  const pages = await openChest(t);
  t.must(pages.some((p) => /^You open the chest with the Brass Key/.test(p)), `set-up: the chest by the bed opens with the Brass Key (pages: ${JSON.stringify(pages)})`);
  t.must((await u('brass-key')) === true, 'after the chest by the bed is opened with it, ItemNote.used("brass-key") must be true');
  t.must((await u('crypt-key')) === false, 'opening the chest does not use the Crypt Key');
  await t.ev(`T.hookPlay('main', 0, 4)`, 90000); await t.ev('T.shut()');
  t.must((await t.ev('G.quest.stage')) === 4, 'set-up: chapter 1 played through the crypt gate (stage 4)');
  t.must((await u('crypt-key')) === true, 'after the crypt gate is unlocked (the step that needs the Crypt Key is behind), ItemNote.used("crypt-key") must be true');
  t.must((await u('cinder-key')) === false, 'the Cinder Key is not used before the Cindergate');
});
