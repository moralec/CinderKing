// step 283 (the pictures of what makes it): js/partypics.js - when a line is chosen, the foot shows the pictures of the gear behind it
// beside the details: Attack and Damage the weapon in hand; Armor Class the armor and the shield. One picture is drawn larger (1.5x,
// centre 26,168) and the text starts at x 44; two are stacked (1.15x, centres 22,160 and 22,179) and the text starts at x 36; no picture
// (an ability, Speed, bare hands, no line chosen): the text at x 12. No picture overlaps a word, and nothing leaves the sheet.
import { run } from './lib.mjs';
import { gear, openSheet, clean, near, PAPER } from './sheet.mjs';
run(283, { must: ['ui.menu.pages'], also: ['ui.items.worn', 'ui.items.list'] }, async (t) => {
  t.newTag('partypics', 'partypick');
  await t.play(); await t.ev('window.__game.actions.setEncounters(false)');
  const pics = () => t.ev(`T.sprites().filter(s => s.scene === 'UI' && s.depth >= 12 && s.cy >= 148)`);
  const icon = (id) => t.ev(`(() => { const p = Sprites.item(${JSON.stringify(id)}) || Menu.picture(DB.thing[${JSON.stringify(id)}].name); return p && { key: p.key, frame: String(p.frame) }; })()`);
  const foot = async () => (await t.texts()).find((x) => x.y >= 150 && x.y < 188);
  const look = async (where, ids, x) => {
    const p = await pics(), f = await foot();
    t.must(p.length === ids.length, `${where}: ${p.length} picture(s) drawn in the foot (below row 148); wanted ${ids.length} (${ids.join(', ') || 'none'})`);
    for (let j = 0; j < ids.length; j++) {
      const w = await icon(ids[j]), s = p.find((q) => q.key === w.key && String(q.frame) === w.frame);
      t.must(s, `${where}: the picture of ${ids[j]} (${w.key} ${w.frame}) is not drawn in the foot (drawn: ${JSON.stringify(p.map((q) => q.key + ' ' + q.frame))})`);
      const [cx, cy, sc] = ids.length === 1 ? [26, 168, 1.5] : [22, j ? 179 : 160, 1.15];
      t.must(Math.abs(s.cx - cx) <= 1 && Math.abs(s.cy - cy) <= 1 && Math.abs(s.scale - sc) < 0.02, `${where}: the picture of ${ids[j]} is at ${s.cx},${s.cy} scale ${s.scale}; the sheet puts it at ${cx},${cy} scale ${sc}`);
      t.must(s.x + s.w <= f.x, `${where}: the picture of ${ids[j]} (to x ${s.x + s.w}) runs into the text (from x ${f.x})`);
      t.must(await t.share([Math.round(cx - 6), Math.round(cy - 6), 12, 12], (q) => !near(q, PAPER)) > 0.15, `${where}: the picture of ${ids[j]} cannot be seen at ${cx},${cy}`);
    }
    t.must(f && Math.abs(f.x - x) <= 1 && Math.abs(f.y - 153) <= 1, `${where}: the foot's text starts at ${f && f.x},${f && f.y}; wanted ${x},153`);
    t.must(f.rows.length <= 3 && f.x + f.w <= 244, `${where}: the foot's text takes ${f.rows.length} rows and ends at x ${f.x + f.w}: wrap it at ${244 - x} px (setWordWrapWidth(244 - x))`);
    await clean(t, where);
  };
  await gear(t, { weapon: 'rapier', armor: 'leather-armor', shield: 'shield' });
  await openSheet(t);
  await look('no line chosen', [], 12);
  await t.A(200); await look('STR chosen', [], 12);
  await t.arrow('right'); await look('Attack chosen (rapier)', ['rapier'], 44);
  await t.arrow('down'); await look('Damage chosen (rapier)', ['rapier'], 44);
  await t.arrow('down'); await look('Armor Class chosen (leather armor, shield)', ['leather-armor', 'shield'], 36);
  await t.arrow('down'); await look('Speed chosen', [], 12);
  await t.B(200); await look('B: no line chosen again', [], 12);
  await t.START(200);
  // armor alone: one picture; bare hands: no picture for Attack
  await gear(t, { armor: 'chain-mail' });
  await openSheet(t); await t.A(200); await t.arrow('right');
  await look('Attack chosen, bare hands', [], 12);
  await t.arrow('down'); await t.arrow('down'); await look('Armor Class chosen (chain mail alone)', ['chain-mail'], 44);
  // the sheet closed: no picture left on the map
  await t.START(200);
  t.must((await pics()).length === 0 || !(await t.ev('PartySheet.box.visible')), 'START: the pictures go with the sheet');
  t.must((await t.ev(`T.sprites().filter(s => s.scene === 'UI' && s.depth >= 12 && s.cy >= 148 && s.cx < 40)`)).length === 0, 'after START no picture of the sheet is still drawn');
});
