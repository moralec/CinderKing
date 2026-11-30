// step 363 (code: js/closed.js): a mission that waits cannot start: in the Prologue Pella says her own lines, not the rats
import { run } from './lib.mjs';
import { newGame, idx, talkTo, lostThingsDone } from './gates.mjs';
run(363, { must: ['story.side.cellar-rats'], also: ['data.reachable'] }, async (t) => {
  await newGame(t);
  t.must(await t.ev(`typeof Closed.waits === 'function'`), 'js/closed.js must define Closed.waits(q)');
  const w = (kind, id) => t.ev(`Closed.waits(DB.world.quests.${kind}.find(q => q.id === '${id}'))`);
  t.must((await w('side', 'cellar-rats')) === true && (await w('main', 'the-restless-crypt')) === true, 'a new game: Closed.waits must be true for cellar-rats and the-restless-crypt');
  t.must((await w('side', 'lost-things')) === false, 'Closed.waits must be false for Orwyn\'s lost-things (it waits for nothing)');
  const r = await idx(t, 'side', 'cellar-rats');
  t.must((await t.ev(`Tales.current(DB.world.quests.side[${r}])`)) === null, 'a new game: Tales.current(cellar-rats) must be null while it waits');
  const said = await talkTo(t, 'side', r), all = said.join(' | ');
  t.must(said.length >= 1, 'A on Pella at her bar showed no page');
  t.must(!/size of a dog|ate a ham/i.test(all), `in the Prologue Pella must not give "Rats in the Kettle" (she said: ${all.slice(0, 240)})`);
  t.must(/^Pella/.test(said[0]), `in the Prologue A on Pella shows her own lines, "Pella Thrushcombe: ..." (she said: ${all.slice(0, 240)})`);
  t.must((await t.ev(`T.quest('side', ${r}).stage`)) === 0, 'in the Prologue Pella\'s quest must stay at stage 0');
  const s = await lostThingsDone(t);
  t.must(s === 'done', `set-up: Orwyn's mission did not finish through the hook (status ${s})`);
  t.must((await w('side', 'cellar-rats')) === false, 'once Orwyn\'s mission is done Closed.waits(cellar-rats) must be false');
  const said2 = (await talkTo(t, 'side', r)).join(' | ');
  t.must((await t.ev(`T.quest('side', ${r}).stage`)) === 1, `once Orwyn's mission is done A on Pella must start "Rats in the Kettle" (stage 1); she said: ${said2.slice(0, 200)}`);
});
