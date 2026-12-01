// step 918 (systems/walk.js: the hero's id from the cast): node plans/v2-hero-walk/tests/step-918.mjs (build folder)
// Engine rework, Phase 1.1, row 1.1.1 (docs/designs/engine-rework/design.md; approved 30 Nov): CinderKing's names leave the engine.
// The walking mode moves the hero by the cast's id (content.cast.hero.id), never 'rowan'; `stepRowan` is `stepHero`, the variables
// `rowan` are `hero`. On the sample game (test/sample-game/: hero `tamsin`), from New game: he stands on the start spot (sample-hall
// 7,8), an arrow moves him one cell, B held with an arrow runs (half a walk time a step), and walking into the door takes him to the yard.
import { openSample, rowanIn, arrow, walkTo } from './_sample.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-918: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-918: no answer in 150 s'); process.exit(1); }, 150000);
const J = (x) => JSON.stringify(x);
const left = rowanIn('systems/walk.js');
must(left.length === 0, `systems/walk.js still names rowan outside its comments (stepRowan, 'rowan', a variable rowan): ${J(left.slice(0, 4))}`);
let g = null;
try {
  g = await openSample();
  const here = () => g.ev(`return __main.engine.actors.where('tamsin')`);
  // 1. New game put him on the map by his own id, on the start spot
  let p = await here();
  must(p && p.x === 7 && p.y === 8, `after New game tamsin stands on the start spot, sample-hall 7,8 (got ${J(p)})`);
  must((await g.ev(`return __main.engine.actors.where('rowan')`)) === null, 'there is no rowan on the map');
  // spy on the actors' steps: who, which way, how long (undefined: the walking pace)
  await g.ev(`const a = __main.engine.actors, step = a.step; window.__steps = [];
    a.step = (who, dir, ms) => { window.__steps.push({who, dir, ms, t: performance.now()}); return step(who, dir, ms); }; return 1`);
  // 2. an arrow moves him one cell, and the state follows
  const q = await arrow(g, 'up');
  p = await here();
  must(p && p.x === 7 && p.y === 7 && p.facing === 'up', `one press of up moves tamsin one cell, to 7,7 facing up (got ${J(p)})`);
  must(q.map === 'sample-hall' && q.x === 7 && q.y === 7, `the state's place follows him (got ${J(q)})`);
  const s1 = await g.ev('return window.__steps');
  must(s1.length === 1 && s1[0].who === 'tamsin' && s1[0].ms === undefined, `that step is the hero's, at the walking pace (steps ${J(s1)})`);
  // 3. B held with an arrow: he runs, each step half a walk time, two cells in one walk time
  const W = await g.ev('return __main.engine.config.WALK_MS');
  await g.ev('window.__steps = []; return 1');
  await g.keyDown('Escape'); await g.wait(30); await g.keyDown('ArrowLeft'); await g.wait(W + 40); await g.keyUp('ArrowLeft'); await g.keyUp('Escape');
  await g.waitFor('window.__game.idle && window.__game.mode === "walk"', 4000);
  const s2 = await g.ev('return window.__steps');
  const runs = s2.filter((s) => s.who === 'tamsin' && s.ms === W / 2);
  must(runs.length >= 2, `holding B and left he takes at least two steps of ${W / 2} ms (steps ${J(s2.map((s) => [s.who, s.dir, s.ms]))})`);
  if (runs.length >= 2) must(runs[1].t - runs[0].t < W, `two cells in one walk time: the second step starts ${Math.round(runs[1].t - runs[0].t)} ms after the first, under ${W}`);
  p = await here();
  must(p && p.y === 7 && p.x <= 5, `he ran left two cells or more (got ${J(p)})`);
  // 4. walking into the door (sample-hall 7,10; its out cell 7,9) changes the map to sample-yard. Since R3 (card V2DU, design
  // door-conditions) the door is shut until Tamsin has heard the keeper (until not:stage:sample-errand:0): the errand moves to stage 1
  // first, as talking to Wren does
  await g.ev(`const q = __main.engine.state.quests; q['sample-errand'] = Object.assign({ done: false }, q['sample-errand'], { stage: 1 }); return 1`);
  await walkTo(g, 7, 9);
  await arrow(g, 'down');
  await g.waitFor('window.__game.player.map === "sample-yard" && window.__game.idle', 5000);
  const m = await g.ev('return {map: __main.engine.map.current().id, at: window.__game.player, hero: __main.engine.actors.where("tamsin")}');
  must(m.map === 'sample-yard' && m.at.map === 'sample-yard', `walking into the door takes him to sample-yard (got ${J(m)})`);
  must(m.hero && m.hero.x === m.at.x && m.hero.y === m.at.y, `in the yard he stands where the state says (got ${J(m)})`);
  must(g.errors.length === 0, `no errors on the page (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-918: ${x && x.message}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-918' : 'PASS step-918'); process.exit(failed ? 1 : 0);
