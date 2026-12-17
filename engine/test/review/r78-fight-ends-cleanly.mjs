// Review 78 (engine audit C8, 13 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): a fight that throws later still ends
// cleanly. Before: systems/battle.js arenaFight reset activeFlag, winNow and the music only on the happy path, so a throw in the
// win's show (reward) left the battle "active" and every later fight refused; a throw in a frame's step (systems/arena.js update)
// left the fight open for ever; a foe whose frame lists were broken failed mid-fight in draw(), past the safety net of open().
// Now: arenaFight resets all in a finally; a throw in update ends the fight as fled with a console warning; core/arena-input.js
// arenaInput refuses a foe's broken frame lists, so open()'s net catches it before the first step.
// The real game (CinderKing's data, the arena), from a laid-out copy: laid.sh r78-fight-ends-cleanly
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('r78-fight-ends-cleanly');
const dog = setTimeout(() => { console.log('FAIL r78-fight-ends-cleanly: no answer in 180 s'); process.exit(1); }, 180000);
const g = await openReal();
const fight = (foe) => g.ev(`window.__r = null; __main.engine.battle.fight(${JSON.stringify(foe)}, {backdrop: 'plains'}).then((r) => { window.__r = 'done ' + r; }, (e) => { window.__r = 'threw ' + (e && e.message); }); return 1;`);
const until = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await g.ev(`return !!(${js});`)) return true; await g.wait(200); } return false; };
// open: the arena's view is there; the first fight's (i) help (a talk) is closed with A until the fight's own mode is on top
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
try {
  // (a) a broken frame list is refused by arenaInput
  const refused = await g.ev(`const m = await import('/core/arena-input.js'), c = __main.engine.content, foe = c.srd.monsters.monsters.find((x) => x.id === 'wolf');
    const keep = c.battle.moves.wolf; const fr = keep && keep.frames;
    if (!fr) return 'the wolf has no frames to break';
    c.battle.moves.wolf = { ...keep, frames: { ...fr, tell: [] } };
    try { m.arenaInput(c, { foeId: 'wolf', foe, hero: { hp: 10, maxHp: 10, ac: 12, attack: 3, damage: '1d6' }, dice: { next: () => 0.5, int: () => 1 } }, __main.engine.state.hero); return 'accepted'; }
    catch (e) { return 'refused: ' + e.message; } finally { c.battle.moves.wolf = keep; }`);
  T.must(/^refused/.test(refused), 'arenaInput refuses a foe whose tell frames are empty (' + refused + ')');
  // (b) a throw in the win's show: the fight still ends, and the next one opens and ends
  await g.ev(`const A = __main.engine.arena; window.__rw = A.reward; A.reward = async () => { A.reward = window.__rw; throw new Error('r78 reward'); }; return 1;`);
  await fight('rat');
  T.must(await opened(), 'the first fight opens');
  await g.ev(`__main.engine.arena.winNow(); return 1;`);
  await until('window.__r', 15000);
  const r1 = await g.ev('return window.__r');
  const after1 = await g.ev(`return { active: __main.engine.battle.active(), top: __main.engine.input.top() && __main.engine.input.top().name };`);
  T.must(/^threw r78 reward/.test(r1 || ''), 'the reward\'s throw reaches the caller (' + r1 + ')');
  T.must(after1.active === false, 'the battle is not left active after the throw (' + JSON.stringify(after1) + ')');
  for (let i = 0; i < 10 && (await g.ev(`return __main.engine.input.top() && __main.engine.input.top().name !== 'walk';`)); i++) { await g.press('Space'); await g.wait(300); }
  await fight('rat');
  T.must(await opened(), 'a second fight opens after it');
  await g.ev(`__main.engine.arena.winNow(); return 1;`);
  for (let i = 0; i < 40 && !(await g.ev('return window.__r')); i++) { await g.wait(300); if (await g.ev(`return __main.engine.input.top() && __main.engine.input.top().name === 'talk';`)) await g.press('Space'); }
  T.must(/^done won/.test((await g.ev('return window.__r')) || ''), 'and ends won (' + (await g.ev('return window.__r')) + ')');
  for (let i = 0; i < 10 && (await g.ev(`return __main.engine.input.top() && __main.engine.input.top().name !== 'walk';`)); i++) { await g.press('Space'); await g.wait(300); }
  // (c) a throw in a frame's step ends the fight (fled) with a warning
  await fight('rat');
  T.must(await opened(), 'a third fight opens');
  await g.ev(`const I = __main.engine.input; window.__dn = I.down; window.__warns = []; const w = console.warn; console.warn = (...x) => { window.__warns.push(x.join(' ')); w(...x); };
    I.down = () => { I.down = window.__dn; throw new Error('r78 step'); }; return 1;`);
  await until('window.__r', 8000);
  const r3 = await g.ev('return window.__r'), warns = await g.ev('return window.__warns.join(" | ")');
  T.must(/^done fled/.test(r3 || ''), 'a throw in a step ends the fight as fled (' + r3 + ')');
  T.must(/r78 step/.test(warns), 'with a console warning naming the error (' + warns.slice(0, 160) + ')');
  T.must((await g.ev('return __main.engine.battle.active()')) === false, 'and the battle is not active after');
} finally { clearTimeout(dog); await g.close(); }
T.end();
