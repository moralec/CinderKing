// step 306 (card CK-121): data/world.json - every quest thing says what it is for in Rowan's voice ("use_note"); the keys say what
// they did once used ("used_note")
import { run } from './lib.mjs';
import { USE, USED } from './notes.mjs';
run(306, { also: ['data.notes', 'data.orphans', 'data.sprites', 'data.quests'] }, async (t) => {
  const W = t.json(), qi = W.quest_items || [];
  for (const [id, line] of Object.entries(USE)) {
    const it = qi.find((x) => x.id === id);
    t.must(it, `quest_items has no "${id}" any more: add the fields, do not remove or rename a quest thing`);
    t.must(it.use_note === line, `quest_items "${id}": "use_note" must be word for word ${JSON.stringify(line)} (it is ${JSON.stringify(it.use_note)})`);
    t.must(USED[id] ? it.used_note === USED[id] : it.used_note === undefined, `quest_items "${id}": "used_note" must be ${USED[id] ? 'word for word ' + JSON.stringify(USED[id]) : 'absent'} (it is ${JSON.stringify(it.used_note)})`);
  }
  t.must(qi.every((x) => USE[x.id]), `every quest thing needs its use_note: ${qi.filter((x) => !USE[x.id]).map((x) => x.id).join(', ')}`);
  const bk = qi.find((x) => x.id === 'brass-key');
  t.must(bk.name === 'Brass Key' && /old chest by your bed/.test(bk.desc), 'the Brass Key keeps its name and its desc');
  await t.play();
  t.must(await t.ev(`DB.world.quest_items.find(i => i.id === 'brass-key').use_note`) === USE['brass-key'], 'the game does not read the new field (DB.world.quest_items)');
});
