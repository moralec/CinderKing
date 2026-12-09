// step 977 (systems/arena.js: the warning, the sounds, the roll in full, the big word, a critical's shake, the win's show):
//   node plans/v2-arena-feel/tests/step-977.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum D. Each part is switched on by its layouts.json arena field (intro, sounds, roll, word, shake, win);
// without them the arena draws and sounds as before.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-977: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-977: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
const J = JSON.stringify;
try {
  const { F, stage, spec } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await imp('systems/arena.js'); const { makeClock } = await imp('core/clock.js'); const { makeRng } = await imp('core/rng.js');
  const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
  const POT = 'potion-of-healing';
  const SOUNDS = { alert: 's-alert', swing: 's-swing', foe: 's-foe', dice: 's-dice', hit: 's-hit', miss: 's-miss', crit: 's-crit', drink: 's-drink', win: 's-win', reward: 's-blip', lose: 's-lose' };
  const PIC = { sheet: 'assets/arenas/d20.png', size: [51, 52], tumble: [0, 1, 2, 3, 4, 5], face: [6], nat20: [7], face_at: [26, 23], nat20_at: [26, 24] };
  const INKS = { face: '#f8f8e8', number: '#141810', nat20: '#a05a00', total: '#f8d048', ac: '#c8d0c0', edge: '#141810', text: '#f8f8e8' };
  const WIN = { blink: 0.6, fade: 0.35, pause: 0.8, fanfare: 0.7, gap: 0.35, hold: 1.8, out: 0.3 };
  // the fight's dice, every d20 the given one (Rowan's and the foe's), the rest their own
  const loaded = (d20s, seed = 7) => { const r = makeRng(seed), d = d20s[0]; return { ...r, int: (n) => (n === 20 && d ? d - 1 : r.int(n)), roll: r.roll, next: r.next, chance: r.chance }; };
  // a stage with the clock, fx and audio stand-ins and the fields asked for; open() started (not awaited)
  async function open({ fields = {}, hold, d20s = [], hero = {}, foe = 'giant-rat' } = {}) {
    const e = await stage(), L = e.content.layouts.arena, B = e.content.battle;
    const hc = F.handClock(makeClock); e.clock = hc.clock;
    const audio = []; e.audio = { sound: (id) => audio.push(id) };
    const fx = []; e.fx = { flash: (ms) => { fx.push('flash:' + ms); return hc.clock.after(ms); }, fade: async (d, ms) => { fx.push('fade:' + d + ':' + ms); }, isBlack: () => false };
    delete L.float; delete L.slash;
    Object.assign(L.inks, INKS);
    for (const [k, v] of Object.entries(fields)) L[k] = JSON.parse(J(v));
    if (hold !== undefined) B.arena.hold = hold;
    e.content.items[POT] = { id: POT, name: 'Potion of Healing', kind: 'potion', effect: { heal: '2d4+2' } }; e.state.bag[POT] = 1;
    const ar = Ar.createArena(e);
    const ended = ar.open(spec(e, foe, { hero: { hp: 20, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3', ...hero }, dice: loaded(d20s) }));
    await flush();
    return { e, L, B, ar, hc, audio, fx, ended };
  }
  const near = (o) => { const v = o.ar.view(); return v.foe.x - v.hero.x > 31 ? 1 : 0; };
  async function heroRoll(o) {   // walk up and swing until Rowan's roll; its events
    for (let n = 0; n < 900; n++) { const ev = o.ar.stepN(1, { dx: near(o), a: o.ar.view().foe.state !== 'recover' }); const r = ev.find((x) => x.kind === 'roll' && x.by === 'hero'); if (r) return r; }
    return null;
  }
  const texts = (o, pred) => o.e.text.live().filter((h) => h.visible && pred(h));

  // 1. sounds by moment
  {
    const o = await open({ fields: { sounds: SOUNDS } });
    const r = await heroRoll(o);
    must(r, 'set-up: Rowan rolls');
    must(o.audio.includes('s-swing'), `his swing: the swing sound (heard ${J(o.audio)})`);
    must(o.audio.includes('s-dice'), `his roll: the dice sound (heard ${J(o.audio)})`);
    o.ar.stepN(25);
    must(o.audio.includes(r.crit ? 's-crit' : r.hit ? 's-hit' : 's-miss'), `the word's moment: its sound (heard ${J(o.audio)})`);
    // addendum F: wait for a moment the rules allow a pause (no tell, no hold)
    for (let n = 0; n < 300 && !o.ar.view().canPause; n++) o.ar.stepN(1);
    const before = o.audio.length; o.ar.stepN(1, { drink: POT });
    must(o.audio.slice(before).includes('s-drink'), `a draught: the drink sound (heard ${J(o.audio.slice(before))})`);
    o.ar.close();
  }
  {
    const o = await open({ fields: { sounds: SOUNDS }, hero: { ac: 1 } });
    let ev = []; for (let n = 0; n < 900 && !ev.some((x) => x.kind === 'roll' && x.by === 'foe'); n++) ev = o.ar.stepN(1, { dx: near(o) });
    must(ev.some((x) => x.kind === 'roll' && x.by === 'foe'), 'set-up: the foe strikes');
    must(o.audio.includes('s-foe'), `its strike: the foe sound (heard ${J(o.audio)})`);
    o.ar.close();
  }
  {
    const o = await open({ fields: { sounds: SOUNDS }, hero: { hp: 1, ac: 1 } });
    for (let n = 0; n < 3000 && !o.ar.view().over; n++) o.ar.stepN(1, { dx: near(o) });
    must(o.ar.view().over === 'lost' && o.audio.includes('s-lose'), `a lost fight: the lose sound (over ${o.ar.view().over}, heard ${J(o.audio)})`);
    o.ar.close();
  }
  {
    const o = await open({});
    await heroRoll(o); o.ar.stepN(30);
    must(o.audio.length === 0, `no arena.sounds: nothing heard (heard ${J(o.audio)})`);
    o.ar.close();
  }
  // 2. the warning
  {
    const o = await open({ fields: { sounds: SOUNDS, intro: { flashes: 3, flash: 0.08, bars: 0.3 } } });
    must(o.audio[0] === 's-alert', `the warning sound first (heard ${J(o.audio)})`);
    must(!o.e.draw.live().some((h) => h.kind === 'image'), 'during the warning the fight is not drawn yet');
    let threw = null; try { o.ar.stepN(1); } catch (x) { threw = x; }
    must(threw && /opening/.test(threw.message), `no step during the warning (got ${threw ? threw.message : 'a step'})`);
    await o.hc.advance(80); await o.hc.advance(80); await o.hc.advance(80); await o.hc.advance(80); await o.hc.advance(80); await o.hc.advance(80);
    must(o.fx.filter((s) => s === 'flash:80').length === 3, `three white flashes of 80 ms (fx ${J(o.fx)})`);
    let most = 0, closed = false;
    for (let i = 0; i < 40; i++) {
      const bars = o.e.draw.live().filter((h) => h.kind === 'rect' && h.layer === 'fade');
      if (bars.length === 2) { most = Math.max(most, bars[0].h); if (bars[0].h === 120) closed = closed || !o.e.draw.live().some((h) => h.kind === 'image'); }
      if (bars.length === 2) must(bars[0].y === 0 && bars[1].y === 240 - bars[1].h && bars[0].w === 320, `the bars from the top and the bottom, the screen's width (got ${J(bars.map((b) => [b.y, b.w, b.h]))})`);
      await o.hc.advance(34);
    }
    must(most === 120, `the bars close to the screen's middle (most ${most})`);
    must(closed, 'they are closed before the fight is drawn behind them');
    await o.hc.advance(500);
    must(o.e.draw.live().filter((h) => h.kind === 'rect' && h.layer === 'fade').length === 0, 'then they open and are gone');
    must(o.e.draw.live().some((h) => h.kind === 'image'), 'the fight is drawn');
    let ok = true; try { o.ar.stepN(1); } catch (x) { ok = false; }
    must(ok, 'and it steps');
    o.ar.close();
  }
  // 3. the roll in full, the die a picture; hold 1.1 s = 66 steps
  {
    const o = await open({ hold: 1.1, d20s: [14], fields: { roll: { at: [-25, 10], scale: 2, face_scale: 1, picture: PIC } } });
    must(o.e.screen.calls.some((c) => c.kind === 'sheet' && c.key === PIC.sheet && c.fw === 51 && c.fh === 52), 'the die picture is loaded in 51 x 52 frames');
    const r = await heroRoll(o);
    must(r && r.d20 === 14, `set-up: Rowan rolls 14 (got ${J(r)})`);
    const v = o.ar.view(), die = () => o.e.draw.live().find((h) => h.kind === 'sprite' && h.key === PIC.sheet);
    const total = '= ' + (14 + 5), width = 51 + 16 * (2 + 2 + total.length);
    const x = Math.max(4, Math.min(320 - 4 - width, Math.round(v.foe.x - 25))), y = Math.max(0, Math.round(v.foe.y + 10));
    must(die() && die().x === x && die().y === y, `the die over the foe at (${x}, ${y}) (got ${die() && die().x}, ${die() && die().y})`);
    must(PIC.tumble.includes(die().fr), `it tumbles (frame ${die().fr})`);
    const seen = new Set([die().fr]); for (let i = 0; i < 18; i++) { o.ar.stepN(1); seen.add(die().fr); }
    must(seen.size >= 4 && [...seen].every((f) => PIC.tumble.includes(f)), `its tumble frames in turn (saw ${J([...seen])})`);
    must(!texts(o, (h) => h.str === '14').length, 'no number while it tumbles');
    o.ar.stepN(5);   // 23 steps after the roll's: landed
    must(die().fr === 6, `landed: its face (frame 6; got ${die().fr})`);
    const num = texts(o, (h) => h.str === '14')[0];
    must(num && num.x === x + 26 - 8 && num.y === y + 23 && (num.opts.scale || 1) === 1 && num.opts.ink === INKS.number,
      `the number's box centred on face_at: (${x + 18}, ${y + 23}), scale 1, the number ink (got ${num && J([num.x, num.y, num.opts])})`);
    must(!texts(o, (h) => h.str === '+5').length, 'no bonus yet');
    o.ar.stepN(10);  // 33: the bonus
    const bonus = texts(o, (h) => h.str === '+5')[0];
    must(bonus && bonus.x === x + 51 + 16 && bonus.opts.scale === 2, `half way: the bonus beside the die at scale 2 (got ${bonus && J([bonus.x, bonus.opts])})`);
    must(!texts(o, (h) => h.str === total).length, 'no total yet');
    o.ar.stepN(10);  // 43: the total and the AC
    const tot = texts(o, (h) => h.str === total)[0], ac = texts(o, (h) => /^AC /.test(h.str))[0];
    must(tot && tot.x === x + 51 + 16 * 4 && tot.opts.ink === INKS.total, `then the total (got ${tot && J([tot.x, tot.opts])})`);
    must(ac && ac.x === x && ac.y === y + 52 + 3, `and the AC under the die (got ${ac && J([ac.str, ac.x, ac.y])})`);
    o.ar.stepN(24);  // past the hold
    must(!die() && !texts(o, (h) => h.str === '14' || h.str === '+5' || h.str === total).length, 'when the hold ends it is all gone');
    o.ar.close();
  }
  // 3b. a natural 20 on the picture: the gold face, the nat20 spot and ink
  {
    const o = await open({ hold: 1.1, d20s: [20], fields: { roll: { at: [-25, 10], scale: 2, face_scale: 1, picture: PIC } } });
    await heroRoll(o); o.ar.stepN(23);
    const die = o.e.draw.live().find((h) => h.kind === 'sprite' && h.key === PIC.sheet), n = texts(o, (h) => h.str === '20')[0];
    must(die && die.fr === 7, `a 20: the gold face (frame 7; got ${die && die.fr})`);
    must(n && n.y === die.y + 24 && n.x === die.x + 26 - 8 && n.opts.ink === INKS.nat20, `its number at nat20_at in the nat20 ink (got ${n && J([n.x - die.x, n.y - die.y, n.opts.ink])})`);
    o.ar.close();
  }
  // 3c. the roll as a box (no picture)
  {
    const o = await open({ hold: 1.1, d20s: [9], fields: { roll: { at: [-25, 10], scale: 2, size: 28 } } });
    await heroRoll(o);
    const box = o.e.draw.live().find((h) => h.kind === 'box');
    must(box && box.w === 28 && box.h === 28, `no picture: a box of roll.size (got ${box && J([box.w, box.h])})`);
    o.ar.stepN(23);
    must(texts(o, (h) => h.str === '9').length === 1, 'landed: the d20 in it');
    o.ar.close();
  }
  // 4. the big word, and a critical's shake
  {
    const o = await open({ hold: 1.1, d20s: [20], hero: { damage: '1d2' }, fields: { roll: { at: [-25, 10], scale: 2, picture: PIC }, word: { at: [160, 30], scale: 5, life: 0.7, grow: 0.1 }, shake: { px: 3, time: 0.3 }, sounds: SOUNDS } });
    const pic = o.e.draw.live().find((h) => h.kind === 'image'), p0 = [pic.x, pic.y];
    await heroRoll(o); o.ar.stepN(52);
    must(!texts(o, (h) => h.str === 'Critical!').length, 'no word before 80% of the hold');
    o.ar.stepN(1);   // 53 = round(66 x 0.8)
    const w = texts(o, (h) => h.str === 'Critical!');
    must(w.length === 5, `the word: four edge copies and the word (got ${w.length})`);
    const main = w.find((h) => h.opts.ink === '#f8d048' || h.opts.ink === o.L.inks.crit), edges = w.filter((h) => h.opts.ink === INKS.edge);
    must(main && edges.length === 4, `in the crit ink with four edges in the edge ink (got ${J(w.map((h) => h.opts.ink))})`);
    // Critical! is 9 letters: 304 / 72 fits 4, not 5; 320 / 72 is 4 too, so no grow
    must(main && main.opts.scale === 4 && main.x === 160 - 9 * 8 * 4 / 2 && main.y === 30, `fitted to the screen: scale 4, centred on x 160, top 30 (got ${main && J([main.opts.scale, main.x, main.y])})`);
    must(o.audio.includes('s-crit'), 'the crit sound');
    const moved = [];
    for (let i = 0; i < 25; i++) { const ev = o.ar.stepN(1); moved.push(pic.x !== p0[0] || pic.y !== p0[1]); }
    const n = moved.indexOf(false);
    must(n === 17 && moved.slice(0, 17).every((m) => m) && moved.slice(17).every((m) => !m), `the shake moves the picture for 0.3 s (18 steps with the word's own) and then it is back (moved ${J(moved.map(Number))})`);
    o.ar.close();
  }
  {
    // a critical that ends the fight: the shake stops with it, the picture back in its place
    const o = await open({ hold: 1.1, d20s: [20], foe: 'rat', fields: { roll: { at: [-25, 10], scale: 2, picture: PIC }, word: { at: [160, 30], scale: 5, life: 0.7 }, shake: { px: 3, time: 0.3 } } });
    const pic = o.e.draw.live().find((h) => h.kind === 'image'), p0 = [pic.x, pic.y];
    for (let n = 0; n < 900 && !o.ar.view().over; n++) o.ar.stepN(1, { dx: near(o), a: o.ar.view().foe.state !== 'recover' });
    must(o.ar.view().over === 'won', 'set-up: a critical wins');
    must(pic.x === p0[0] && pic.y === p0[1], `the fight over: the picture back in its place (got ${pic.x}, ${pic.y})`);
    o.ar.close();
  }
  {
    const o = await open({ hold: 1.1, d20s: [15], fields: { roll: { at: [-25, 10], scale: 2, picture: PIC }, word: { at: [160, 30], scale: 5, life: 0.7, grow: 0.1 } } });
    await heroRoll(o); o.ar.stepN(53);
    const hit = () => texts(o, (h) => h.str === 'Hit!' && h.opts.ink !== INKS.edge)[0];
    must(hit() && hit().opts.scale === 6, `a short word grows in one size larger (scale 6; got ${hit() && hit().opts.scale})`);
    o.ar.stepN(6);
    must(hit() && hit().opts.scale === 5 && hit().x === 160 - 4 * 8 * 5 / 2, `then its own size, centred (got ${hit() && J([hit().opts.scale, hit().x])})`);
    o.ar.stepN(36);
    must(!hit(), 'gone after 0.7 s');
    must(!texts(o, (h) => h.str === 'Hit!' && h.y === Math.round(o.ar.view().foe.y + o.L.label.at[1])).length, 'the small label is not used');
    o.ar.close();
  }
  // 5. the old die and label, without roll and word
  {
    const o = await open({ d20s: [15] });
    await heroRoll(o);
    must(!o.e.draw.live().some((h) => h.kind === 'sprite' && h.key === PIC.sheet) && !o.e.draw.live().some((h) => h.kind === 'box'), 'no die picture or box');
    o.ar.stepN(13);
    must(texts(o, (h) => h.str === '15').length === 1 && texts(o, (h) => h.str === 'Hit!').length === 1, `as before: the d20 and the small word over the target (screen ${J(F.screenText(o.e.text))})`);
    o.ar.close();
  }
  // 6. the win's show
  {
    const o = await open({ d20s: [20, 20, 20], fields: { sounds: SOUNDS, win: WIN }, foe: 'rat' });
    const shows = []; o.e.gains = { show: (list, opts) => shows.push({ list, opts, at: o.hc.now() }) };
    for (let n = 0; n < 900 && !o.ar.view().over; n++) o.ar.stepN(1, { dx: near(o), a: o.ar.view().foe.state !== 'recover' });
    must(o.ar.view().over === 'won', 'set-up: won');
    const res = await o.ended; must(res === 'won', 'open() resolves won as before');
    const foe = o.e.draw.live().find((h) => h.kind === 'sprite' && h !== o.e.draw.live().find((x) => x.kind === 'sprite'));
    const t0 = o.hc.now(), gains = [{ kind: 'xp', n: 10 }, { kind: 'gold', n: 1 }];
    const vis = [];
    const p = o.ar.reward(gains);
    let st = { done: false }; p.then((v) => { st = { done: true, value: v }; });
    while (!st.done && o.hc.now() - t0 < 20000) { await o.hc.advance(20); vis.push(foe ? foe.visible : null); }
    must(st.done && st.value === true, `reward resolves true (got ${J(st)})`);
    must(vis.slice(0, 30).includes(true) && vis.slice(0, 30).includes(false), 'the foe blinks first');
    const winAt = o.audio.indexOf('s-win');
    must(winAt >= 0 && o.audio.filter((s) => s === 's-blip').length === 2, `the win sound, then a reward sound for each gain (heard ${J(o.audio)})`);
    must(shows.length === 1 && J(shows[0].list) === J(gains), `the gains shown once, together (got ${J(shows)})`);
    const v = o.ar.view();
    must(shows[0].opts.layer === o.L.layer && shows[0].opts.stack === false && shows[0].opts.at.x === Math.round(v.hero.x), `over Rowan, on the arena's layer, unstacked (got ${J(shows[0].opts)})`);
    const after = shows[0].at - t0, want = (WIN.blink + WIN.fade + WIN.pause + WIN.fanfare) * 1000;
    must(after >= want - 60 && after <= want + 500, `the gains come after blink, fade, pause and fanfare (~${want} ms, each wait ending on a frame; got ${after})`);
    must(o.fx.includes('fade:out:300'), `then the screen fades out over win.out (fx ${J(o.fx)})`);
    must(o.hc.now() - t0 >= want + WIN.gap * 1000 + WIN.hold * 1000, `after holding win.hold (took ${o.hc.now() - t0} ms)`);
    o.ar.close();
  }
  {
    const o = await open({ fields: { sounds: SOUNDS, win: WIN } });
    o.e.gains = { show: () => must(false, 'winNow: no gains shown') };
    o.ar.winNow(); await o.ended;
    must(await o.ar.reward([{ kind: 'xp', n: 5 }]) === false && !o.audio.includes('s-win'), 'a fight ended by winNow (a test set-up): no show, false at once');
    o.ar.close();
  }
  {
    const o = await open({ fields: { sounds: SOUNDS }, foe: 'rat', d20s: [20, 20, 20] });
    for (let n = 0; n < 900 && !o.ar.view().over; n++) o.ar.stepN(1, { dx: near(o), a: o.ar.view().foe.state !== 'recover' });
    must(await o.ar.reward([{ kind: 'xp', n: 5 }]) === false, 'no arena.win: false at once');
    o.ar.close();
  }
} catch (x) { failed++; console.log('FAIL step-977: threw ' + (x && x.stack || x)); }
clearTimeout(dog);
if (failed) { console.log(`step-977: ${failed} failed`); process.exit(1); }
console.log('step-977: pass'); process.exit(0);
