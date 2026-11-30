# Step 281: what makes a line

Feature: **party sheet** (a new file, about 50 lines)

**The change** (card CK-59: "A on a line shows its details ... in the D&D voice (CK-83)"). This step writes the sentence of each line;
step 282 shows it. `PartySheet.why(key)` returns, for each key of `PartySheet.KEYS`, word for word:

| key | Rowan empty-handed | with rapier, leather armor, shield |
|---|---|---|
| str | `Strength 16 (+3). Melee attack and damage rolls, Athletics, carrying.` | the same |
| dex | `Dexterity 14 (+2). Armor Class, ranged and finesse attacks, Stealth.` | |
| con | `Constitution 15 (+2). Hit points at every level.` | |
| int | `Intelligence 9 (-1). Arcana, History, Investigation.` | |
| wis | `Wisdom 13 (+1). Perception, Survival, Insight.` | |
| cha | `Charisma 11 (+0). Persuasion, Deception, Intimidation.` | |
| attack | `Attack +5: unarmed strike, Strength modifier +3, proficiency bonus +2.` | `Attack +5: Strength modifier +3, proficiency bonus +2.` |
| damage | `Damage 4: unarmed strike 1, Strength modifier +3.` | `Damage 1d8+3: rapier 1d8, Strength modifier +3.` |
| ac | `Armor Class 12: unarmored 10, Dexterity +2.` | `Armor Class 15: leather armor 11, Dexterity +2, shield +2.` |
| speed | `Speed 30 ft: how far you can move on your turn.` | |

More: a shortbow (ranged) is `Dexterity modifier +2`; a finesse weapon takes Dexterity only when its modifier is higher (Rowan's
Strength wins); a magic weapon adds `magic +1` to both and is named by its base (`longsword 1d8`); a worn magic thing with `ac_bonus`
(ring, cloak) is named in lower case (`cloak of protection +1`); armor counts its own magic (`elven chain 14`). The parts always add up
to the sheet's number. **Every sentence fits 3 rows of 25 letters** (`Fit.rows(s, 25).length <= 3`): when the Armor Class sentence does
not, the magic things are named by their slot instead (`Armor Class 18: half plate armor 15, Dexterity +2, ring +1.`).

**Files.** `js/partywhy.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/partysheet.js`).

**Do.** `js/partywhy.js`, exactly this shape:

```
PartySheet.ABILITY = {
  str: ['Strength', 'Melee attack and damage rolls, Athletics, carrying.'],
  dex: ['Dexterity', 'Armor Class, ranged and finesse attacks, Stealth.'],
  con: ['Constitution', 'Hit points at every level.'],
  int: ['Intelligence', 'Arcana, History, Investigation.'],
  wis: ['Wisdom', 'Perception, Survival, Insight.'],
  cha: ['Charisma', 'Persuasion, Deception, Intimidation.']
};

PartySheet.why = function (k) {
  const h = G.hero, s = Hero.stats(), sign = PartySheet.sign;
  const low = it => it.name.toLowerCase();
  if (PartySheet.ABILITY[k]) {
    const a = PartySheet.ABILITY[k];
    return a[0] + ' ' + s[k] + ' (' + sign(mod(s[k])) + '). ' + a[1];
  }
  if (k === 'speed') return 'Speed ' + PartySheet.speed() + ' ft: how far you can move on your turn.';
  const w = Hero.full(h.equipment.weapon);
  if (k === 'attack' || k === 'damage') {
    const props = (w && w.properties) || [], cat = (w && w.category) || '';
    let word = 'Strength', m = mod(s.str);
    if (props.includes('finesse') && mod(s.dex) > mod(s.str)) { word = 'Dexterity'; m = mod(s.dex); }
    else if (!props.includes('finesse') && cat.includes('ranged')) { word = 'Dexterity'; m = mod(s.dex); }
    const parts = [word + ' modifier ' + sign(m)];
    if (k === 'attack') {
      parts.push('proficiency bonus ' + sign(DB.rules.proficiency_bonus[h.level - 1] || 2));
      const magic = Hero.bonus('attack_bonus');
      if (magic) parts.push('magic ' + sign(magic));
      if (!w) parts.unshift('unarmed strike');
      return 'Attack ' + sign(h.attack.bonus) + ': ' + parts.join(', ') + '.';
    }
    const magic = Hero.bonus('damage_bonus');
    if (magic) parts.push('magic ' + sign(magic));
    const name = w ? (w.base && DB.item[w.base] ? DB.item[w.base].name : w.name).toLowerCase() : 'unarmed strike';
    parts.unshift(name + ' ' + ((w && w.damage) || '1'));
    return 'Damage ' + h.attack.damage + ': ' + parts.join(', ') + '.';
  }
  if (k === 'ac') {
    const make = (short) => {
      const parts = [], arm = Hero.full(h.equipment.armor), dex = mod(s.dex);
      if (arm && arm.ac) {
        parts.push(low(arm) + ' ' + (arm.ac.base + ((arm.effect && arm.effect.ac_bonus) || 0)));
        if (arm.ac.dex_bonus) parts.push('Dexterity ' + sign(arm.ac.max_dex != null ? Math.min(dex, arm.ac.max_dex) : dex));
      } else parts.push('unarmored 10', 'Dexterity ' + sign(dex));
      const sh = Hero.full(h.equipment.shield);
      if (sh) parts.push(low(sh) + ' ' + sign((sh.ac_bonus || 0) + ((sh.effect && sh.effect.ac_bonus) || 0)));
      for (const slot of Object.keys(h.equipment)) {
        if (slot === 'armor' || slot === 'shield') continue;
        const it = Hero.full(h.equipment[slot]);
        if (it && it.effect && it.effect.ac_bonus) parts.push((short ? slot : low(it)) + ' ' + sign(it.effect.ac_bonus));
      }
      return 'Armor Class ' + h.ac + ': ' + parts.join(', ') + '.';
    };
    const long = make(false);
    return Fit.rows(long, 25).length <= 3 ? long : make(true);
  }
  return '';
};
```

**Contract.** `PartySheet.why(k)` for the ten keys, as in the table; the sheet itself is unchanged (`A: details    B: back`).

**Traps.**
1. Read the numbers the game already made (`G.hero.ac`, `G.hero.attack`): never compute an Armor Class of your own for the first words.
2. `Hero.full(id)` gives a magic item its base's `ac`, `damage`, `properties`, `category`.
3. The shield counts its `ac_bonus` (and its own magic); skip `armor` and `shield` in the loop over the other slots.
4. American "armor", "Armor Class" (the SRD's words). Nothing about keys or pages in the sentences.

**Acceptance test.** `node plans/ck59-party-page/tests/chunk-281.mjs` (about 3 min): the ten sentences for five sets of gear, that the
parts add up, the 3-row fit; then the suite's `ui.menu.pages`, `ui.items.worn` and the core.
