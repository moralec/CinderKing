// step 365 (pictures + data/portraits.json): the 15 approved dialogue portraits come into the game
import { run } from './lib.mjs';
import { PEOPLE, MOODS, same, portrait } from './talk.mjs';
run(365, { also: ['ui.layout.battle', 'data.sprites'] }, async (t) => {
  for (const id of PEOPLE) for (const m of MOODS) t.must(same(`assets/portraits/${id}-${m}.png`, portrait(id, m)), `assets/portraits/${id}-${m}.png must be a byte-for-byte copy of plans/ck96a-talk-box/assets/portraits/${id}-${m}.png`);
  const P = t.json('data/portraits.json');
  t.must(JSON.stringify(P.people) === JSON.stringify(PEOPLE), `data/portraits.json needs "people": ${JSON.stringify(PEOPLE)} (it has ${JSON.stringify(P.people)})`);
  t.must(P.sheet === 'assets/portraits.png' && P.monsters && P.monsters.rat, 'data/portraits.json: the battle portraits ("sheet", "monsters") must stay as they are');
  await t.play();
  const st = await t.state(); t.must(st.idle && st.map === 'town', 'after a new game Rowan is not free to move in Brindlemere');
});
