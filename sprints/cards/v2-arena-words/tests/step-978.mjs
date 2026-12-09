// step 978 (systems/arena.js and core/content.js: the win's rewards as big edged words over Rowan's head; the roll's beats as data):
//   node plans/v2-arena-words/tests/step-978.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum D, change 5 after the author's video check (7 Dec): "Let's fix the text position and size".
// layouts.json arena.win.rewards {dy, scale, line, rise} switches it on; without it the win shows engine.gains as before (step 977).
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-978: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-978: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
const J = JSON.stringify, copy = (x) => JSON.parse(J(x));
try {
  const { F, stage, spec } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await imp('systems/arena.js'); const { makeClock } = await imp('core/clock.js'); const { makeRng } = await imp('core/rng.js');
  const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
  const SOUNDS = { alert: 's-alert', swing: 's-swing', foe: 's-foe', dice: 's-dice', hit: 's-hit', miss: 's-miss', crit: 's-crit', drink: 's-drink', win: 's-win', reward: 's-blip', lose: 's-lose' };
  const INKS = { face: '#f8f8e8', number: '#141810', nat20: '#a05a00', total: '#f8d048', ac: '#c8d0c0', edge: '#141810', text: '#f8f8e8', xp: '#a8d8f8', gold: '#f8d048' };
  const WIN = { blink: 0.6, fade: 0.35, pause: 0.8, fanfare: 0.7, gap: 0.35, hold: 1.8, out: 0.3 };
  const REW = { dy: 6, scale: 2, line: 18, rise: 6 };
  const loaded = (d) => { const r = makeRng(7); return { ...r, int: (n) => (n === 20 ? d - 1 : r.int(n)), roll: r.roll, next: r.next, chance: r.chance }; };
  // a won fight on the card's stage (rat, every d20 a 20), with the win's show set up; the reward show not started
  async function won(win) {
    const e = await stage(), L = e.content.layouts.arena;
    const hc = F.handClock(makeClock); e.clock = hc.clock;
    const audio = []; e.audio = { sound: (id) => audio.push(id) };
    const fx = []; e.fx = { flash: (ms) => hc.clock.after(ms), fade: async (d, ms) => { fx.push('fade:' + d + ':' + ms); }, isBlack: () => false };
    delete L.float; delete L.slash; Object.assign(L.inks, INKS); L.sounds = copy(SOUNDS); L.win = copy(win);
    const shows = []; e.gains = { show: (list, opts) => shows.push({ list, opts }) };
    const ar = Ar.createArena(e);
    const ended = ar.open(spec(e, 'rat', { dice: loaded(20) })); await flush();
    const near = () => { const v = ar.view(); return v.foe.x - v.hero.x > 31 ? 1 : 0; };
    for (let n = 0; n < 900 && !ar.view().over; n++) ar.stepN(1, { dx: near(), a: ar.view().foe.state !== 'recover' });
    must(ar.view().over === 'won', 'set-up: won'); await ended;
    return { e, L, hc, audio, fx, shows, ar };
  }
  const rewardTexts = (o) => o.e.text.live().filter((h) => /^\+/.test(h.str));
  // 1. with win.rewards: the arena's own words, not engine.gains
  {
    const o = await won({ ...WIN, rewards: REW });
    const t0 = o.hc.now(), gains = [{ kind: 'xp', n: 10 }, { kind: 'gold', n: 1 }];
    let st = { done: false }; o.ar.reward(gains).then((v) => { st = { done: true, value: v }; });
    const seen = []; let firstAt = -1, secondAt = -1, heroX = null;
    while (!st.done && o.hc.now() - t0 < 20000) {
      await o.hc.advance(20);
      const live = rewardTexts(o);
      if (live.length && firstAt < 0) { firstAt = o.hc.now() - t0; heroX = Math.round(o.ar.view().hero.x); seen.push(...live.map((h) => ({ str: h.str, x: h.x, y: h.y, ink: h.opts.ink, scale: h.opts.scale, layer: h.layer }))); }
      if (live.some((h) => h.str === '+1 gold') && secondAt < 0) { secondAt = o.hc.now() - t0; seen.push(...live.filter((h) => h.str === '+1 gold').map((h) => ({ str: h.str, x: h.x, y: h.y, ink: h.opts.ink, scale: h.opts.scale, layer: h.layer }))); }
      if (o.fx.length && !o.__rose) { o.__rose = rewardTexts(o).map((h) => ({ str: h.str, y: h.y, ink: h.opts.ink })); }
    }
    must(st.done && st.value === true, `reward resolves true (got ${J(st)})`);
    must(o.shows.length === 0, `engine.gains is not used (got ${J(o.shows)})`);
    const xp = seen.filter((s) => s.str === '+10 XP'), gold = seen.filter((s) => s.str === '+1 gold');
    must(xp.length === 5 && gold.length === 5, `each line drawn five times: four edges and the words (xp ${xp.length}, gold ${gold.length}; texts battle.reward xp "+{n} XP", gold "+{n} gold")`);
    const main = (list, ink) => list.find((s) => s.ink === ink);
    const mx = main(xp, INKS.xp), mg = main(gold, INKS.gold);
    must(mx && mg, `the words in inks.xp and inks.gold (got ${J(seen)})`);
    if (mx && mg) {
      must(xp.filter((s) => s.ink === INKS.edge).length === 4 && gold.filter((s) => s.ink === INKS.edge).length === 4, 'four copies in inks.edge');
      const o1 = Math.max(1, Math.round(REW.scale / 2));
      must(J(xp.filter((s) => s.ink === INKS.edge).map((s) => [s.x - mx.x, s.y - mx.y]).sort()) === J([[-o1, 0], [0, -o1], [0, o1], [o1, 0]].sort()), `the edges one half scale off on four sides (got ${J(xp.map((s) => [s.x - mx.x, s.y - mx.y]))})`);
      must(seen.every((s) => s.scale === REW.scale && s.layer === o.L.layer), `at win.rewards.scale on the arena's layer (got ${J(seen.map((s) => [s.scale, s.layer]))})`);
      const cx = (s) => s.x + [...s.str].length * 8 * REW.scale / 2;
      must(Math.abs(cx(mx) - heroX) <= 1 && Math.abs(cx(mg) - heroX) <= 1, `each line centred over Rowan (x ${heroX}; centres ${cx(mx)}, ${cx(mg)})`);
      must(mg.y - mx.y === REW.line, `one under the other, win.rewards.line apart (got ${mg.y - mx.y})`);
    }
    const want = (WIN.blink + WIN.fade + WIN.pause + WIN.fanfare) * 1000;
    must(firstAt >= want - 60 && firstAt <= want + 500, `the first line after blink, fade, pause and fanfare (~${want} ms; got ${firstAt})`);
    must(secondAt - firstAt >= WIN.gap * 1000 - 40 && secondAt - firstAt <= WIN.gap * 1000 + 200, `the next win.gap later (got ${secondAt - firstAt} ms)`);
    must(o.audio.filter((s) => s === 's-blip').length === 2, `a reward sound for each line (heard ${J(o.audio)})`);
    const rose = (o.__rose || []).find((s) => s.ink === INKS.xp);
    must(mx && rose && mx.y - rose.y === REW.rise, `they rise win.rewards.rise px over the hold (from ${mx && mx.y} to ${rose && rose.y})`);
    must(o.fx.includes('fade:out:300'), `then the fade out over win.out (fx ${J(o.fx)})`);
    o.ar.close();
    must(rewardTexts(o).length === 0, 'close() takes the words away');
  }
  // 2. an item: texts battle.reward.item with its name, in inks.text
  {
    const o = await won({ ...WIN, rewards: REW });
    o.e.content.items['old-key'] = { id: 'old-key', name: 'Old Key', kind: 'key' };
    await new Promise((res) => { o.ar.reward([{ kind: 'item', id: 'old-key' }]).then(res); (async () => { for (let i = 0; i < 400; i++) await o.hc.advance(20); })(); });
    o.__seen = null;
    o.ar.close();
  }
  {
    const o = await won({ ...WIN, rewards: REW });
    o.e.content.items['old-key'] = { id: 'old-key', name: 'Old Key', kind: 'key' };
    let got = null; const p = o.ar.reward([{ kind: 'item', id: 'old-key' }]);
    for (let i = 0; i < 300 && !got; i++) { await o.hc.advance(20); const w = rewardTexts(o).find((h) => h.opts.ink === INKS.text); if (w) got = w.str; }
    must(got === '+Old Key', `an item: "+{name}" in inks.text (got ${J(got)})`);
    for (let i = 0; i < 300; i++) await o.hc.advance(20); await p; o.ar.close();
  }
  // 3. without win.rewards: engine.gains as before
  {
    const o = await won(WIN);
    const p = o.ar.reward([{ kind: 'xp', n: 10 }]);
    for (let i = 0; i < 400; i++) await o.hc.advance(20); await p;
    must(o.shows.length === 1 && rewardTexts(o).length === 0, `no win.rewards: engine.gains.show once, no words of the arena's own (shows ${o.shows.length})`);
    o.ar.close();
  }
  // 4. roll.beats: the parts of the hold at which the die lands, the bonus, the total and the word come (else 0.35, 0.5, 0.65, 0.8)
  for (const beats of [undefined, { land: 0.26, bonus: 0.26, total: 0.37, word: 0.67 }]) {
    const e = await stage(), L = e.content.layouts.arena, B = e.content.battle;
    const hc = F.handClock(makeClock); e.clock = hc.clock;
    const audio = []; e.audio = { sound: (id) => audio.push(id) };
    e.fx = { flash: (ms) => hc.clock.after(ms), fade: async () => {}, isBlack: () => false };
    delete L.float; delete L.slash; Object.assign(L.inks, INKS); L.sounds = copy(SOUNDS);
    L.roll = { at: [-25, -118], scale: 2, size: 28, ...(beats ? { beats } : {}) };
    B.arena.hold = 1.55;
    const ar = Ar.createArena(e);
    ar.open(spec(e, 'giant-rat', { dice: loaded(14) })); await flush();
    const near = () => { const v = ar.view(); return v.foe.x - v.hero.x > 31 ? 1 : 0; };
    let n0 = -1;
    for (let n = 0; n < 900 && n0 < 0; n++) { const ev = ar.stepN(1, { dx: near(), a: ar.view().foe.state !== 'recover' }); if (ev.some((x) => x.kind === 'roll' && x.by === 'hero')) n0 = n; }
    must(n0 >= 0, 'set-up: Rowan rolls');
    const len = Math.round(1.55 * 60), want = beats || { land: 0.35, bonus: 0.5, total: 0.65, word: 0.8 };
    const at = {}; const has = (str) => e.text.live().some((h) => h.visible && h.str === str);
    const a0 = audio.length; let off = 0;   // the die has landed from the step after the last one its face was not 14 (it tumbles through numbers)
    for (let k = 1; k <= len - 2; k++) {
      ar.stepN(1, {});
      if (!has('14')) off = k;
      if (at.bonus === undefined && has('+5')) at.bonus = k;
      if (at.total === undefined && e.text.live().some((h) => h.visible && /^= ?19$/.test(h.str.trim()))) at.total = k;
      if (at.word === undefined && audio.slice(a0).some((x) => x === 's-hit' || x === 's-miss' || x === 's-crit')) at.word = k;
    }
    at.land = off + 1;
    for (const k of ['land', 'bonus', 'total', 'word']) {
      const w = Math.round(len * want[k]);
      must(at[k] !== undefined && Math.abs(at[k] - w) <= 1, `${beats ? 'roll.beats' : 'no roll.beats'}: the ${k} at step ~${w} of the ${len}-step hold (got ${at[k]}; seen ${J(at)})`);
    }
    ar.close();
  }
  // 5. the checks (the engine's sample game with an arena and win.rewards)
  const Ct = await imp('core/content.js');
  const ROOT = path.resolve(process.cwd(), 'test/sample-game'), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const Fl = rd('data/game.json').files;
  const ARENA = { round: 1.3, flee: 0.6, room: { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] }, hero: { speed: 90, reach: 34, swing: 0.25 } };
  const MOVES = { default: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, bold: 4 } };
  const LAY = { inks: { ...INKS, hit: '#f8f8e8', miss: '#a0a0a0', crit: '#f8d048' }, win: { ...WIN, rewards: REW } };
  const load = (edit) => {
    const bb = rd(Fl.battle); bb.arena = copy(ARENA); bb.moves = copy(MOVES);
    const ll = rd(Fl.layouts); ll.arena = { ...copy(ll.arena || {}), ...copy(LAY), inks: { ...((ll.arena || {}).inks || {}), ...copy(LAY.inks) } };
    const tt = rd(Fl.texts); tt.battle = { ...(tt.battle || {}), reward: { xp: '+{n} XP', gold: '+{n} gold', item: '+{name}' } };
    if (edit) edit({ layouts: ll, texts: tt, R: ll.arena.win.rewards, L: ll.arena });
    const over = { [Fl.battle]: bb, [Fl.layouts]: ll, [Fl.texts]: tt };
    return Ct.loadContent(async (p) => (p in over ? copy(over[p]) : rd(p)));
  };
  const loads = async (label, edit) => { try { await load(edit); } catch (x) { must(false, `${label}: should load, threw ${x && x.message}`); } };
  const fails = async (label, edit, field) => { let err = null; try { await load(edit); } catch (x) { err = x; }
    must(err && err.name === 'ContentError' && err.message.includes(field) && err.message.includes(Fl.layouts), `${label}: a ContentError naming ${Fl.layouts} and ${field} (got ${err ? err.name + ': ' + err.message : 'no error'})`); };
  await loads('win.rewards', null);
  await loads('win without rewards', (d) => { delete d.L.win.rewards; });
  await loads('roll.beats', (d) => { d.L.roll = { at: [0, 0], scale: 2, size: 28, beats: { land: 0.26, bonus: 0.26, total: 0.37, word: 0.67 } }; });
  for (const [label, edit, field] of [
    ['rewards a list', (d) => { d.L.win.rewards = []; }, 'arena.win.rewards'],
    ['rewards dy -1', (d) => { d.R.dy = -1; }, 'arena.win.rewards.dy'],
    ['rewards scale 5', (d) => { d.R.scale = 5; }, 'arena.win.rewards.scale'],
    ['rewards scale 1.5', (d) => { d.R.scale = 1.5; }, 'arena.win.rewards.scale'],
    ['rewards line 4', (d) => { d.R.line = 4; }, 'arena.win.rewards.line'],
    ['rewards rise missing', (d) => { delete d.R.rise; }, 'arena.win.rewards.rise'],
    ['rewards without inks.xp', (d) => { delete d.L.inks.xp; }, 'arena.inks.xp'],
    ['rewards without inks.gold', (d) => { delete d.L.inks.gold; }, 'arena.inks.gold'],
    ['beats a list', (d) => { d.L.roll = { at: [0, 0], scale: 2, size: 28, beats: [] }; }, 'arena.roll.beats'],
    ['beats out of order', (d) => { d.L.roll = { at: [0, 0], scale: 2, size: 28, beats: { land: 0.5, bonus: 0.4, total: 0.6, word: 0.7 } }; }, 'arena.roll.beats.bonus'],
    ['beats word 1', (d) => { d.L.roll = { at: [0, 0], scale: 2, size: 28, beats: { land: 0.2, bonus: 0.3, total: 0.4, word: 1 } }; }, 'arena.roll.beats.word'],
    ['beats land missing', (d) => { d.L.roll = { at: [0, 0], scale: 2, size: 28, beats: { bonus: 0.3, total: 0.4, word: 0.6 } }; }, 'arena.roll.beats.land'],
    ['texts battle.reward missing', (d) => { delete d.texts.battle.reward; }, 'battle.reward.xp'],
    ['texts battle.reward.gold without {n}', (d) => { d.texts.battle.reward.gold = 'gold'; }, 'battle.reward.gold'],
    ['texts battle.reward.item without {name}', (d) => { d.texts.battle.reward.item = '+{n}'; }, 'battle.reward.item'],
  ]) await fails(label, edit, field);
} catch (x) { failed++; console.log('FAIL step-978: threw ' + (x && x.stack || x)); }
clearTimeout(dog);
if (failed) { console.log(`step-978: ${failed} failed`); process.exit(1); }
console.log('step-978: pass'); process.exit(0);
