// step 946 (hook.js: where(who), and idle false while a wanderer steps): node plans/v2-people/tests/step-946.mjs (build folder; exit 0 = pass)
// Design docs/designs/behaviour-pieces/DESIGN.md D10 (approved 1 Dec). With a stand-in window and an engine on the sample game:
// window.__game.where(who) gives a person's live cell and facing (a fresh copy) or null; idle is false while engine.people.moving()
// and as before otherwise (and on an engine with no people); places is as before: where the story puts people. No browser.
import { use, sampleFiles } from './_people.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-946: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
  globalThis.window = {};
  const { installHook } = await use('hook.js');
  const Ct = await use('core/content.js'), St = await use('core/state.js');
  const getJson = sampleFiles();
  const content = await Ct.loadContent(getJson);
  const hall = await Ct.loadMap(content, 'sample-hall', getJson);
  const pos = { 'keeper-wren': { x: 6, y: 7, facing: 'left' }, [content.cast.hero.id]: { x: 7, y: 8, facing: 'up' } };
  let moving = false;
  const walkMode = { name: 'walk', busy: () => false };
  const engine = { ready: true, content, state: St.newState(content.game, content.srd.rules),
    fx: { fading: () => false }, input: { top: () => walkMode },
    map: { current: () => hall, solid: () => false },
    actors: { where: (w) => (pos[w] ? { ...pos[w] } : null), at: () => null },
    people: { moving: () => moving } };
  installHook(engine);
  const g = globalThis.window.__game;
  must(typeof g.where === 'function', 'window.__game.where is a function');
  if (typeof g.where === 'function') {
    must(J(g.where('keeper-wren')) === J({ x: 6, y: 7, facing: 'left' }), `where("keeper-wren") gives the live cell 6,7 facing left (got ${J(g.where('keeper-wren'))})`);
    const w = g.where('keeper-wren'); w.x = 99;
    must(pos['keeper-wren'].x === 6, 'where gives a copy');
    must(g.where('nobody') === null, 'where of a person not on the map is null');
  }
  // places: where the story puts people (Wren's place is the hall's "keeper", 4,5), not her live cell
  must(J(g.places) === J([{ who: 'keeper-wren', x: 4, y: 5, facing: 'down' }]), `places is as before: the story's cell (got ${J(g.places)})`);
  // idle
  must(g.idle === true, 'idle with nothing moving');
  moving = true;
  must(g.idle === false, 'idle is false while a wanderer is mid-step (engine.people.moving())');
  moving = false;
  must(g.idle === true, 'idle again once the step ends');
  globalThis.window = {}; const bare = { ...engine }; delete bare.people; installHook(bare);
  must(globalThis.window.__game.idle === true, 'an engine with no people: idle as before');
  walkMode.busy = () => true;
  must(globalThis.window.__game.idle === false, 'a busy top mode still makes idle false');
} catch (e) { failed++; console.log(`FAIL step-946: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
console.log(failed ? `step-946: ${failed} check(s) failed` : 'step-946: all checks pass');
process.exit(failed ? 1 : 0);
