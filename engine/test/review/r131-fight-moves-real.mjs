// Review 131 (fight redesign step 1; the author, 15 Dec: "go with your recommendations and go ahead and generate all visuals"; mock-up
// https://claude.ai/artifact/1Ho6v1vtpeCuQgmeKrDvFJ): the d20 shapes Rowan's move in the real game. Fights against a wolf with the
// d20 of his swing chosen (scripted dice for his roll; every other die the fight's own), stepped with actions.arenaStep:
//  - a natural 20: held on his raised blade (battle.json frames raise) while the dice roll; then the chop and the back-slash, two
//    gold-edged trails, the longest hit-stop, the wolf thrown back further than a plain hit;
//  - a natural 1: the overswing, then the stumble; a pale trail;
//  - a miss by 4 or more ('wild'): the wolf sidesteps; a miss by 1 to 3 ('near'): his arm knocked back (wind-up frame);
//  - a graze with a 6 on the die: the graze's thin trail and a heavy impact (answer 5);
//  - a swing from too far: no big "Miss!" word, an air trail and the stumble;
//  - a hit per weapon kind: the blade's, the mace's and the axe's own trail (layouts.json arena.trails.kinds), drawn as poly parts;
//  - the damage dice and their total are in the tray before the blow lands (answer 4), and a hit-stop follows the blow.
// No page errors. The real game. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r131-fight-moves-real');
const g = await openReal();
try {
  const B = await g.ev(`return (await (await fetch('data/battle.json')).json()).arena;`);
  const HF = B.hero.frames;
  T.must(HF.raise && HF.chop && HF.back && HF.over && HF.stumble, 'battle.json arena.hero.frames has raise, chop, back, over and stumble');
  await g.ev(`const e = __main.engine; e.walk.encounters(false); e.state.hero.hp = 999;
    e.state.seen.ids = (e.state.seen.ids || []).concat(['help:arena']);
    // the wolf presses (walks Rowan down) here: since 15 Dec it is a bait foe (darts in, bites, backs off out of reach), and this
    // test pins how his blows look, not its moves (r132 pins the bait)
    e.content.battle.moves.wolf = { ...e.content.battle.moves.wolf, style: 'press' };
    // scripted dice for Rowan's roll: window.__d20 (every d20 until his roll is seen, so both of an advantage roll: within
    // arena.close he strikes with advantage since 16 Dec) and window.__dmg (his damage dice), else the fight's own
    const open = e.arena.open;
    e.arena.open = (spec) => { const d = spec.dice; window.__fightDice = d;
      const dice = { ...d, int: (n) => (n === 20 && window.__d20 !== undefined ? window.__d20 - 1 : d.int(n)),
        roll: (s) => { const m = /^1d\\d+([+-]\\d+)?$/.exec(s); return m && window.__dmg && window.__dmg.length ? window.__dmg.shift() + (m[1] ? +m[1] : 0) : d.roll(s); }, next: d.next };
      return open({ ...spec, dice }); };
    return 1;`);
  // one fight: the weapon worn, then walk to the wolf and swing (or swing at once from too far); the views from the roll on
  async function fight(weapon, d20, dmg, far) {
    const r = await g.ev(`const e = __main.engine, act = __game.actions;
      e.state.hero.worn = { ...(e.state.hero.worn || {}), weapon: ${JSON.stringify(weapon)} };
      window.__d20 = undefined; window.__dmg = [];
      act.startBattle('wolf', {});
      let v = null;
      for (let i = 0; i < 200; i++) { await new Promise((res) => setTimeout(res, 50)); const s = act.arenaStep(1, {}); if (s.ok) { v = s.arena; break; } }
      if (!v) return { why: 'the fight did not open' };
      const out = { holds: [], after: [], need: null };
      let ev = [];
      if (!${!!far}) {
        // walk right until in reach (the wolf comes too), then swing
        for (let i = 0; i < 300; i++) { const s = act.arenaStep(1, { dx: 1 }); v = s.arena; if (Math.abs(v.foe.x - v.hero.x) <= 36 || !s.ok) break; }
      }
      // A pressed until he swings, as a player does: since 15 Dec the wolf (a bait foe) may strike first and back off, and a press
      // while his hurt settles is not his swing; in reach first, unless the fight asks for the swing at nothing from far
      let s = { events: [] };
      for (let i = 0; i < 400 && !ev.some((x) => x.kind === 'swing' || x.kind === 'short'); i++) {
        const w = e.arena.view(), near = ${!!far} || Math.abs(w.foe.x - w.hero.x) <= 44;   // his reach is 47; the wolf's body stops him at about 36.4
        s = act.arenaStep(1, near ? (i % 2 ? {} : { a: true }) : { dx: 1 }); ev.push(...(s.events || [])); }   // a fresh press, not A held
      // his dice scripted only now his swing is under way: the wolf's own bite before it would use them up
      window.__d20 = ${d20 === null ? 'undefined' : d20}; window.__dmg = ${JSON.stringify(dmg || [])};
      for (let i = 0; i < 40 && !ev.some((x) => x.by === 'hero' && (x.kind === 'roll' || x.kind === 'miss')); i++) { s = act.arenaStep(1, {}); ev.push(...s.events); }
      out.roll = ev.find((x) => x.by === 'hero' && (x.kind === 'roll' || x.kind === 'miss'));
      window.__d20 = undefined;
      v = e.arena.view();
      out.first = v.look || null;
      // through the hold
      for (let i = 0; i < 400 && e.arena.view().hold > 0; i++) { s = act.arenaStep(1, {}); const w = e.arena.view(); out.holds.push({ look: w.look || null, tray: w.tray }); ev.push(...s.events); }
      out.landTray = out.holds.length ? out.holds[out.holds.length - 2] && out.holds[out.holds.length - 2].tray : null;
      out.hurt = ev.find((x) => x.kind === 'hurt' && x.who === 'foe');
      // 60 steps after it
      for (let i = 0; i < 60 && !e.arena.view().over; i++) { s = act.arenaStep(1, {}); const w = e.arena.view();
        out.after.push({ look: w.look || null, polys: e.draw.drawn().filter((p) => p.kind === 'poly').length }); }
      act.winBattle();
      for (let i = 0; i < 300 && e.arena.active(); i++) await new Promise((res) => setTimeout(res, 50));
      for (let i = 0; i < 100 && !(window.__game.mode === 'walk' && window.__game.idle); i++) await new Promise((res) => setTimeout(res, 50));
      return out;`);
    if (r.why) T.must(false, weapon + ' d20 ' + d20 + ': ' + r.why);
    return r;
  }
  const frames = (r) => r.after.map((x) => x.look && x.look.frame);
  const trailLooks = (r) => [...new Set(r.after.flatMap((x) => (x.look && x.look.trails || []).map((t) => t.look)))];
  const trailKinds = (r) => [...new Set(r.after.flatMap((x) => (x.look && x.look.trails || []).map((t) => t.kind)))];
  const blow = (r) => (r.after.find((x) => x.look && x.look.blow) || {}).look?.blow || r.first?.blow || null;
  // the wolf's AC and Rowan's bonus give the d20 he needs: read from the tray's "needs" through a plain roll
  const need = await g.ev(`const e = __main.engine, w = e.content.srd.monsters.monsters.find((m) => m.id === 'wolf');
    const { derive } = await import('/core/hero.js'); e.state.hero.worn = { ...(e.state.hero.worn || {}), weapon: 'shortsword' };
    const d = derive(e.state.hero, e.content.items, e.content.srd.rules); return Math.max(2, Math.min(20, w.ac - d.attack));`);
  T.must(need >= 7, 'Rowan needs ' + need + '+ against the wolf (room for a wild miss)');

  // a natural 20
  const crit = await fight('shortsword', 20, [1, 1]);   // low dice, so the wolf (11 HP) lives to show what follows
  T.must(crit.roll && crit.roll.crit, 'the scripted natural 20 is a critical');
  T.must(crit.holds.length > 10 && crit.holds.slice(5, -2).every((h) => h.look && h.look.frame === HF.raise[0]), 'held on the raised blade (frame ' + HF.raise[0] + ') while the dice roll (' + JSON.stringify(crit.holds.slice(5, 9).map((h) => h.look && h.look.frame)) + ')');
  const cf = frames(crit);
  T.must(cf.includes(HF.chop[0]) && cf.includes(HF.back[0]) && cf.indexOf(HF.chop[0]) < cf.indexOf(HF.back[0]), 'then the chop, then the back-slash (' + JSON.stringify(cf.slice(0, 30)) + ')');
  T.must(trailLooks(crit).includes('crit') && crit.after.some((x) => x.look && x.look.trails.length && x.look.trails.some((t) => t.part === 'back')), 'gold-edged critical trails, the back-slash its own (' + JSON.stringify(trailLooks(crit)) + ')');
  T.must(crit.after[0] && crit.after[0].look && crit.after[0].look.stop > 15, 'the critical\'s hit-stop is long (' + (crit.after[0] && crit.after[0].look && crit.after[0].look.stop) + ' steps left)');
  T.must(crit.landTray && crit.landTray.total, 'the damage dice\'s total shows before the blow lands');
  const critThrow = Math.max(...crit.after.map((x) => Math.abs((x.look && x.look.foeOff) || 0)));

  // a plain solid hit, for comparison, and the blade's trail
  const solid = await fight('shortsword', Math.min(19, need + 5), [3]);
  T.must(solid.roll && solid.roll.hit && blow(solid) && blow(solid).kind === 'solid', 'a roll 5 over the need is a solid hit (' + JSON.stringify(blow(solid)) + ')');
  T.must(trailKinds(solid).join() === 'blade' && trailLooks(solid).includes('hit'), 'the shortsword draws the blade\'s trail, a hit\'s look (' + trailKinds(solid) + ' ' + trailLooks(solid) + ')');
  T.must(solid.after.some((x) => x.polys >= 2), 'the trail is drawn (poly parts on the screen)');
  T.must(solid.landTray && solid.landTray.total, 'a hit\'s damage total shows before the blow lands (answer 4)');
  T.must(solid.after[0] && solid.after[0].look && solid.after[0].look.stop > 0, 'a hit-stop follows the blow');
  const solidThrow = Math.max(...solid.after.map((x) => Math.abs((x.look && x.look.foeOff) || 0)));
  T.must(critThrow > solidThrow + 6, 'the critical throws the wolf further than a plain hit (' + critThrow + ' vs ' + solidThrow + ' px)');

  // a natural 1
  const nat1 = await fight('shortsword', 1, []);
  const nf = frames(nat1);
  T.must(nat1.roll && !nat1.roll.hit && blow(nat1) && blow(nat1).kind === 'nat1', 'a natural 1 is a nat1 blow');
  T.must(nf.includes(HF.over[0]) && nf.includes(HF.stumble[0]) && nf.indexOf(HF.over[0]) < nf.indexOf(HF.stumble[0]), 'the overswing, then the stumble (' + JSON.stringify(nf.slice(0, 30)) + ')');
  T.must(trailLooks(nat1).includes('miss'), 'a miss\'s pale trail (' + trailLooks(nat1) + ')');

  // a wild miss and a near miss
  const wild = await fight('shortsword', need - 5, []);
  T.must(blow(wild) && blow(wild).kind === 'wild', 'a roll 5 under is a wild miss (' + JSON.stringify(blow(wild)) + ')');
  const wildShift = Math.max(...wild.after.map((x) => Math.abs((x.look && x.look.foeOff) || 0)));
  T.must(wildShift >= 8, 'the wolf sidesteps the wild swing (' + wildShift + ' px)');
  const near = await fight('shortsword', need - 1, []);
  T.must(blow(near) && blow(near).kind === 'near', 'a roll 1 under is a near miss (' + JSON.stringify(blow(near)) + ')');
  T.must(frames(near).slice(0, 12).includes(HF.wind[0]), 'his arm is knocked back (the wind-up frame) after a near miss (' + JSON.stringify(frames(near).slice(0, 14)) + ')');

  // a graze with a heavy die: thin trail, heavy impact
  const graze = await fight('shortsword', need, [6]);
  T.must(blow(graze) && blow(graze).kind === 'graze' && blow(graze).heavy, 'a hit on the need with a 6 is a heavy graze (' + JSON.stringify(blow(graze)) + ')');
  T.must(trailLooks(graze).includes('graze') && graze.after.some((x) => x.look && x.look.impact === 'heavy'), 'the graze\'s thin trail and a heavy impact (' + trailLooks(graze) + ')');

  // too far: no "Miss!" word, an air trail, the stumble
  const far = await fight('shortsword', null, [], true);
  T.must(far.roll && far.roll.kind === 'miss', 'a swing from the start spot lands out of reach (' + JSON.stringify(far.roll) + ')');
  T.must(far.after.every((x) => !x.look || !x.look.word), 'no big word over a swing at the air (' + JSON.stringify(far.after.map((x) => x.look && x.look.word).filter(Boolean).slice(0, 2)) + ')');
  T.must(!!far.first && !far.first.word, 'nor at the moment it lands (' + JSON.stringify(far.first && far.first.word) + ')');
  T.must(trailLooks(far).includes('air') || (far.first && far.first.trails.some((t) => t.look === 'air')), 'an air trail (' + trailLooks(far) + ')');
  T.must(frames(far).includes(HF.stumble[0]), 'and the stumble (' + JSON.stringify(frames(far).slice(0, 30)) + ')');

  // the mace's and the axe's own trails
  const mace = await fight('mace', Math.min(19, need + 5), [3]);
  T.must(trailKinds(mace).join() === 'blunt', 'the mace draws the blunt trail (' + trailKinds(mace) + ')');
  const axe = await fight('handaxe', Math.min(19, need + 5), [3]);
  T.must(trailKinds(axe).join() === 'axe', 'the handaxe draws the axe trail (' + trailKinds(axe) + ')');
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 300) + ')');
} finally { await g.close(); }
T.end();
