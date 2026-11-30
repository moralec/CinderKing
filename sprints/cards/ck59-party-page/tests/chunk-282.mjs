// step 282 (choose a line): js/partypick.js - on the Party sheet, A (or an arrow) puts the cursor '>' on STR and the foot shows what makes
// that line (PartySheet.why); up and down move in a column, left and right change column; the foot follows the cursor. B takes the cursor
// away (the foot says "A: details    B: back" again); B again goes back to the menu.
import { run } from './lib.mjs';
import { gear, openSheet, clean, placed } from './sheet.mjs';
run(282, { must: ['ui.menu.pages'], also: ['ui.items.worn', 'ui.status.values'] }, async (t) => {
  t.newTag('partypick', 'partywhy');
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  await gear(t, { weapon: 'rapier', armor: 'leather-armor', shield: 'shield' });
  await openSheet(t);
  const why = (k) => t.ev(`PartySheet.why(${JSON.stringify(k)})`);
  const marked = async () => (await t.ev('T.marked()')).map((l) => l.trim());
  const foot = async () => { const a = (await t.texts()).filter((x) => x.y >= 150 && x.y < 188); return a.map((x) => x.rows.map((r) => r.trim()).join(' ')).join(' ').trim(); };
  t.must((await marked()).length === 0 && (await foot()) === 'A: details    B: back', `the sheet opens with no cursor and the foot "A: details    B: back" (marked ${JSON.stringify(await marked())}, foot ${JSON.stringify(await foot())})`);
  // A: the cursor on STR, its details at the foot
  await t.A(200);
  const want = async (row, k, where) => {
    const m = await marked();
    t.must(m.length === 1 && m[0] === row, `${where}: the cursor '>' is on ${JSON.stringify(m)}; wanted only "${row}"`);
    const w = await why(k), f = await foot();
    t.must(f === w, `${where}: the foot shows ${JSON.stringify(f)}; wanted the details of the line, PartySheet.why('${k}') = ${JSON.stringify(w)}`);
    t.must(!f.includes('A: details'), `${where}: the hint is still drawn with the details`);
    await clean(t, where);
  };
  await want('STR 16 +3', 'str', 'A on the sheet');
  await placed(t, 'STR 16 +3', 4, 86, 'the cursor stays in the line: ">STR 16 +3" at x 4');
  // down, down: CON; up x3: CHA (it wraps)
  await t.arrow('down'); await t.arrow('down'); await want('CON 15 +2', 'con', 'down, down');
  await t.arrow('up'); await t.arrow('up'); await t.arrow('up'); await want('CHA 11 +0', 'cha', 'up x3 from CON (wraps to the bottom)');
  // right from CHA (the 6th line): Speed (the right column has 4 lines); up, up, up: Armor Class, Damage, Attack; up again wraps to Speed
  await t.arrow('right'); await want('Speed 30 ft', 'speed', 'right from CHA');
  await t.arrow('up'); await want('Armor Class 15', 'ac', 'up from Speed');
  await t.arrow('up'); await want('Damage 1d8+3', 'damage', 'up from Armor Class');
  await t.arrow('up'); await want('Attack +5', 'attack', 'up from Damage');
  await t.arrow('up'); await want('Speed 30 ft', 'speed', 'up from Attack (wraps to the bottom)');
  await t.arrow('left'); await want('INT  9 -1', 'int', 'left from Speed (the 4th line of the right column) to INT (the 4th on the left)');
  await t.arrow('left'); await want('Speed 30 ft', 'speed', 'left from INT (left and right both change column)');
  // B: the cursor goes, the hint is back; B: the menu
  await t.B(200);
  t.must((await marked()).length === 0 && (await foot()) === 'A: details    B: back' && (await t.ev('PartySheet.on')), `B with a line chosen takes the cursor away and shows the hint again, the sheet stays (marked ${JSON.stringify(await marked())}, foot ${JSON.stringify(await foot())})`);
  await t.arrow('down'); await want('STR 16 +3', 'str', 'an arrow with no line chosen puts the cursor on STR');
  await t.B(200); await t.B(200);
  t.must(!(await t.ev('PartySheet.on')) && (await t.state()).menu && (await marked()).includes('Party'), 'B, B: the cursor away, then back to the Start menu');
  // the sheet opens fresh: no cursor
  await t.A(250);
  t.must((await marked()).length === 0 && (await t.ev('PartySheet.on')), 'A on Party again: the sheet opens with no cursor');
  await t.START(200);
  t.must(!(await t.state()).menu && !(await t.ev('PartySheet.on')), 'START closes the sheet and the menu');
});
