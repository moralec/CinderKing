// Review 74 (engine audit C3, 13 Dec; the author: "Follow them"; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): weakness,
// resistance and immunity by the SRD. core/battle-rules.js strike() took no damage type and nothing read a monster's vulnerable,
// resist or immune. Now strike() takes the attacker's damage type and whether the weapon is magical, and applies x2, x0.5 (round
// down) and x0 (damageFactor); "bludgeoning, piercing, and slashing from nonmagical weapons" applies to those three types from a
// weapon that is not magic. derive() gives the weapon's damage type (unarmed: bludgeoning) and `magical` (a magic item); the arena
// carries the foe's traits and Rowan's type to every swing; the menu battle too.
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const R = await imp('core/battle-rules.js'), A = await imp('core/arena.js'), H = await imp('core/hero.js');
const { loadContent } = await imp('core/content.js'), { newState } = await imp('core/state.js'), { makeRng } = await imp('core/rng.js');
const inp = await imp('core/arena-input.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8')));
const mon = (id) => content.srd.monsters.monsters.find((m) => m.id === id);
const dead = mon('thornreach-dead'), shade = mon('ash-shade'), warden = mon('wight');   // C6b (14 Dec): the Gate-Warden is now the Animated Armor; the Wight keeps the silvered rule

// the factor, case by case
const f = R.damageFactor || (() => NaN);
must(typeof R.damageFactor === 'function', 'battle-rules exports damageFactor');
const cases = [
  [dead, 'bludgeoning', false, 2, 'thornreach-dead is vulnerable to bludgeoning'],
  [dead, 'piercing', false, 1, 'thornreach-dead takes piercing as it is'],
  [dead, 'poison', false, 0, 'thornreach-dead is immune to poison'],
  [shade, 'piercing', false, 0.5, 'the Ash Shade resists piercing from a nonmagical weapon'],
  [shade, 'piercing', true, 1, 'not from a magic one'],
  [shade, 'necrotic', false, 0, 'the Ash Shade is immune to necrotic'],
  [shade, 'radiant', false, 2, 'the Ash Shade is vulnerable to radiant'],
  [shade, 'fire', true, 0.5, 'the Ash Shade resists fire, magic or not'],
  [warden, 'slashing', false, 0.5, "the Wight resists slashing from a nonmagical weapon (not silvered)"],
  [mon('giant-rat'), 'slashing', false, 1, 'a giant rat has no traits'],
];
for (const [m, type, magical, want, what] of cases) { const got = f(m, type, magical); must(got === want, what + ' (x' + got + ', want x' + want + ')'); }

// strike() with fixed dice: d20 15, each damage roll 5 (the whole '1dN+k' asked of the dice at once)
const dice = { int: (n) => (n === 20 ? 14 : 0), roll: (d) => 5, next: () => 0.5 };
const hit = (atk, def) => R.strike(atk, def, dice).dmg;
must(hit({ bonus: 5, damage: '1d8+3', type: 'piercing', magical: false }, { ac: 12, ...shade }) === 2, 'a rapier hit of 5 on the Ash Shade does 2, halved and rounded down (' + hit({ bonus: 5, damage: '1d8+3', type: 'piercing', magical: false }, { ac: 12, ...shade }) + ')');
must(hit({ bonus: 5, damage: '1d6+3', type: 'bludgeoning', magical: false }, { ...dead }) === 10, 'a mace hit of 5 on thornreach-dead does 10 (' + hit({ bonus: 5, damage: '1d6+3', type: 'bludgeoning', magical: false }, { ...dead }) + ')');
must(hit({ bonus: 5, damage: '1d6+3' }, { ...dead }) === 5, 'an attack with no type is as before (' + hit({ bonus: 5, damage: '1d6+3' }, { ...dead }) + ')');

// derive: the weapon's type, magic or not
const st = newState(content.game, content.srd.rules), hero = st.hero, rules = content.srd.rules;
const dOf = (worn) => H.derive({ ...hero, worn }, content.items, rules);
must(dOf({}).damageType === 'bludgeoning', 'bare hands are bludgeoning (' + dOf({}).damageType + ')');
must(dOf({ weapon: 'rapier' }).damageType === 'piercing' && dOf({ weapon: 'rapier' }).magical === false, 'the rapier is piercing, not magic');
must(dOf({ weapon: 'mace' }).damageType === 'bludgeoning', 'the mace is bludgeoning');
must(dOf({ weapon: 'longsword-plus-1' }).damageType === 'slashing' && dOf({ weapon: 'longsword-plus-1' }).magical === true, 'a Longsword +1 is slashing and magic');

// the arena: a mace swing on thornreach-dead doubles
const d = dOf({ weapon: 'mace' });
const { input } = inp.arenaInput(content, { foeId: dead.id, foe: dead, hero: { hp: d.maxHp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage, damageType: d.damageType, magical: d.magical }, dice: makeRng(3) }, { ...hero, worn: { weapon: 'mace' } });
input.dice = { ...dice };
const a = A.newArena(input), h = a.hero, fo = a.foe;
fo.state = 'approach'; fo.round = 9999; fo.x = h.x + h.moves.reach - 2; fo.y = h.y;
const ev = [...A.step(a, { a: true })];
for (let i = 0; i < 60 && !ev.some((e) => e.kind === 'roll'); i++) { fo.x = h.x + h.moves.reach - 2; fo.y = h.y; ev.push(...A.step(a, {})); }
const r = ev.find((e) => e.kind === 'roll');
const plain = 5;
must(r && r.dmg === plain * 2, 'in the arena a mace hit on thornreach-dead does double (' + (r && r.dmg) + ', want ' + plain * 2 + ')');
console.log(ok ? 'PASS r74-damage-types' : 'FAIL r74-damage-types');
process.exit(ok ? 0 : 1);
