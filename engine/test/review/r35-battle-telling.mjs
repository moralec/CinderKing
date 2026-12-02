// Review 7 (battle): the telling. (1) A Run against a boss is told whole: "no running", then the foe's d20 line and its blow; before,
// only the first line was told and the boss's blow took HP without a word. (2) The wording of each line is drawn with the game's
// dice (engine.rng, as card 670 says for the start), not Math.random: the same seed tells the same fight. (3) The panels' words
// "AC {ac}" and "Lv {level}" come from texts.battle (D0), not from the code. Run:
// node test/review/r35-battle-telling.mjs
import { harness } from './_lib.mjs';
import { F, mkReal, start } from './_battle.mjs';
const T = harness('review-r35-battle-telling');
try {
  const e = await mkReal({ seed: 3 }); e.state.hero.hp = 12;
  const s = await start(e, 'rat', { boss: true });
  const hp0 = e.state.hero.hp;
  await F.keys(e.input, 'down', 'down', 'a');
  const told = s.b.view().log.slice(1);
  T.must(told.length === 3 && /^d20: \d+ [+-] \d+ = -?\d+ vs AC \d+$/.test(told[1]), `a boss Run tells "no running", the foe's roll and its blow (got ${JSON.stringify(told)})`);
  T.must(s.b.active() && s.b.view().result === null, 'and the fight goes on');
  T.must(hp0 - e.state.hero.hp === (+((/: (\d+)/.exec(told[2]) || /for (\d+)/.exec(told[2]) || [0, 0])[1])), `the HP lost is the damage told (${hp0} -> ${e.state.hero.hp}, "${told[2]}")`);
  // the same seed, Math.random set two different ways: the same telling
  const run = async (rnd) => {
    const saved = Math.random; Math.random = () => rnd;
    try { const x = await mkReal({ seed: 11 }); x.state.hero.hp = 12; const y = await start(x, 'giant-rat');
      for (let i = 0; i < 3 && !y.b.view().result; i++) await F.keys(x.input, 'a'); return y.b.view().log; }
    finally { Math.random = saved; }
  };
  const a = await run(0), b = await run(0.999);
  T.must(JSON.stringify(a) === JSON.stringify(b), `one seed, one telling, whatever Math.random says (got ${JSON.stringify(a)} vs ${JSON.stringify(b)})`);
  // the panels' words from texts.battle
  const w = await mkReal(); w.content.texts.battle.ac = 'Armour {ac}'; w.content.texts.battle.level = 'Level {level}';
  await start(w, 'rat');
  const words = w.text.live().filter((h) => h.visible).map((h) => h.str);
  T.must(words.includes('Armour 10') && words.some((x) => /Level 1$/.test(x)), `the AC and level words are texts.battle's (got ${JSON.stringify(words.slice(0, 6))})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
T.end();
