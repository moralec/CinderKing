// step 280 (the Party sheet): js/partysheet.js - A on Party opens Rowan's sheet over the whole screen: his picture, name and class,
// level and gold, XP and HP bars; ABILITY SCORES with modifiers on the left; ATTACK (Attack, Damage) and DEFENSE (Armor Class, Speed)
// on the right; "A: details    B: back" at the foot. Every line the same size, no status bar, no menu under it. B goes back to the
// menu, START closes everything.
import { run } from './lib.mjs';
import { gear, openSheet, clean, placed, textAt, hero, near, PAPER, strip } from './sheet.mjs';
run(280, { must: ['ui.menu.pages', 'ui.items.worn'], also: ['ui.status.values', 'ui.status.zone', 'ui.items.list'] }, async (t) => {
  t.newTag('partysheet', 'gearpage');
  const W = t.json(), zone = W.zones.find((z) => z.id === W.meta.start.zone).name;
  const sign = (n) => (n >= 0 ? '+' : '') + n, mod = (s) => Math.floor((s - 10) / 2);
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  const look = async (where) => {
    const h = await hero(t), lines = (await t.lines()).map(strip);
    const want = [`${h.name}, ${h.cls}`, `Level ${h.level}`, `${h.gold} gp`, 'XP', `${h.xp}/${h.next}`, 'HP', `${h.hp}/${h.max}`, 'ABILITY SCORES', 'ATTACK', 'DEFENSE',
      ...['str', 'dex', 'con', 'int', 'wis', 'cha'].map((k) => `${k.toUpperCase()} ${String(h.stats[k]).padStart(2)} ${sign(mod(h.stats[k]))}`),
      `Attack ${sign(h.bonus)}`, `Damage ${h.dmg}`, `Armor Class ${h.ac}`, 'Speed 30 ft', 'A: details    B: back'];
    const miss = want.filter((w) => !lines.includes(w));
    t.must(!miss.length, `${where}: the sheet does not show ${JSON.stringify(miss)} (it shows ${JSON.stringify(lines.slice(0, 26))})`);
    t.must(!lines.some((l) => /^(Party|Gear|Items|Quest|Map|Credits|Save|Load|Close)$/.test(l)), `${where}: the Start menu's entries are still drawn over the sheet (hide Menu.box while the sheet is on)`);
    t.must(!lines.includes('START: menu') && !lines.includes(zone), `${where}: the status bar is drawn under the sheet (wrap Hud.on: old() && !PartySheet.on)`);
    t.must((await t.ev('T.marked()')).length === 0, `${where}: a line carries the cursor '>' before any line is chosen`);
    await placed(t, `${h.name}, ${h.cls}`, 52, 12, where); await placed(t, `Level ${h.level}`, 52, 24, where); await placed(t, 'XP', 52, 38, where); await placed(t, 'HP', 52, 50, where);
    await placed(t, `${h.xp}/${h.next}`, 160, 38, where); await placed(t, `${h.hp}/${h.max}`, 160, 50, where);
    const g = await textAt(t, `${h.gold} gp`); t.must(g && Math.abs(g.x + g.w - 212) <= 2 && Math.abs(g.y - 24) <= 2, `${where}: the gold "${h.gold} gp" ends at x 212 on row 24 (it is at ${g && g.x},${g && g.y}, ${g && g.w} wide)`);
    await placed(t, 'ABILITY SCORES', 12, 74, where); await placed(t, 'ATTACK', 132, 74, where); await placed(t, 'DEFENSE', 132, 112, where);
    const s = await placed(t, `STR ${String(h.stats.str).padStart(2)} ${sign(mod(h.stats.str))}`, 4, 86, where);
    t.must(s.rows[0].startsWith(' '), `${where}: the line "${s.rows[0]}" starts with a space (the cursor's place), drawn at x 4`);
    await placed(t, `CHA ${String(h.stats.cha).padStart(2)} ${sign(mod(h.stats.cha))}`, 4, 136, where);
    await placed(t, `Attack ${sign(h.bonus)}`, 124, 86, where); await placed(t, `Damage ${h.dmg}`, 124, 96, where);
    await placed(t, `Armor Class ${h.ac}`, 124, 124, where); await placed(t, 'Speed 30 ft', 124, 134, where);
    await placed(t, 'A: details    B: back', 12, 153, where);
    await clean(t, where);
    // what the eye sees: the picture, the bars, the paper over the whole screen
    t.must(await t.share([12, 12, 32, 32], (q) => !near(q, PAPER)) > 0.12, `${where}: no picture of ${h.name} is drawn at 12..44 x 12..44 (top left)`);
    const hpCol = h.hp / h.max <= 0.3 ? [0xc8, 0x48, 0x30] : [0x58, 0xa0, 0x48], hpFill = Math.round(76 * h.hp / h.max);
    if (hpFill > 6) t.must(await t.share([77, 51, hpFill - 4, 6], (q) => near(q, hpCol)) > 0.8, `${where}: the HP bar (76..152 x 50..58) is not filled ${h.hp / h.max <= 0.3 ? 'red' : 'green'} to ${h.hp}/${h.max}`);
    t.must(await t.share([200, 150, 48, 34], (q) => near(q, PAPER)) > 0.7 && await t.share([180, 90, 60, 10], (q) => near(q, PAPER)) > 0.4, `${where}: the sheet's paper does not cover the screen down to row 188 (the status bar or the map shows through)`);
  };
  // the start: empty-handed
  await openSheet(t);
  t.must(await t.ev('typeof PartySheet === "object" && PartySheet.on === true'), 'A on Party does not open the sheet (PartySheet.on is not true)');
  await look('empty-handed, level 1');
  // B: back to the menu (the cursor still on Party); B again: the map
  await t.B(200);
  t.must(!(await t.ev('PartySheet.on')) && (await t.state()).menu && (await t.ev('T.marked()')).includes('Party'), `B on the sheet: back to the Start menu with the cursor on Party (marked ${JSON.stringify(await t.ev('T.marked()'))})`);
  t.must(!(await t.lines()).includes('ABILITY SCORES'), 'after B the sheet is gone');
  await t.B(200); t.must(!(await t.state()).menu, 'B on the menu closes it');
  // armed, richer, higher, hurt
  await gear(t, { weapon: 'rapier', armor: 'leather-armor', shield: 'shield' });
  await t.ev('window.__game.actions.grantXp(2700)'); await t.readAll();
  await t.ev('(() => { G.gold = 1234; G.hero.hp = Math.max(1, Math.floor(G.hero.maxHp * 0.25)); return 1; })()');
  await openSheet(t);
  await look('with rapier, leather armor and shield, level 4, 1234 gp, hurt');
  // START: everything closes
  await t.START(200);
  t.must(!(await t.ev('PartySheet.on')) && !(await t.state()).menu && !(await t.lines()).includes('ABILITY SCORES'), 'START on the sheet closes the sheet and the menu');
  // the Gear page still opens as before
  await t.menu('Gear'); await t.A(250);
  t.must((await t.lines()).includes('GEAR') && !(await t.lines()).includes('ABILITY SCORES'), 'the Gear page still opens (and the sheet stays shut)');
});
