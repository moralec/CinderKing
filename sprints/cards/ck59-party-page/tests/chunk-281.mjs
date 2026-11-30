// step 281 (what makes a line): js/partywhy.js - PartySheet.why(key) says, in the rules' own words, what makes each line of the sheet:
// "Armor Class 15: leather armor 11, Dexterity +2, shield +2." "Attack +5: Strength modifier +3, proficiency bonus +2." Its parts add
// up to the number on the sheet, for every gear the hero can wear; every sentence fits three rows of 25 letters.
import { run } from './lib.mjs';
import { gear } from './sheet.mjs';
run(281, { also: ['ui.menu.pages', 'ui.items.worn'] }, async (t) => {
  t.newTag('partywhy', 'partysheet');
  const st = t.json().meta.start.hero.stats;
  t.must(st.str === 16 && st.dex === 14 && st.con === 15 && st.int === 9 && st.wis === 13 && st.cha === 11, `set-up: this test knows Rowan as STR 16 DEX 14 CON 15 INT 9 WIS 13 CHA 11 (the data says ${JSON.stringify(st)})`);
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  t.must(await t.ev('typeof PartySheet === "object" && typeof PartySheet.why === "function"'), 'PartySheet.why is not a function');
  const KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha', 'attack', 'damage', 'ac', 'speed'];
  const cases = [
    ['empty-handed', {}, {
      str: 'Strength 16 (+3). Melee attack and damage rolls, Athletics, carrying.',
      dex: 'Dexterity 14 (+2). Armor Class, ranged and finesse attacks, Stealth.',
      con: 'Constitution 15 (+2). Hit points at every level.',
      int: 'Intelligence 9 (-1). Arcana, History, Investigation.',
      wis: 'Wisdom 13 (+1). Perception, Survival, Insight.',
      cha: 'Charisma 11 (+0). Persuasion, Deception, Intimidation.',
      attack: 'Attack +5: unarmed strike, Strength modifier +3, proficiency bonus +2.',
      damage: 'Damage 4: unarmed strike 1, Strength modifier +3.',
      ac: 'Armor Class 12: unarmored 10, Dexterity +2.',
      speed: 'Speed 30 ft: how far you can move on your turn.' }],
    ['rapier, leather armor, shield', { weapon: 'rapier', armor: 'leather-armor', shield: 'shield' }, {
      attack: 'Attack +5: Strength modifier +3, proficiency bonus +2.',
      damage: 'Damage 1d8+3: rapier 1d8, Strength modifier +3.',
      ac: 'Armor Class 15: leather armor 11, Dexterity +2, shield +2.' }],
    ['shortbow, half plate, ring of protection (too long: the ring by its slot)', { weapon: 'shortbow', armor: 'half-plate-armor', ring: 'ring-of-protection' }, {
      attack: 'Attack +4: Dexterity modifier +2, proficiency bonus +2.',
      damage: 'Damage 1d6+2: shortbow 1d6, Dexterity modifier +2.',
      ac: 'Armor Class 18: half plate armor 15, Dexterity +2, ring +1.' }],
    ['longsword +1, chain mail, shield, belt of hill giant strength', { weapon: 'longsword-plus-1', armor: 'chain-mail', shield: 'shield', waist: 'belt-of-giant-strength-hill' }, {
      str: 'Strength 21 (+5). Melee attack and damage rolls, Athletics, carrying.',
      attack: 'Attack +8: Strength modifier +5, proficiency bonus +2, magic +1.',
      damage: 'Damage 1d8+6: longsword 1d8, Strength modifier +5, magic +1.',
      ac: 'Armor Class 18: chain mail 16, shield +2.' }],
    ['dagger, elven chain, cloak of protection', { weapon: 'dagger', armor: 'elven-chain', cloak: 'cloak-of-protection' }, {
      attack: 'Attack +5: Strength modifier +3, proficiency bonus +2.',
      damage: 'Damage 1d4+3: dagger 1d4, Strength modifier +3.',
      ac: 'Armor Class 17: elven chain 14, Dexterity +2, cloak of protection +1.' }],
  ];
  for (const [what, eq, want] of cases) {
    await gear(t, eq);
    const got = await t.ev(`(() => { const o = {}; for (const k of ${JSON.stringify(KEYS)}) o[k] = PartySheet.why(k); o.rows = ${JSON.stringify(KEYS)}.map(k => Fit.rows(o[k], 25).length); o.ac_n = G.hero.ac; o.bonus = G.hero.attack.bonus; o.dmg = G.hero.attack.damage; return o; })()`);
    for (const k of Object.keys(want)) t.must(got[k] === want[k], `${what}: PartySheet.why('${k}') says ${JSON.stringify(got[k])}; wanted ${JSON.stringify(want[k])}`);
    t.must(got.ac.startsWith(`Armor Class ${got.ac_n}:`) && got.attack.startsWith(`Attack +${got.bonus}:`) && got.damage.startsWith(`Damage ${got.dmg}:`), `${what}: the sentences start with the sheet's own numbers (AC ${got.ac_n}, attack +${got.bonus}, damage ${got.dmg}): ${JSON.stringify([got.ac, got.attack, got.damage])}`);
    const parts = got.ac.slice(got.ac.indexOf(':') + 1).match(/[+-]?\d+(?=[,.])/g).map(Number), sum = parts.reduce((a, b) => a + b, 0);
    t.must(sum === got.ac_n, `${what}: the parts of "${got.ac}" add up to ${sum}, not to Armor Class ${got.ac_n}`);
    const long = KEYS.filter((k, i) => got.rows[i] > 3 || !/\.$/.test(got[k]));
    t.must(!long.length, `${what}: ${long.map((k) => JSON.stringify(got[k])).join(', ')} take more than 3 rows of 25 letters or do not end with a full stop`);
  }
  // the sheet is untouched: its lines and its foot are the same as after step 280
  await gear(t, { weapon: 'rapier', armor: 'leather-armor', shield: 'shield' });
  await t.menu('Party'); await t.A(250);
  const lines = await t.lines();
  t.must(lines.includes('A: details    B: back') && lines.some((l) => l.trim() === 'Armor Class 15'), `the sheet after this step still reads "Armor Class 15" and "A: details    B: back" (${JSON.stringify(lines.slice(-6))})`);
});
