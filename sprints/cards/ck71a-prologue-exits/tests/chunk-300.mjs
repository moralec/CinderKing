// step 300 (card CK-71, first slice): data/world.json - the town's exits are closed in the Prologue: a "closed" list (which zone,
// which exits, until which story flag, the line each exit says, the line when they open)
import { run } from './lib.mjs';
const WANT = { zone: 'brindlemere', until: 'chapter-1',
  exits: { north: 'Orwyn wants you home by dusk. The fields can wait.', east: 'The Thornwood is dark under its old trees. Orwyn wants you home by dusk.',
    south: 'Orwyn wants you home by dusk. The fens can wait.', west: 'The coast road can wait. Orwyn wants you home by dusk.' },
  opens: 'The roads out of Brindlemere lie open to you now.' };
run(300, { also: ['data.zones', 'data.notes', 'data.orphans', 'data.reachable'] }, async (t) => {
  const W = t.json();
  t.must(Array.isArray(W.closed), `data/world.json needs a top-level list "closed" (it has ${JSON.stringify(Object.keys(W))})`);
  const e = W.closed.find((x) => x && x.zone === 'brindlemere');
  t.must(e, `"closed" has no entry with "zone": "brindlemere" (${JSON.stringify(W.closed).slice(0, 200)})`);
  t.must(e.until === WANT.until, `the Brindlemere entry: "until" must be "chapter-1" (it is ${JSON.stringify(e.until)})`);
  t.must(e.exits && typeof e.exits === 'object' && !Array.isArray(e.exits), 'the Brindlemere entry: "exits" must be an object, side -> the line that side says');
  const z = W.zones.find((x) => x.id === 'brindlemere');
  t.must(JSON.stringify(Object.keys(e.exits).sort()) === JSON.stringify(Object.keys(z.neighbours).sort()), `the Brindlemere entry closes ${JSON.stringify(Object.keys(e.exits))}: it must close every side the zone has a neighbour on (${JSON.stringify(Object.keys(z.neighbours))})`);
  for (const [side, line] of Object.entries(WANT.exits)) t.must(e.exits[side] === line, `the ${side} exit's line must be word for word ${JSON.stringify(line)} (it is ${JSON.stringify(e.exits[side])})`);
  t.must(e.opens === WANT.opens, `"opens" must be word for word ${JSON.stringify(WANT.opens)} (it is ${JSON.stringify(e.opens)})`);
  const B = t.json('data/brindlemere.json');
  t.must(JSON.stringify(Object.keys(B.exits).sort()) === JSON.stringify(['east', 'north', 'south', 'west']), 'data/brindlemere.json: the town\'s exits must stay as they are');
  // the game still starts and walks as before (nothing reads the list yet)
  await t.play();
  t.must(await t.ev('Array.isArray(DB.world.closed) && DB.world.closed.length >= 1'), 'the game does not see the "closed" list in DB.world');
  t.must((await t.state()).idle && (await t.state()).map === 'town', 'after a new game Rowan is not free to move in Brindlemere');
});
