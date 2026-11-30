// step 373 (data/world.json): Orwyn's mission word for word (Scenes 1-3) and the Moonpetal Draught
import { run } from './lib.mjs';
import { X } from './orwyn.mjs';
run(373, { also: ['data.quests', 'data.quests.flow', 'data.quests.rewards', 'data.orphans', 'data.notes'] }, async (t) => {
  const W = t.json(), q = W.quests.side.find((x) => x.id === 'lost-things'), raw = t.file('data/world.json');
  t.must(q, 'the quest lost-things is missing');
  for (const k of ['id', 'name', 'giver', 'before', 'found_all', 'reward']) t.must(JSON.stringify(q[k]) === JSON.stringify(X.lost[k]), `lost-things "${k}" must be ${JSON.stringify(X.lost[k])} (it is ${JSON.stringify(q[k])})`);
  t.must(!('wait' in q), 'lost-things must have no "wait" any more (Orwyn\'s talk replaces it)');
  t.must(q.steps.length === 5, `lost-things must keep its 5 steps (it has ${q.steps.length})`);
  X.lost.steps.forEach((s, i) => t.must(JSON.stringify(q.steps[i]) === JSON.stringify(s), `lost-things step ${i + 1} must be word for word ${JSON.stringify(s).slice(0, 220)} (it is ${JSON.stringify(q.steps[i]).slice(0, 220)})`));
  const d = W.quest_items.find((x) => x.id === 'moonpetal-draught');
  t.must(JSON.stringify(d) === JSON.stringify(X.draught), `the quest item moonpetal-draught must be ${JSON.stringify(X.draught)} (it is ${JSON.stringify(d)})`);
  t.must(W.quest_items.some((x) => x.id === 'brass-key'), 'the Brass Key must stay');
  t.must(/\n {3}\{"id": "lost-things", [^\n]*"steps": \[\n {5}\{"type": "talk"/.test(raw), 'data/world.json must keep its layout: the quest header line, then one line per step');
  await t.play();
  const st = await t.state(); t.must(st.idle && st.map === 'town', 'after a new game Rowan is not free to move in Brindlemere');
});
