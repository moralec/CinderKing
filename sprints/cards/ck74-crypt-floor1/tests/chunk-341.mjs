// step 341 (code): js/crypt.js moves every crypt position - the Gravecaller stands in front of his throne (5,4), the vial in the chest of
// the east alcove (21,3); the Gravecaller fought there with the keys
import { run } from './lib.mjs';
import { newGame, go, at, walk, path_, press, quest, drawnAt, shown, TO_THRONE } from './crypt.mjs';
run(341, { must: ['data.placed'], also: ['data.reachable', 'ui.flee.boss', 'ui.defeat.home'] }, async (t) => {
  await newGame(t);
  const s = await t.ev(`(() => ({ missing: (typeof Crypt === 'object') ? Crypt.missing : null, L: ['boss', 'vial', 'cryptExit'].map(k => window.__game.landmarks[k]),
    step: (Tales.at['the-restless-crypt'] || [])[4], foe: Object.keys(MapFoes.at).filter(k => k.startsWith('crypt,')) }))()`);
  t.must(Array.isArray(s.missing) && !s.missing.length, `every crypt position has a new place (Crypt.missing: ${JSON.stringify(s.missing)})`);
  const want = [[5, 4], [21, 3], [11, 2]], names = ['the Gravecaller (landmarks.boss)', 'the vial (landmarks.vial)', 'the way out (landmarks.cryptExit)'];
  s.L.forEach((l, i) => t.must(l && l.map === 'crypt' && l.x === want[i][0] && l.y === want[i][1], `${names[i]} is on crypt ${want[i]} (it is on ${l ? l.map + ' ' + l.x + ',' + l.y : 'nothing'})`));
  t.must(s.step && s.step.map === 'crypt' && s.step.x === 5 && s.step.y === 4, `the quest step "Defeat the Gravecaller" is at crypt 5,4 (it is at ${JSON.stringify(s.step)})`);
  t.must(JSON.stringify(s.foe) === '["crypt,5,4"]', `the Gravecaller looks like himself where he stands now (MapFoes.at crypt keys: ${JSON.stringify(s.foe)}, wanted crypt,5,4)`);
  const sh = await shown(t);
  t.must(!sh.includes('8,3') && !sh.includes('14,7'), `nothing is drawn at the old room's places any more (crypt actors shown at: ${sh.join(' ')})`);
  // set-up: the gate already open (stage 4), the hero at the foot of the stair; then the keys
  await t.ev('Quest.set(4)'); await go(t, 'crypt', 11, 3);
  const pic = await t.ev(`Sprites.monster('cult-fanatic')`), d = await drawnAt(t, 5, 4);
  t.must(d.some((x) => x.key === pic.key && x.frame === pic.frame), `in front of the throne (crypt 5,4) the Gravecaller is drawn as himself (${pic.key} ${pic.frame}): drawn there ${JSON.stringify(d)}`);
  await path_(t, TO_THRONE);
  let w = await at(t); t.must(w === 'crypt 5,5', `from the stair down, left, up and left to the throne: crypt 5,5, below the Gravecaller (the hero is on ${w})`);
  await t.arrow('up', 120);
  let r = await press(t), q = await quest(t);
  t.must(r.fought, `A on the Gravecaller (crypt 5,4) started no fight; it said ${JSON.stringify(r.pages[0] || '')}`);
  t.must(q.stage === 5, `after the fight with the Gravecaller the quest is at stage 5 (it is at ${q.stage})`);
  t.must(await t.ev(`window.__game.inventory.includes("Gravecaller's Bell")`), "after the fight the bag holds the Gravecaller's Bell");
  t.must(!(await shown(t)).includes('5,4'), 'after the fight the Gravecaller is no longer drawn in front of his throne');
  // the vial in the east alcove's chest: through the rubble room, up into the alcove, A on the chest
  const n0 = await t.ev(`window.__game.inventory.filter(n => n === 'Healing Draught').length`);
  await path_(t, [['down', 1], ['right', 3], ['down', 1], ['right', 13], ['up', 3]]);
  w = await at(t); t.must(w === 'crypt 21,4', `from the throne through the rubble room and up into the east alcove: crypt 21,4 (the hero is on ${w})`);
  await t.arrow('up', 120);
  r = await press(t);
  const n1 = await t.ev(`window.__game.inventory.filter(n => n === 'Healing Draught').length`);
  t.must(n1 === n0 + 1, `A on the chest of the east alcove (crypt 21,3) gives the vial, a Healing Draught (${n0} -> ${n1}); it said ${JSON.stringify(r.pages[0] || '')}`);
});
