// step 361 (data: data/world.json): the Prologue's gates, word for word from the approved script (story/PROLOGUE-SCRIPT.md, Scene 0)
import { run } from './lib.mjs';
const EAST = "Hmm... the Thornwood road. Brother Tobin's graveyard is in there, and the old crypt. Not a place to wander on my own.";
const NSW = { north: "The north road. Father took this way, two winters ago. Days of walking, and I've nothing packed.",
  south: 'Willowfen. Reeds, mud and midges... and worse, people say. No thank you.',
  west: "The coast road. Wreckers out that way, Pella says. And I'd never be back before dark." };
const MAREN = ['Brindlemere has stood by its pond for three hundred years.', 'Orwyn was looking for you, Rowan. Down by the water.'];
run(361, { also: ['data.zones', 'data.people', 'data.quests', 'data.quests.flow', 'data.notes', 'data.orphans', 'data.reachable'] }, async (t) => {
  const W = t.json(), raw = t.file('data/world.json');
  const B = (W.closed || []).filter((e) => e && e.zone === 'brindlemere');
  t.must(B.length === 2, `"closed" must have two entries for brindlemere (east; north, south, west): it has ${B.length}`);
  const e1 = B.find((e) => e.until === 'chapter-1'), e2 = B.find((e) => e.until === 'chapter-2');
  t.must(e1 && JSON.stringify(Object.keys(e1.exits || {})) === '["east"]', `the entry "until": "chapter-1" must close only the east road (${JSON.stringify(e1 && e1.exits)})`);
  t.must(e1.exits.east === EAST, `the east road's line must be word for word ${JSON.stringify(EAST)} (it is ${JSON.stringify(e1.exits.east)})`);
  t.must(e2 && JSON.stringify(Object.keys(e2.exits || {}).sort()) === '["north","south","west"]', `the entry "until": "chapter-2" must close north, south and west (${JSON.stringify(e2 && e2.exits)})`);
  for (const [side, line] of Object.entries(NSW)) t.must(e2.exits[side] === line, `the ${side} road's line must be word for word ${JSON.stringify(line)} (it is ${JSON.stringify(e2.exits[side])})`);
  t.must(!e1.opens && !e2.opens, 'the new entries have no "opens" line (the script has none)');
  const q = (id) => [...W.quests.main, ...W.quests.side].find((x) => x.id === id);
  for (const id of ['the-restless-crypt', 'cellar-rats']) t.must(q(id).until === 'done:lost-things', `the quest ${id} must have "until": "done:lost-things" (it has ${JSON.stringify(q(id).until)})`);
  t.must(!q('lost-things').until, 'Orwyn\'s quest lost-things must not wait for anything');
  const n = (id) => W.npcs.find((x) => x.id === id);
  t.must(JSON.stringify(n('elder-maren').lines) === JSON.stringify(MAREN), `Elder Maren's lines must be word for word ${JSON.stringify(MAREN)} (they are ${JSON.stringify(n('elder-maren').lines)})`);
  t.must(n('sergeant-brakenridge').title === 'Warden of the Greenway', `Sergeant Brakenridge's title must be "Warden of the Greenway" (it is ${JSON.stringify(n('sergeant-brakenridge').title)})`);
  t.must(/\n {3}\{"id": "elder-maren", /.test(raw) && /\n {3}\{"id": "cellar-rats", /.test(raw), 'data/world.json must keep its layout: one person, one quest per line');
  await t.play();
  t.must(await t.ev("DB.world.closed.filter(e => e.zone === 'brindlemere').length === 2"), 'the game does not see the two "closed" entries of Brindlemere in DB.world');
  const st = await t.state(); t.must(st.idle && st.map === 'town', 'after a new game Rowan is not free to move in Brindlemere');
});
