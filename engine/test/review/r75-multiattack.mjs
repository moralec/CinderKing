// Review 75 (engine audit C4, 13 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"; the D&D rules: "Follow them"): multiattack
// and the right attack. The arena and the menu battle used a foe's attacks[0] once a round: the Gate-Warden (the Wight, CR 3)
// answered with Life Drain alone, the Gravecaller (a Cult Fanatic) with one hammer, a thornreach-dead could have drawn its bow in
// melee. Now core/battle-rules.js turnAttacks(monster, isRanged) reads the SRD's multiattack line and gives the attacks of one turn
// (melee ones; "X in place of one Y attack"), else the first melee attack; each is its own roll (in the arena its own hold, so the
// dice tray shows each). Life Drain's lowering of the maximum HP has no place in the engine: its damage only.
// The Wight's Longsword (SRD 5.1: +4, 1d8+2 slashing) was missing from srd/monsters.json (wight and its copy gate-warden): restored.
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const R = await imp('core/battle-rules.js'), A = await imp('core/arena.js'), inp = await imp('core/arena-input.js');
const { loadContent } = await imp('core/content.js'), { newState } = await imp('core/state.js'), { derive } = await imp('core/hero.js');
const { makeRng } = await imp('core/rng.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8')));
const mon = (id) => content.srd.monsters.monsters.find((m) => m.id === id);
const ranged = (name) => { const it = content.items[String(name).toLowerCase().replace(/\s+/g, '-')]; return !!(it && /ranged/.test(it.category || '')); };

for (const id of ['wight']) {   // C6b (14 Dec): the Gate-Warden is now the Animated Armor (two slams)
  const ls = (mon(id).attacks || []).find((x) => x.name === 'Longsword');
  must(ls && ls.bonus === 4 && ls.damage === '1d8+2' && ls.type === 'slashing', id + ' has the SRD Longsword (+4, 1d8+2 slashing)');
}
must(typeof R.turnAttacks === 'function', 'battle-rules exports turnAttacks');
const names = (id) => (typeof R.turnAttacks === 'function' ? R.turnAttacks(mon(id), ranged) : []).map((x) => x.name).join(' + ');
const want = { 'gate-warden': 'Slam + Slam', wight: 'Life Drain + Longsword', gravecaller: 'Bell-hammer + Bell-hammer',
  'thornreach-dead': 'Shortsword', wolf: 'Bite', 'cult-fanatic': 'Dagger + Dagger',
  // C6 (13 Dec): the lists "one with its X and one with its Y", plural names, "one attack with its X", the first choice it can make
  gargoyle: 'Bite + Claws', harpy: 'Claws + Club', 'bandit-captain': 'Scimitar + Scimitar + Dagger', troll: 'Bite + Claw + Claw',
  manticore: 'Bite + Claw + Claw', werewolf: 'Bite + Claws', mummy: 'Rotting Fist', 'giant-scorpion': 'Claw + Claw + Sting' };
for (const [id, w] of Object.entries(want)) must(names(id) === w, id + ': one turn is ' + w + ' (' + names(id) + ')');

// the arena: the Gate-Warden's strike makes two rolls, each with its own hold
const hero = newState(content.game, content.srd.rules).hero, d = derive(hero, content.items, content.srd.rules);
const gw = mon('gate-warden');
const { input } = inp.arenaInput(content, { foeId: gw.id, foe: gw, hero: { hp: 500, maxHp: 500, ac: d.ac, attack: d.attack, damage: d.damage }, dice: makeRng(11), boss: true }, hero);
const a = A.newArena(input);
const rolls = [];
for (let i = 0; i < 60 * 40 && rolls.length < 4 && !a.over; i++) {
  for (const e of A.step(a, {})) if (e.kind === 'roll' && e.by === 'foe') rolls.push({ i, attack: e.attack });
}
must(rolls.length >= 2, 'the Gate-Warden rolls in the arena (' + rolls.length + ')');
must(rolls.length >= 2 && rolls[1].i - rolls[0].i >= input.hold - 1 && rolls[1].i - rolls[0].i <= (input.hold || 19) + (input.settle || 0) + 2,
  'its second attack rolls right after the first one\'s hold (' + (rolls[1] && rolls[1].i - rolls[0].i) + ' steps)');
must(rolls.length >= 2 && rolls[0].attack === 'Slam' && rolls[1].attack === 'Slam', 'Slam, then Slam (the Animated Armor, C6b) (' + rolls.map((r) => r.attack).join(', ') + ')');

// the menu battle: the Gravecaller answers with two hammers a round
const fight = R.newFight({ hp: 500, maxHp: 500, ac: d.ac, attack: d.attack, damage: d.damage }, mon('gravecaller'), makeRng(5), { turn: typeof R.turnAttacks === 'function' ? R.turnAttacks(mon('gravecaller'), ranged) : undefined });
const ev = R.act(fight, { type: 'attack' });
const foeEv = ev.filter((e) => /^foe_/.test(e.kind));
must(fight.over !== null || foeEv.length === 2, 'the Gravecaller answers a round with two attacks in the menu battle (' + foeEv.length + ')');
console.log(ok ? 'PASS r75-multiattack' : 'FAIL r75-multiattack');
process.exit(ok ? 0 : 1);
