// step 262 (the menu over the map): js/menulook.js - START opens a narrow list at the right (the panel 172,4 80x112) and the map
// stays in view at its left (no page beside the list: no character sheet, no item icons, no zone grid); the bottom box (4,146
// 248x42) takes the status bar's place and says what the entry under the cursor is, in the D&D voice (card CK-83); the status bar
// is back when the menu closes, and while the Items or Gear page is open.
import { run } from './lib.mjs';
const LINE = {
  Party: 'Your character sheet.',
  Gear: 'Your equipment: armor, shield, weapons, rings.',
  Items: 'Your pack: potions, scrolls and other things you carry.',
  Quest: 'Your quest journal.',
  Map: 'A map of Aldermoor, as far as you have travelled.',
  Save: 'Make camp and record your journey.',
  Exit: 'Close your pack and go on.'
};
const near = (a, b, d = 30) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < d;
const CREAM = [0xf8, 0xf8, 0xe8];
run(262, { must: ['ui.menu.pages', 'ui.items.list', 'ui.status.values'], also: ['ui.layout.quest', 'ui.items.hint', 'ui.status.zone', 'ui.title.new'] }, async (t) => {
  t.newTag('menulook', 'startmenu');
  await t.play();
  t.must((await t.lines()).some((l) => /\d+\s*gp\b/.test(l)), 'set-up: the status bar shows the gold on the map');
  const land = (await t.ev('DB.world.meta.land'));
  for (const [o, want0] of Object.entries(LINE)) {
    const want = want0.replace('Aldermoor', land);
    await t.menu(o);
    const tx = await t.texts(), all = tx.map((x) => x.text.replace(/\s+/g, ' ').trim());
    const where = `cursor on ${o}`;
    // the list at the right, inside its panel
    const list = tx.find((x) => /(^|\n)\s*>?\s*Party\n/.test(x.text));
    t.must(list && list.x >= 172 && list.x + list.w <= 252 && list.y >= 4 && list.y + list.h <= 116, `${where}: the list is drawn inside the narrow panel at the right (172..252, 4..116); it is at ${list ? `${list.x},${list.y} ${list.w}x${list.h}` : 'nowhere'}`);
    // nothing else above the bottom box: the map stays in view at the left
    const left = tx.filter((x) => x !== list && x.scene === 'UI' && x.y < 140);
    t.must(!left.length, `${where}: texts are drawn beside the list (${left.map((x) => JSON.stringify(x.text.slice(0, 20))).join(', ')}): the page of the entry is not drawn while the cursor is in the list (Menu.body, Menu.face hidden)`);
    t.must(await t.share([12, 12, 150, 120], (q) => near(q, CREAM)) < 0.25, `${where}: the left of the screen is covered by a cream box: only the list's panel is drawn (clear Menu.box.list[0] and draw panel(g, 172, 4, 80, 112))`);
    t.must(await t.share([16, 30, 136, 70], (q) => near(q, [0x20, 0x30, 0x20], 10)) < 0.3, `${where}: the zone grid of the Map page is drawn beside the list (Menu.grid hidden while the cursor is in the list)`);
    t.must((await t.ev('T.sprites()')).filter((s) => s.scene === 'UI' && s.x < 168 && s.y < 140 && s.w >= 16 && s.h >= 16 && s.key === 'dun').length === 0, `${where}: a picture (the hero's face, an item icon) is drawn beside the list`);
    // the bottom box: the entry's line, and nothing of the status bar
    const foot = tx.filter((x) => x.scene === 'UI' && x.y >= 144);
    const said = foot.map((x) => x.text.replace(/\s+/g, ' ').trim()).join(' ');
    t.must(said === want, `${where}: the bottom box says ${JSON.stringify(said)}, wanted ${JSON.stringify(want)} (and nothing else: the status bar is not drawn while the list is up)`);
    t.must(foot.every((x) => x.x >= 8 && x.x + x.w <= 248 && x.y >= 148 && x.y + x.h <= 186), `${where}: the bottom box's text runs outside the box 4..252, 146..188: ${JSON.stringify(foot.map((x) => [x.x, x.y, x.w, x.h]))}`);
    t.must(await t.share([8, 150, 240, 34], (q) => near(q, CREAM)) > 0.6, `${where}: no cream bottom box is drawn at 4,146 248x42`);
    t.must(!all.some((s) => /\d+\s*gp\b|START:\s*menu/.test(s)), `${where}: the status bar is still drawn under the menu (wrap Hud.on: not while Menu.box is visible)`);
    const r = await t.ev('({ over: T.overlaps(), off: T.offscreen(), spill: T.spills() })');
    t.must(!r.over.length && !r.off.length && !r.spill.length, `${where}: ${[...r.over, ...r.off, ...r.spill].slice(0, 3).join(' | ')}`);
  }
  // the Items page still opens on A and shows the status bar as before; B, B: the map and its status bar
  await t.ev('(() => { window.__game.actions.addItem("dagger"); return 1; })()');   // a new hero carries nothing: the list needs a row
  await t.menu('Items'); await t.A(200);
  t.must((await t.ev('T.marked()')).length > 0 && !(await t.lines()).some((l) => l === LINE.Items), 'A on Items opens the Items list (a cursor on a row), and the bottom box is gone with the list');
  await t.B(200); await t.B(200);
  const st = await t.state(), ls = await t.lines();
  t.must(!st.menu && ls.some((l) => /\d+\s*gp\b/.test(l)) && !ls.some((l) => Object.values(LINE).includes(l)), `B, B: back on the map with the status bar drawn again (it shows ${JSON.stringify(ls)})`);
});
