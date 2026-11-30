// step 374 (data/world.json): what Orwyn, Pella, Maren and Mabel say during and after the mission
import { run } from './lib.mjs';
import { X } from './orwyn.mjs';
run(374, { also: ['data.people', 'data.notes', 'data.orphans', 'data.rest'] }, async (t) => {
  const W = t.json(), n = (id) => W.npcs.find((x) => x.id === id), raw = t.file('data/world.json');
  t.must(JSON.stringify(n('orwyn').talk) === JSON.stringify(X.orwyn), `Orwyn's "talk" must be word for word the list of the step (it is ${JSON.stringify(n('orwyn').talk).slice(0, 200)})`);
  t.must(JSON.stringify(n('pella-thrushcombe').talk) === JSON.stringify(X.pella), `Pella's "talk" must be the list of the step (it is ${JSON.stringify(n('pella-thrushcombe').talk).slice(0, 200)})`);
  t.must(JSON.stringify(n('elder-maren').after) === JSON.stringify(X.maren_after), `Elder Maren's "after" must be ${JSON.stringify(X.maren_after).slice(0, 200)}`);
  const mab = n('mabel-fenn').after || [];
  t.must(JSON.stringify(mab[0]) === JSON.stringify(X.mabel_hint), `Mabel Fenn's first "after" entry must be her hint ${JSON.stringify(X.mabel_hint)}`);
  t.must(mab.length === 4 && mab.slice(1).every((e) => e.done), 'Mabel Fenn keeps her three "done" entries after the hint');
  t.must(n('orwyn').name === 'Orwyn' && n('pella-thrushcombe').short === 'Pella' && n('elder-maren').lines.length === 2, 'names, short names and lines must stay');
  t.must(/\n {3}\{"id": "orwyn", [^\n]*"talk": \[/.test(raw), 'data/world.json must keep its layout: one person per line');
  await t.play();
  t.must(await t.ev(`Array.isArray(DB.world.npcs.find(n => n.id === 'orwyn').talk)`), 'the game does not see Orwyn\'s talks');
});
