// Review 137 (the author, 17 Dec: "any chance of having different music for battles of normal characters vs battles with the
// undead", then "Night of Chaos is the best"; 18 Dec Darkling replaced it: "Let's go with J"): a fight plays audio.json `battleBy[foe.type]` when the foe's creature type has one,
// else `battle`. The Risen (undead) gets Darkling; the rat (beast) and the Gravecaller (a living man) keep Master of the Feast;
// the place's tune comes back after each. The real game (CinderKing's data, the arena), from a laid-out copy: laid.sh r137-undead-fight-tune
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('r137-undead-fight-tune');
const dog = setTimeout(() => { console.log('FAIL r137-undead-fight-tune: no answer in 240 s'); process.exit(1); }, 240000);
const g = await openReal();
const until = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await g.ev(`return !!(${js});`)) return true; await g.wait(200); } return false; };
const opened = async () => {
  if (!(await until(`__main.engine.arena.view()`, 15000))) return false;
  for (let i = 0; i < 30; i++) {
    const top = await g.ev(`return __main.engine.input.top() && __main.engine.input.top().name;`);
    if (top === 'battle') return true;
    if (top === 'talk') await g.press('Space');
    await g.wait(300);
  }
  return false;
};
// one fight: the tune while it is open, won at once, back on the map
const tuneOf = async (foe) => {
  await g.ev(`window.__r = null; __main.engine.battle.fight(${JSON.stringify(foe)}, {backdrop: 'plains'}).then((r) => { window.__r = 'done ' + r; }, (e) => { window.__r = 'threw ' + (e && e.message); }); return 1;`);
  const ok = await opened();
  const during = await g.ev(`return __main.engine.audio.playing().music;`);
  await g.ev(`__main.engine.arena.winNow(); return 1;`);
  for (let i = 0; i < 60 && !(await g.ev('return window.__r')); i++) { await g.press('Space'); await g.wait(300); }
  for (let i = 0; i < 10 && (await g.ev(`return __main.engine.input.top() && __main.engine.input.top().name !== 'walk';`)); i++) { await g.press('Space'); await g.wait(300); }
  const after = await g.ev(`return __main.engine.audio.playing().music;`);
  return { ok, during, after, r: await g.ev('return window.__r') };
};
try {
  const A = await g.ev(`const a = __main.engine.content.audio; return { battle: a.battle, by: a.battleBy || {}, place: __main.engine.audio.playing().music };`);
  T.must(A.by.undead === 'darkling', `audio.json battleBy.undead is darkling (${JSON.stringify(A.by)})`);
  const types = await g.ev(`const m = __main.engine.content.srd.monsters.monsters; const t = (id) => (m.find((x) => x.id === id) || {}).type; return { risen: t('risen'), rat: t('rat'), gravecaller: t('gravecaller') };`);
  T.must(types.risen === 'undead' && types.rat === 'beast' && types.gravecaller === 'humanoid', `the foes' types (${JSON.stringify(types)})`);
  const risen = await tuneOf('risen');
  T.must(risen.ok, 'the Risen fight opens');
  T.must(risen.during === 'darkling', `the Risen fight plays Darkling (${risen.during})`);
  T.must(risen.after === A.place, `the place's tune is back after it (${risen.after}, wanted ${A.place})`);
  const rat = await tuneOf('rat');
  T.must(rat.during === A.battle, `a rat fight plays the fights' tune ${A.battle} (${rat.during})`);
  const gc = await tuneOf('gravecaller');
  T.must(gc.during === A.battle, `the Gravecaller, a living man, keeps the fights' tune (${gc.during})`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { clearTimeout(dog); await g.close(); }
T.end();
