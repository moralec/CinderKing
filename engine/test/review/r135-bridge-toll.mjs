// Review 135 (16 Dec; reworked 17 Dec): the east bridge bandit in Thornwood. Since 17 Dec he blocks the bridge for good (the author:
// "He stays blocking the bridge so you only get to cross if you fight him"; the lines: "OK"). The real game in headless Chromium
// (_game.mjs), one New game a path:
//   ask      "I'm looking for the graveyard." and the Charisma check rolls 20: he points the way, keeps Rowan's gold, stays on the bridge
//            and blocks it; his next talk is the short one ("Never mind." leaves); beaten, the bridge is free;
//   fight    the check fails (a 3): "You've heard too many stories" and the fight; won, the bandit is beaten, the seated thug gives way
//            to the thug who comes when Rowan is on the bridge, shouts his one line and fights at once, and that fight won too;
//   lose     "Let me cross." and the fight lost: the bandit's defeat is always robbed (half the gold), never another outcome.
import { openReal } from './_game.mjs';

let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };

async function toll(gold, roll) {
  const g = await openReal();
  const st = () => g.ev("const e=__main.engine; return JSON.stringify({top:e.input.top().name, map:e.map.current().id, gold:e.state.gold, flags:e.state.flags, bag:e.state.bag, hp:e.state.hero.hp, bandit:!!e.actors.where('tw-bandit'), seated:!!e.actors.where('tw-thug-seated'), thug:!!e.actors.where('tw-camp-thug'), arena:!!(e.arena&&e.arena.active())})");
  await g.ev(`const a=__game.actions; a.setFlag('left-for-thornwood'); a.setQuest('the-restless-crypt', 1); a.addGold(${gold} - __main.engine.state.gold); return 1;`);
  if (roll) await g.ev(`const r=__main.engine.rng, int=r.int.bind(r); r.int = (n) => n === 20 ? ${roll} - 1 : int(n); return 1;`);
  await g.ev(`__main.engine.walk.enter({map: 'thornwood', x: 44, y: 8, facing: 'right'}, null); return 1;`);
  await g.wait(2500);
  for (let i = 0; i < 10; i++) { if (JSON.parse(await st()).top === 'walk') break; await g.press('Space'); await g.wait(700); }
  const s0 = JSON.parse(await st());
  must(s0.bandit && s0.seated && !s0.thug, `the bandit on the bridge and the thug sitting by the fire (${JSON.stringify([s0.bandit, s0.seated, s0.thug])})`);
  await g.ev(`const e=__main.engine, m=e.map.current(); e.triggers.fire('reach', {map: 'thornwood', x: 44, y: 8, cellOf: (n) => m.spots[n] || null}); e.triggers.drain(); return 1;`);
  // on the road six steps west of the bridge (the author, 16 Dec: "the bandit approaches Rowan on the road"); through his "!", his walk and his first line, to the three answers
  let shown = [], seen = '';
  for (let i = 0; i < 20; i++) { await g.wait(500); shown = await g.texts(); seen += ' ' + shown.join(' '); if (shown.includes('Let me cross.')) break; if (i > 3) await g.press('Space'); }
  must(seen.includes('Bridge is closed'), 'his first line: ' + seen);
  must(shown.includes("I'm looking for the graveyard.") && shown.includes('Let me cross.') && shown.length && !shown.join(' ').includes('Take it'), 'his two answers, no toll: ' + JSON.stringify(shown));
  return { g, st };
}
// press A until the walk is back (an arena fight: none here, it is stepped by the caller)
async function settle(g, st, n = 30) {
  let s;
  for (let i = 0; i < n; i++) { await g.wait(600); s = JSON.parse(await st()); if (s.top === 'walk' && i > 2) break; if (!s.arena || s.top === 'talk') await g.press('Space'); }
  return s;
}
async function pick(g, k) { for (let i = 0; i < k; i++) { await g.press('ArrowDown'); await g.wait(250); } await g.press('Space'); }

{ // ask, a 20: the way pointed, the bridge still blocked
  const { g, st } = await toll(40, 20);
  await pick(g, 0);
  const texts = [];
  let s;
  for (let i = 0; i < 20; i++) { await g.wait(500); s = JSON.parse(await st()); texts.push((await g.texts()).join(' ')); if (s.top === 'walk' && i > 2) break; await g.press('Space'); }
  must(texts.join(' ').includes('specters'), 'ask: he points the way to the graveyard');
  must(s.gold === 40 && s.flags.includes('asked-tw-bandit') && s.bandit && !s.flags.includes('beaten-tw-bandit'), 'ask: gold kept, the way pointed, the bandit still there (' + JSON.stringify([s.gold, s.bandit]) + ')');
  const at = () => g.ev('return JSON.stringify(__main.engine.state.at);').then(JSON.parse);
  const east = async () => { await g.ev(`__main.engine.walk.enter({map: 'thornwood', x: 47, y: 8, facing: 'right'}, null); return 1;`); await g.wait(1500);
    let far = 0; for (let i = 0; i < 12; i++) { await g.press('ArrowRight'); await g.wait(350); const p = await at(); if (JSON.parse(await st()).top !== 'walk') { await g.press('Space'); } far = Math.max(far, p.x); } return far; };
  const blocked = await east();
  must(blocked <= 50, 'ask: he blocks the bridge (Rowan got to x ' + blocked + ')');
  // his next talk: the short one
  await g.ev(`window.__t = null; import('/systems/converse.js').then((m) => m.talkTo(__main.engine, 'tw-bandit', {afterScript: () => {}, first: () => {}})).then(() => { window.__t = 'done'; }, (e) => { window.__t = 'threw ' + e.message; }); return 1;`);
  let shown = [];
  for (let i = 0; i < 12; i++) { await g.wait(400); shown = await g.texts(); if (shown.includes('Never mind.')) break; await g.press('Space'); }
  must(shown.join(' ').includes('stays closed') || texts.join(' ').includes('stays closed') || shown.includes('Never mind.'), 'ask: his next talk is the short one: ' + JSON.stringify(shown));
  must(shown.includes('Let me cross.') && shown.includes('Never mind.') && !shown.includes("I'm looking for the graveyard."), 'ask: only the fight or leaving: ' + JSON.stringify(shown));
  await pick(g, 1);
  for (let i = 0; i < 10; i++) { await g.wait(400); s = JSON.parse(await st()); if (s.top === 'walk') break; }   // no presses: Rowan faces him
  must(s.top === 'walk' && s.bandit && !s.arena, 'ask: "Never mind." leaves him there, no fight');
  // beaten (and his friend too), the bridge is free
  await g.ev(`const a=__game.actions; a.setFlag('beaten-tw-bandit'); a.setFlag('beaten-tw-camp-thug'); return 1;`);
  const free = await east();
  must(free >= 52, 'ask: with the bandit beaten Rowan crosses (x ' + free + ')');
  must(g.errors.length === 0, 'ask: no page errors: ' + g.errors.join(' | '));
  await g.close();
}
{ // charm fails (a 3), the fight won, then the thug
  const { g, st } = await toll(40, 3);
  await pick(g, 0);
  let s, said = '';
  for (let i = 0; i < 20; i++) { await g.wait(500); s = JSON.parse(await st()); if (s.arena) break; said += (await g.texts()).join(' '); await g.press('Space'); }
  must(said.includes('too many stories'), 'fight: "You\'ve heard too many stories, lad."');
  must(s.arena, 'fight: the failed check starts the fight');
  await g.wait(2500); await g.ev(`__game.actions.winBattle(); return 1;`);
  s = await settle(g, st);
  must(s.flags.includes('beaten-tw-bandit'), 'fight: the bandit beaten');
  must(!s.bandit && !s.seated && s.thug, `fight: the seated thug gives way to the one who comes (${JSON.stringify([s.bandit, s.seated, s.thug])})`);
  // not by the fire or the chapel window: he sees the bridge only (the author, 16 Dec: "the tug comes as he is moving on the bridge")
  await g.ev(`const e=__main.engine, m=e.map.current(); for (const [x, y] of [[54, 10], [58, 12]]) e.triggers.fire('reach', {map: 'thornwood', x, y, cellOf: (n) => m.spots[n] || null}); e.triggers.drain(); return 1;`);
  await g.wait(1500);
  must(JSON.parse(await st()).top === 'walk' && !(await g.texts()).some((t) => t.includes('You fool.')), 'fight: by the fire and the chapel window the thug does not come');
  await g.ev(`const e=__main.engine, m=e.map.current(); e.triggers.fire('reach', {map: 'thornwood', x: 52, y: 8, cellOf: (n) => m.spots[n] || null}); e.triggers.drain(); return 1;`);
  let shout = false;
  for (let i = 0; i < 20; i++) { await g.wait(500); s = JSON.parse(await st()); if (s.arena) break;
    if ((await g.texts()).some((t) => t.includes('You fool.'))) { shout = true; await g.press('Space'); } }
  must(shout, 'fight: the thug shouts his one line');
  must(s.arena, 'fight: then the fight at once, no answers');
  const before = s.gold;
  await g.wait(2500); await g.ev(`__game.actions.winBattle(); return 1;`);
  s = await settle(g, st);
  must(s.flags.includes('beaten-tw-camp-thug') && !s.thug, 'fight: the thug beaten and gone');
  must(s.gold > before, 'fight: a few gold on him');
  must(g.errors.length === 0, 'fight: no page errors: ' + g.errors.join(' | '));
  await g.close();
}
{ // "Let me cross." and the fight lost: robbed
  const { g, st } = await toll(40);
  await pick(g, 1);
  let s;
  for (let i = 0; i < 20; i++) { await g.wait(500); s = JSON.parse(await st()); if (s.arena) break; await g.press('Space'); }
  must(s.arena, 'lose: "Let me cross." starts the fight');
  await g.wait(2500); await g.ev(`__game.actions.setHp(1); return 1;`);
  for (let i = 0; i < 40; i++) { const r = await g.ev(`return __game.actions.arenaStep(60, {});`); if (!r.ok) break; }
  const texts = [];
  for (let i = 0; i < 30; i++) { await g.wait(600); s = JSON.parse(await st()); texts.push(...(await g.texts())); if (s.top === 'walk' && i > 3) break; await g.press('Space'); }
  must(texts.some((t) => t.includes('Thieves took')), 'lose: the robbed ending');
  must(s.gold === 20, 'lose: half of 40 gp taken (' + s.gold + ')');
  must(!s.flags.includes('beaten-tw-bandit'), 'lose: the bandit is still there to face');
  must(g.errors.length === 0, 'lose: no page errors: ' + g.errors.join(' | '));
  await g.close();
}
console.log(ok ? 'PASS r135-bridge-toll' : 'FAIL r135-bridge-toll');
process.exit(ok ? 0 : 1);
