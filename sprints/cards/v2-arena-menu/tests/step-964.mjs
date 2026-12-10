// step 964 (systems/battle.js: the switch): node plans/v2-arena-menu/tests/step-964.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, piece 6 and "What fight() does today": with game.json "battle": "arena" fight() keeps its checks, numbers and
// dice, then engine.arena plays the fight; it returns the same three words; at the end Rowan's HP is written back, the fight is seen,
// the spoils given (the shared settle and finish of step 959); view().arena is the arena's view; win() ends an arena fight won.
// Without "battle" (or "menu") the menu battle runs as before.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-964: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-964: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
try {
  const { F, stage, makeRng } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
  const Ar = await imp('systems/arena.js'), B = await imp('systems/battle.js');
  const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
  const make = async (seed = 5, battleKind) => { const e = await stage(seed); e.state.seen.ids = ['help:arena'];
    if (battleKind !== undefined) e.content.game.battle = battleKind;
    e.arena = Ar.createArena(e); e.gains = { shown: [], show(g) { e.gains.shown.push(g); } };
    const b = B.createBattle(e); return { e, b }; };
  const run = (b, foe, opts) => { const o = { result: null, error: null }; b.fight(foe, opts).then((v) => { o.result = v; }, (x) => { o.error = x; }); return o; };

  // 1. a won fight by win(): the arena is open, view().arena carries it; the end is the shared one
  let { e, b } = await make();
  const hp0 = 20; e.state.hero.hp = hp0; const xp0 = e.state.hero.xp, gold0 = e.state.gold;
  let o = run(b, 'rat', { id: 'cellar-rat' }); await flush();
  must(b.active() === true && e.arena.active(), 'with "battle": "arena", fight() opens the arena');
  let v = b.view();
  must(v.arena && v.arena.steps === 0 && v.arena.foe.hp > 0 && v.arena.hero.hp === hp0, `view().arena is the arena's view (got ${J(v.arena)})`);
  must(e.input.top() && e.input.top().name === 'battle', 'the arena\'s mode, "battle", is on top');
  e.arena.stepN(30, { dx: 1 });
  must(b.view().arena.steps === 30, 'view().arena follows the fight');
  must(b.win() === true, 'win() ends an arena fight'); await flush();
  must(o.result === 'won', `fight() resolves "won" (got ${o.result}${o.error ? ', error ' + o.error.message : ''})`);
  must(b.active() === false && !e.arena.active(), 'the fight is over and the arena closed');
  must(e.input.top() && e.input.top().name === 'walk', 'the walking mode is on top again');
  must(e.state.hero.xp > xp0 && e.state.gold >= gold0, `the spoils are given (xp ${xp0} -> ${e.state.hero.xp})`);
  must(e.gains.shown.length === 1 && e.gains.shown[0][0].kind === 'xp', `the gains are shown (${J(e.gains.shown)})`);
  must((e.state.seen.ids || []).includes('fight:cellar-rat'), 'the fight is seen (fight:<id>)');
  must(e.hud.calls.includes('hide') && e.hud.calls[e.hud.calls.length - 1] === 'show', `the HUD is hidden for the fight and shown after (${J(e.hud.calls)})`);
  v = b.view();
  must(v.result === 'won' && v.arena && v.arena.over === 'won', 'after the fight view() keeps the result and the last arena view');
  must(b.win() === false, 'win() with no fight open is false');

  // 2. played to its end with keys: one of the three words; Rowan's HP written back; the world's dice moved once
  for (const seed of [1, 2, 3]) {
    ({ e, b } = await make(seed)); e.state.hero.hp = 20;
    const world = makeRng(seed); world.int(2147483647); const next = world.next();
    o = run(b, 'giant-rat', {}); await flush();
    let n = 0;
    while (b.active() && e.arena.view() && !e.arena.view().over && n++ < 6000) {
      const a = e.arena.view(); e.arena.stepN(1, { dx: a.foe.x - a.hero.x > 30 ? 1 : 0, a: a.steps % 30 === 0 });
    }
    const end = e.arena.view(); await flush();
    if (e.defeat.release) { e.defeat.release(); await flush(); }
    must(['won', 'lost', 'fled'].includes(o.result), `seed ${seed}: fight() resolves one of the three words (got ${o.result}${o.error ? ', error ' + o.error.message : ''})`);
    must(end && e.state.hero.hp === end.hero.hp, `seed ${seed}: Rowan's HP is written back at the end (${e.state.hero.hp}, the arena's ${end && end.hero.hp})`);
    must(e.rng.next() === next, `seed ${seed}: the world's dice moved by exactly one draw`);
    if (o.result === 'lost') must(e.defeat.falls === 1, `seed ${seed}: a lost fight is handed to the defeat`);
  }

  // 3. lost: at 1 HP, standing still
  ({ e, b } = await make(9)); e.state.hero.hp = 1;
  o = run(b, 'giant-rat', {}); await flush();
  let n = 0; while (e.arena.view() && !e.arena.view().over && n++ < 200) e.arena.stepN(10, {});
  await flush();
  must(e.defeat.falls === 1 && o.result === null, `a lost fight calls the defeat and waits for it (falls ${e.defeat.falls}, result ${o.result})`);
  e.defeat.release && e.defeat.release(); await flush();
  must(o.result === 'lost' && e.state.hero.hp === 0, `then fight() resolves "lost", Rowan's HP 0 written back (got ${o.result}, ${e.state.hero.hp})`);

  // 4. a level-up: its line is told after the gains
  ({ e, b } = await make()); e.state.hero.xp = 299; const said0 = e.talk.said.length;
  o = run(b, 'giant-rat', {}); await flush(); b.win(); await flush();
  const line = e.content.texts.level_up.replace('{level}', String(e.state.hero.level));
  must(e.state.hero.level > 1 && e.talk.said.slice(said0).some((s) => J(s.pages) === J([line])), `a level-up tells "${line}" (said ${J(e.talk.said.slice(said0))})`);
  must(o.result === 'won', 'and fight() resolves "won" after it');

  // 5. the switch: "menu" or none runs the menu battle; "arena" with no arena screen is an error that says so
  for (const k of ['menu', null]) {
    ({ e, b } = await make(5, k === null ? undefined : k)); if (k === null) delete e.content.game.battle;
    if (k === null) b = B.createBattle(e);
    o = run(b, 'rat', {}); await flush();
    must(b.active() && !e.arena.active(), `"battle": ${J(k)}: the menu battle runs, not the arena`);
    must(b.view().arena === null || b.view().arena === undefined, `"battle": ${J(k)}: view().arena is empty`);
  }
  ({ e } = await make()); delete e.arena; b = B.createBattle(e);
  o = run(b, 'rat', {}); await flush();
  must(o.error && /arena/.test(o.error.message), `"arena" without engine.arena: fight() fails, saying so (got ${o.error && o.error.message})`);
  ({ e, b } = await make()); o = run(b, 'no-such-foe', {}); await flush();
  must(o.error && /unknown foe/.test(o.error.message), 'the checks stay: an unknown foe is refused in the arena too');
} catch (x) { failed++; console.log(`FAIL step-964: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-964' : 'PASS step-964'); process.exit(failed ? 1 : 0);
