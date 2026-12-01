// step 944 (systems/walk.js: the places through engine.people, A on a person through systems/converse.js): node plans/v2-people/tests/step-944.mjs
// (build folder; exit 0 = pass). Design docs/designs/behaviour-pieces/DESIGN.md D5, D7 (approved 1 Dec). The walk's refresh hands the
// places to engine.people.apply (entering on enter), or, on a test's engine without engine.people, to actors.setPlaces as before; A on
// a person waits for engine.people.settle(who), then talkTo. On an engine without engine.people (the walk's older fixtures: review r17
// and r21, card V2WB's step 540, which sprints/v2pipe.sh runs after landing) the walk puts everyone through actors.setPlaces and talks
// at once, here with this folder's own stand-ins. With the real walk and people on the map "yard" (tests/_people.mjs walkPeopleEngine): a wanderer is put on
// its spot on entering, walks, is not sent home by a refresh or a talk, is put back on its spot when the map is entered again; A on it
// mid-step talks only once the step has ended; a standing person turns back to their place's facing after a talk.
import fs from 'node:fs'; import path from 'node:path';
import { walkPeopleEngine } from './_people.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-944: ${msg}`); } };
const J = (x) => JSON.stringify(x);
const dog = setTimeout(() => { console.log('FAIL step-944: no answer in 240 s'); process.exit(1); }, 240000);
try {
  // ---- the file
  const src = fs.readFileSync(path.resolve('systems/walk.js'), 'utf8');
  must(/import\s*\{\s*talkTo\s*\}\s*from\s+'\.\/converse\.js'/.test(src), "systems/walk.js imports talkTo from './converse.js'");
  must(!/\b(talkFor|lineFor|repliesFor|markAsked|setTurn)\b/.test(src), 'the talk has left systems/walk.js (no talkFor, lineFor, repliesFor, markAsked, setTurn)');
  must(/engine\.people\.apply\(/.test(src) && /engine\.people\.settle\(/.test(src) && /engine\.actors\.setPlaces\(/.test(src), 'systems/walk.js calls engine.people.apply and settle, and keeps actors.setPlaces for an engine without people');
  // ---- an engine without engine.people (a test's stand-in, as the walk's older fixtures make it): setPlaces and the talk at once
  {
    const places0 = [{ who: 'walker', at: 'yard#post', facing: 'down', walk: { wander: 'pen' } }, { who: 'stander', at: 'yard#corner', facing: 'right' }];
    const greet0 = (w) => [{ greet: [`Hi from ${w}.`] }];
    const e0 = await walkPeopleEngine({ places: places0, talks: { walker: greet0('walker'), stander: greet0('stander') }, people: false });
    must(!e0.people, 'the stand-in engine has no engine.people');
    await e0.enter('yard#start');
    const put = e0.log.filter((l) => l.startsWith('setPlaces '));
    must(put.length > 0 && put.every((l) => / walker@/.test(l) && / stander@/.test(l)), `no people: the walk puts the places through actors.setPlaces (${J(put.slice(-1))})`);
    must(J(e0.pos.walker) === J({ x: 3, y: 2, facing: 'down' }) && J(e0.pos.stander) === J({ x: 1, y: 4, facing: 'right' }), `no people: everyone on their spot (${J(e0.pos.walker)}, ${J(e0.pos.stander)})`);
    const s0 = e0.log.filter((l) => l.startsWith('step walker')).length;
    await e0.advance(3000);
    must(e0.log.filter((l) => l.startsWith('step walker')).length === s0, 'no people: nobody wanders');
    e0.pos[e0.hero] = { x: 2, y: 4, facing: 'left' };
    const m0 = e0.log.length;
    await e0.press('a');
    must(e0.log.slice(m0).some((l) => l.includes('Hi from stander')), `no people: A on a person talks at once (log ${J(e0.log.slice(m0, m0 + 3))})`);
    must(J(e0.pos.stander) === J({ x: 1, y: 4, facing: 'right' }), `no people: after the talk the person is back on "corner", facing right (at ${J(e0.pos.stander)})`);
  }

  // ---- a wanderer on the real walk
  const greet = (w) => [{ greet: [`Hello from ${w}.`] }];
  const places = [{ who: 'walker', at: 'yard#post', facing: 'down', walk: { wander: 'pen' } }, { who: 'stander', at: 'yard#corner', facing: 'right' }];
  const e = await walkPeopleEngine({ places, talks: { walker: greet('walker'), stander: greet('stander') } });
  const W = () => e.pos.walker, steps = () => e.log.filter((l) => l.startsWith('step walker'));
  await e.enter('yard#start');
  must(J(W()) === J({ x: 3, y: 2, facing: 'down' }), `entering "yard": the wanderer stands on its spot "post", 3,2 (at ${J(W())})`);
  must(J(e.pos.stander) === J({ x: 1, y: 4, facing: 'right' }), `the standing person is on "corner" (at ${J(e.pos.stander)})`);
  await e.advance(2500);
  must(steps().length > 0, `it walks (${steps().length} steps in 2.5 s)`);
  await e.until(e.people.settle('walker'));
  let live = { ...W() };
  await e.until(e.walk.refresh());
  must(W().x === live.x && W().y === live.y, `a refresh leaves it on its live cell ${live.x},${live.y} (at ${J(W())})`);
  // ---- A on it mid-step: the talk waits for the step's end
  let begun = null;
  for (let i = 0; i < 20000 && !begun; i++) { const n = steps().length; await e.advance(1); if (steps().length > n) begun = e.log[e.log.length - 1]; }
  must(!!begun, 'a step began');
  const to = { ...W() };
  const near = [[0, 1, 'up'], [0, -1, 'down'], [1, 0, 'left'], [-1, 0, 'right']].map(([dx, dy, f]) => ({ x: to.x + dx, y: to.y + dy, facing: f }))
    .find((c) => !e.map.solid(c.x, c.y) && !e.actors.at(c.x, c.y));
  e.pos[e.hero] = near;
  const mark = e.log.length;
  await e.press('a');
  const tail = e.log.slice(mark), endAt = tail.findIndex((l) => l.startsWith('stepped walker')), talkAt = tail.findIndex((l) => l.includes('Hello from walker'));
  must(endAt >= 0 && talkAt > endAt, `A on the wanderer mid-step: the step ends, then the talk (log ${J(tail.slice(0, 4))})`);
  must(e.pos.walker.facing === { up: 'down', down: 'up', left: 'right', right: 'left' }[near.facing], `it turned to the hero (facing ${e.pos.walker.facing})`);
  must(W().x === to.x && W().y === to.y, `after the talk it is not sent home: still at ${to.x},${to.y} (at ${J(W())})`);
  // ---- a standing person turns back after a talk
  e.pos[e.hero] = { x: 2, y: 4, facing: 'left' };
  await e.until(e.people.settle('walker'));
  if (W().x === 2 && W().y === 4) e.pos.walker = { x: 4, y: 3, facing: 'down' };
  const before = e.log.length;
  await e.press('a');
  must(e.log.slice(before).some((l) => l.includes('Hello from stander')), 'A on the standing person: their talk');
  must(J(e.pos.stander) === J({ x: 1, y: 4, facing: 'right' }), `after the talk the standing person is back on "corner", facing right (at ${J(e.pos.stander)})`);
  // ---- leaving and entering again: the wanderer back on its spot
  await e.advance(3000); await e.until(e.people.settle('walker'));
  await e.enter('sample-hall#start');
  must(!e.pos.walker && e.people.wanderers().length === 0, 'in the hall: the wanderer is not there and does not walk');
  await e.enter('yard#start');
  must(J(W()) === J({ x: 3, y: 2, facing: 'down' }), `back in "yard": the wanderer is on its spot again (at ${J(W())})`);
  // ---- no step while the walk is busy: a step of the hero
  e.pos.walker = { x: 3, y: 2, facing: 'down' }; e.pos[e.hero] = { x: 6, y: 1, facing: 'down' };
  const n0 = steps().length;
  const going = e.walk.mode.press('down');
  for (let i = 0; i < 60; i++) { await e.advance(1); if (steps().length > n0 && e.walk.busy()) must(false, 'the wanderer stepped while the hero\'s step was on'); }
  await e.until(going);
} catch (x) { failed++; console.log(`FAIL step-944: threw ${x && x.stack ? x.stack.split('\n').slice(0, 3).join(' ') : x}`); }
clearTimeout(dog);
console.log(failed ? `step-944: ${failed} check(s) failed` : 'step-944: all checks pass');
process.exit(failed ? 1 : 0);
