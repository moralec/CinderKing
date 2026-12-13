// Review 69 (engine audit B6, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): a fight run by a script (a foe
// in sight, a boss, the cellar rats) fires the `win`, `level` and `hurt` triggers as a random fight does, so Rowan's first-win,
// level and hurt tips come after the first fight of any kind. Before, walk.js fired them only after a random fight.
// The real game (_game.mjs): Rowan's tips for win, level and hurt not yet said; one XP short of level 2 and at 1 HP; a `reach`
// trigger on Brindlemere whose script is a fight; he steps, the fight is won (win, level: a level-up heals him, hero.js grantXp);
// then at 1 HP a second such fight (hurt). Each tip plays once, in the order win, level, hurt.
import { openReal } from './_game.mjs';
const g = await openReal();
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const TIPS = { 'tip-first-win': 'Not bad for a boy', 'tip-level': 'getting better at this', 'tip-hurt': 'That hurt more' };
const seen = [];
const fightBy = async (id, hp) => {
  const step = await g.ev(`const e = __main.engine; const m = e.map.current(); const h = e.actors.where(e.content.cast.hero.id);
    ${hp ? "e.state.hero.hp = " + hp + ";" : ""}
    e.content.pack.triggers.push({ id: '${id}', on: 'reach', map: m.id, near: Object.keys(m.spots)[0], within: 999, once: true,
      do: [{ battle: 'giant-rat' }] });
    for (const [k, dx, dy] of [['ArrowLeft', -1, 0], ['ArrowRight', 1, 0], ['ArrowDown', 0, 1], ['ArrowUp', 0, -1]]) {
      const x = h.x + dx, y = h.y + dy;
      if (!e.map.solid(x, y) && !e.actors.at(x, y)) return k;
    }
    return null;`);
  must(!!step, 'a free cell beside Rowan');
  await g.press(step);
  let won = false;
  for (let i = 0; i < 150; i++) {
    await g.wait(300);
    for (const t of await g.texts()) {
      for (const [tip, words] of Object.entries(TIPS)) if (t.includes(words) && seen[seen.length - 1] !== tip) seen.push(tip);
    }
    const s = JSON.parse(await g.ev('const b = window.__game.battle; return JSON.stringify({ up: !!(b && b.active && b.arena && b.arena.steps > 0), talk: !!window.__game.dialogueOpen });'));
    if (s.talk) { await g.press('Space'); continue; }
    if (/^page:/.test(await g.ev('return window.__game.mode || "";'))) { await g.press('Escape'); continue; }   // the level-up sheet
    if (s.up && !won) { await g.wait(300); won = !!(await g.ev('return __game.actions.winBattle();')); continue; }
    if (won && !(await g.ev('return window.__game.battle.active || __main.engine.walk.busy() || __main.engine.runner.running() || __main.engine.triggers.waiting() > 0;'))) break;
  }
  must(won, id + ': the script fight opened and was won');
};
await g.ev(`const e = __main.engine;
  e.state.flags = e.state.flags.filter((f) => !['tip-first-win', 'tip-level', 'tip-hurt'].includes(f));
  e.state.used = (e.state.used || []).filter((id) => !['tip-first-win', 'tip-level', 'tip-hurt'].includes(id));
  e.state.hero.xp = 299; return 1;`);
await fightBy('r69-fight', 0);
const lv = await g.ev('return __main.engine.state.hero.level;');
must(lv >= 2, 'the first fight gave a level (' + lv + ')');
await g.wait(1000);
await fightBy('r69-fight-2', 1);
const st = JSON.parse(await g.ev(`const e = __main.engine; return JSON.stringify({ flags: e.state.flags, level: e.state.hero.level });`));
for (const id of Object.keys(TIPS)) must(st.flags.includes(id), id + ' played');
must(JSON.stringify(seen) === JSON.stringify(['tip-first-win', 'tip-level', 'tip-hurt']), 'each tip once, in order win, level, hurt (' + JSON.stringify(seen) + ')');
must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
await g.close();
console.log(ok ? 'PASS r69-script-fight-tips' : 'FAIL r69-script-fight-tips');
process.exit(ok ? 0 : 1);
