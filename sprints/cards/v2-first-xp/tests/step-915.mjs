// step 915 (systems/walk.js: XP for a first talk and a first look): node plans/v2-first-xp/tests/step-915.mjs (build folder)
// The author: "experience after every fight, interaction"; the approved pop-ups mock-up (30 Nov): "a first look or a first talk
// gives a small gold +5 XP". game.json xp_first {person, thing}: once per person and per thing, kept in the save (seen.firsts).
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-915: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-915: no answer in 150 s'); process.exit(1); }, 150000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
const xp = () => g.ev('return __main.engine.state.hero.xp');
const walking = () => g.ev("const e = __main.engine; return !!(window.__game.idle && e.input.top() && e.input.top().name === 'walk' && !e.runner.running())");
async function pressA() {   // A, then A through any pages, until walking again
  await g.press('Space'); await g.wait(300);
  for (let i = 0; i < 12 && !(await walking()); i++) { await g.press('Space'); await g.wait(300); }
  await g.wait(200);
}
try {
  await g.ev(`const e = __main.engine; e.walk.encounters(false); e.content.game.xp_first = {person: 5, thing: 2};
    const pk = e.content.pack;
    pk.places.unshift({who: 'mabel-fenn', at: 'brindlemere#pella-well', facing: 'left'});
    pk.talks['mabel-fenn'] = [{greet: ['Morning, Rowan.']}];
    await e.walk.enter({map: 'brindlemere', x: 37, y: 27, facing: 'up'}, null); await e.walk.refresh(); return 1`);
  for (let i = 0; i < 50 && !(await walking()); i++) await g.wait(100);   // the fade in is done
  // 1. a first look (the village well, north of Rowan): +2
  const x0 = await xp();
  await g.ev(`await __main.engine.actors.put('rowan', 37, 27, 'up'); return 1`);
  await pressA();
  const x1 = await xp();
  must(x1 === x0 + 2, `the first look at a thing gives xp_first.thing (xp ${x0} -> ${x1}, wanted +2)`);
  const pop = await g.ev(`return __main.engine.text.drawn().map((t) => t.text).filter((t) => /XP/.test(t))`);
  must(pop.some((t) => /\+2 XP/.test(t)), `it shows as the +XP pop-up (got ${J(pop)})`);
  await pressA();
  must((await xp()) === x1, `the second look gives nothing (xp ${x1} -> ${await xp()})`);
  // 2. a first talk: +5
  await g.ev(`await __main.engine.actors.put('rowan', 40, 25, 'left'); return 1`);
  await pressA();
  const x2 = await xp();
  must(x2 === x1 + 5, `the first talk with a person gives xp_first.person (xp ${x1} -> ${x2}, wanted +5)`);
  await pressA();
  must((await xp()) === x2, 'the second talk gives nothing');
  // 3. kept in the state, so a save keeps it
  const firsts = await g.ev('return (__main.engine.state.seen || {}).firsts');
  must(J(firsts) === J(['thing:well', 'person:mabel-fenn']), `the state keeps seen.firsts (got ${J(firsts)})`);
  // 4. no xp_first: nothing
  await g.ev(`const e = __main.engine; delete e.content.game.xp_first; e.content.pack.things.push({id: 't915-b', at: 'brindlemere#kettle-step', says: [{pages: ['Another.']}]}); await e.walk.refresh(); await e.actors.put('rowan', 39, 23, 'up'); return 1`);
  const x3 = await xp(); await pressA();
  must((await xp()) === x3, 'a game without xp_first gives no XP');
} catch (x) { failed++; console.log(`FAIL step-915: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-915' : 'PASS step-915'); process.exit(failed ? 1 : 0);
