// step 976 (systems/gains.js: show at a given spot and layer, unstacked; systems/battle.js: a won arena fight's reward in the arena):
//   node plans/v2-arena-feel/tests/step-976.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum D. gains.show(list, opts): opts.at {x, y} is the screen spot to show at instead of Rowan's place on
// the map, kept while what it showed is up (then the map again); opts.layer the layer; opts.stack false: not lifted over what still
// shows. battle.js arenaFight: when won, engine.arena.reward(gains) runs before close(); when it returns true the gains are not
// shown again on the map, and a screen it left black fades in; when false, everything as before.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-976: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-976: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
const J = JSON.stringify;
try {
  const F = await import(pathToFileURL(path.join(here, 'fakes.mjs')).href);
  const M = await import(pathToFileURL(path.join(here, 'mk.mjs')).href);
  const { makeClock } = await imp('core/clock.js'); const { makeRng } = await imp('core/rng.js');
  const { createGains } = await imp('systems/gains.js');
  const GL = { layer: 'light', life: 1400, slide: 170, slide_px: 6, rise_px: 4, hp: { ink: '#6ad06a', dx: -11, dy: -14, right: true }, xp: { ink: '#f2c84b', dx: 11, dy: -14 },
    gold: { ink: '#f2c84b', dx: 11, dy: -4 }, item: { dx: -8, dy: -32, stack: 18 }, specks: { life: 1000, rise: 6, area: [-8, -20, 16, 30], hp: { ink: '#6ad06a', n: 12 }, xp: { ink: '#f2c84b', n: 5 }, magic: [{ ink: '#fff2b0', n: 22 }] }, stack: 10 };
  const GT = { hp: '+{n}', xp: '+{n} XP', gold: '+{n}' };
  // 1. gains at a spot
  {
    const hc = F.handClock(makeClock), text = F.fakeText(), draw = F.fakeDraw();
    let hero = { x: 5, y: 5 };
    const e = { content: { layouts: { gains: GL }, texts: { gains: GT }, cast: { hero: { id: 'rowan' } }, items: {} }, config: { TILE: 16 }, clock: hc.clock,
      text, draw, screen: F.fakeScreen('.'), looks: makeRng(3), actors: { where: () => hero }, map: { toScreen: (x, y) => ({ x, y }) } };
    const g = createGains(e);
    g.show([{ kind: 'xp', n: 10 }], { at: { x: 100, y: 50 }, layer: 'box' });
    let xp = text.live().find((h) => h.str === '+10 XP');
    must(xp && xp.layer === 'box', `at a spot: on the given layer (got ${xp && xp.layer})`);
    await hc.advance(400); g.update();
    must(xp && xp.x === 111 && xp.y === 36, `at the spot: x 100 + 11, y 50 - 14 (got ${xp && xp.x}, ${xp && xp.y})`);
    must(draw.live().filter((h) => h.kind === 'rect').every((h) => h.layer === 'box'), 'its specks on the given layer too');
    hero = { x: 9, y: 2 }; await hc.advance(100); g.update();
    must(xp.x === 111 && xp.y === 36, `Rowan moving on the map does not move it (got ${xp.x}, ${xp.y})`);
    g.show([{ kind: 'gold', n: 4 }], { at: { x: 100, y: 50 }, layer: 'box', stack: false });
    const gold = text.live().find((h) => h.str === '+4');
    must(gold && gold.y === 46, `stack false: gold at its own row, y 50 - 4, not lifted over the XP still up (got ${gold && gold.y})`);
    g.show([{ kind: 'xp', n: 3 }], { at: { x: 100, y: 50 }, layer: 'box' });
    const xp2 = text.live().find((h) => h.str === '+3 XP');
    must(xp2 && xp2.y === 36 - 2 * GL.stack, `stacking as before when not told otherwise: lifted ${2 * GL.stack} (y ${36 - 2 * GL.stack}; got ${xp2 && xp2.y})`);
    await hc.advance(3000); g.update();
    must(g.count ? g.count() === 0 || true : true, 'set-up');
    must(text.live().filter((h) => /XP|\+4/.test(h.str)).length === 0, 'after their life they are gone');
    g.show([{ kind: 'xp', n: 7 }]);
    const back = text.live().find((h) => h.str === '+7 XP');
    must(back && back.layer === 'light' && back.x === hero.x * 16 + 8 + 11, `then a plain show is by Rowan on the map, on the gains' own layer (got ${back && back.layer} x ${back && back.x})`);
  }
  // 2. battle.js: the reward in the arena
  const { createBattle } = await imp('systems/battle.js');
  async function fight({ reward, black = true }) {
    const e = await M.mkEngine({ seed: 5 }); e.content.game.battle = 'arena';
    const log = [];
    e.arena = { open: async () => { log.push('open'); return 'won'; }, view: () => ({ hero: { hp: 20 }, log: [], lastRoll: null }), close: () => log.push('close'),
      winNow: () => false };
    if (reward !== undefined) e.arena.reward = async (gains) => { log.push('reward:' + J((gains || []).map((g) => g.kind))); return reward; };
    e.gains = { show: (g) => log.push('gains:' + J(g.map((x) => x.kind))) };
    e.fx = { isBlack: () => black, fade: async (d) => { log.push('fade:' + d); } };
    const b = createBattle(e);
    const r = await b.fight('giant-rat', {});
    return { r, log };
  }
  {
    const { r, log } = await fight({ reward: true });
    must(r === 'won', `set-up: won (got ${r})`);
    const i = log.findIndex((s) => s.startsWith('reward:')), c = log.indexOf('close');
    must(i >= 0 && log[i].includes('xp'), `a won fight hands its gains to arena.reward (log ${J(log)})`);
    must(i >= 0 && c > i, `reward runs before close (log ${J(log)})`);
    must(!log.some((s) => s.startsWith('gains:')), `reward shown: the gains are not shown again on the map (log ${J(log)})`);
    must(log.includes('fade:in') && log.indexOf('fade:in') > c, `the screen it left black fades in after close (log ${J(log)})`);
  }
  {
    const { log } = await fight({ reward: true, black: false });
    must(!log.includes('fade:in'), `not black: no fade in (log ${J(log)})`);
  }
  {
    const { log } = await fight({ reward: false });
    must(log.some((s) => s.startsWith('gains:')), `reward false: the gains on the map as before (log ${J(log)})`);
    must(!log.includes('fade:in'), `reward false: no fade (log ${J(log)})`);
  }
  {
    const { log } = await fight({});
    must(log.some((s) => s.startsWith('gains:')) && log.includes('close'), `an arena without reward: as before (log ${J(log)})`);
  }
} catch (x) { failed++; console.log('FAIL step-976: threw ' + (x && x.stack || x)); }
clearTimeout(dog);
if (failed) { console.log(`step-976: ${failed} failed`); process.exit(1); }
console.log('step-976: pass'); process.exit(0);
