// step 965 (hook.js: arenaStep and battle.arena): node plans/v2-arena-menu/tests/step-965.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, "Fixed steps, the frame loop and the tests": actions.arenaStep(n, keys) steps the open arena fight and stops
// the frames stepping it; dx/dy hold for all n steps, a/drink/run go to the first only; drink takes an item id; drink and run are
// refused (no step, {ok: false}) when canPause is false; the hook's battle getter carries `arena`. hook.js is installed on the card's
// stage (window is a plain object in Node).
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-965: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-965: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
const POT = 'potion-of-healing';
try {
  const { F, stage, makeRng } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
  const Ar = await imp('systems/arena.js'), B = await imp('systems/battle.js');
  globalThis.window = {};
  const Hk = await imp('hook.js');
  const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
  const e = await stage(4); e.state.seen.ids = ['help:arena']; e.state.bag[POT] = 3; e.state.hero.hp = 5;
  e.ready = true; e.arena = Ar.createArena(e); e.battle = B.createBattle(e);
  Hk.installHook(engine());
  function engine() { return e; }
  const G = window.__game;
  must(typeof G.actions.arenaStep === 'function', 'actions.arenaStep is a function');
  let r = G.actions.arenaStep(5, {});
  must(r && r.ok === false && typeof r.why === 'string', `with no fight open: {ok: false, why} (got ${J(r)})`);
  must(!('arena' in G.battle), `before any arena fight battle has no arena member (got ${J(G.battle)})`);
  let result = null; e.battle.fight('giant-rat', {}).then((v) => { result = v; }); await flush();
  const b0 = G.battle.arena;
  must(b0 && b0.steps === 0 && b0.hero && b0.foe && typeof b0.canPause === 'boolean', `battle.arena is the arena's view (got ${J(b0)})`);
  // dx held for all n steps; the events returned
  r = G.actions.arenaStep(20, { dx: 1 });
  must(r.ok === true && Array.isArray(r.events) && r.arena && r.arena.steps === 20, `arenaStep(20, {dx: 1}): ok, 20 steps (got ${J(r).slice(0, 160)})`);
  must(r.arena.hero.x > b0.hero.x, `dx holds: Rowan walked right (x ${b0.hero.x} -> ${r.arena.hero.x})`);
  // the frames no longer step it
  e.arena.update(1000);
  must(G.battle.arena.steps === 20, 'after arenaStep the frames no longer step the fight');
  // a goes to the first step only: one press, one swing
  r = G.actions.arenaStep(40, { a: true });
  const swings = r.events.filter((x) => x.kind === 'swing' || x.kind === 'short').length;
  must(swings === 1, `a goes to the first step only: one swing in 40 steps (got ${swings})`);
  // drink by id: rolled, out of the bag, one step's drink
  let guard = 0; while (!G.battle.arena.canPause && !G.battle.arena.over && guard++ < 500) G.actions.arenaStep(1, {});
  const hp1 = G.battle.arena.hero.hp, left1 = e.state.bag[POT];
  r = G.actions.arenaStep(3, { drink: POT });
  const dr = r.events.filter((x) => x.kind === 'drink');
  must(r.ok && dr.length === 1 && e.state.bag[POT] === left1 - 1 && r.arena.hero.hp >= hp1, `drink: "${POT}" is drunk once and leaves the bag (events ${J(r.events)}; bag ${e.state.bag[POT]})`);
  // refused during a tell
  guard = 0; while (G.battle.arena.foe.state !== 'tell' && !G.battle.arena.over && guard++ < 3000) G.actions.arenaStep(1, { dx: 1 });
  if (!G.battle.arena.over) {
    const at = G.battle.arena.steps, left = e.state.bag[POT];
    r = G.actions.arenaStep(1, { drink: POT });
    must(r.ok === false && /pause/.test(r.why) && G.battle.arena.steps === at && e.state.bag[POT] === left, `drink during a tell: {ok: false}, no step, nothing drunk (got ${J(r)})`);
    r = G.actions.arenaStep(1, { run: true });
    must(r.ok === false && G.battle.arena.steps === at, `run during a tell: {ok: false}, no step (got ${J(r)})`);
  } else must(false, 'set-up: the fight ended before a tell');
  r = G.actions.arenaStep(0, {});
  must(r.ok === false, 'arenaStep(0) is refused');
  // to the end: stops there
  guard = 0; while (!G.battle.arena.over && guard++ < 400) r = G.actions.arenaStep(50, { dx: 1, a: true });
  must(G.battle.arena.over !== null, 'set-up: the fight ends');
  await flush(); if (e.defeat.release) { e.defeat.release(); await flush(); }
  must(['won', 'lost', 'fled'].includes(result), `the fight resolves (${result})`);
  r = G.actions.arenaStep(5, {});
  must(r.ok === false, 'after the fight arenaStep is refused');
  must(G.battle.arena && G.battle.arena.over === result, 'battle.arena keeps the last fight\'s view');
} catch (x) { failed++; console.log(`FAIL step-965: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-965' : 'PASS step-965'); process.exit(failed ? 1 : 0);
