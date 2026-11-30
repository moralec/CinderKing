// step 359 (code: js/gearpage.js): the Gear page shows Rowan from his outfit sheet, not the old dungeon figure
import { run } from './lib.mjs';
import { newGame } from './hm.mjs';
run(359, { must: ['ui.menu'], also: [] }, async (t) => {
  await newGame(t);
  await t.START(300);
  t.must(await t.cursorTo(/^Gear\b/i, { max: 12 }), 'START: the cursor never reaches "Gear"');
  await t.A(400);
  const h = await t.ev(`(() => { const s = GearPage.t && GearPage.t.hero; return s ? { key: s.texture.key, frame: s.frame.name, scale: s.scale, want: 'ppl-rowan-' + Outfit.frame() } : null; })()`);
  t.must(h, 'the Gear page keeps its hero picture as GearPage.t.hero');
  t.must(h && h.key === h.want && String(h.frame) === '1' && h.scale === 1, `the Gear page shows Rowan as he looks now (${h && h.want}, frame 1, scale 1): it shows ${JSON.stringify(h)}`);
});
