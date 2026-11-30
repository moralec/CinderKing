// step 405: js/partysheet.js: the character sheet with Rowan's portrait, even margins, the coin
import { run, newTag } from './lib.mjs';
import { hpBar } from './hud.mjs';
run(405, { also: ["ui.menu.pages"] }, async (t) => {
  await t.play(); await t.ev('T.shut()'); await t.START(400); await t.A(500);
  t.must(await t.ev('PartySheet.on'), 'set-up: A on Party must open the character sheet');
  const pic = (await t.ev('T.sprites()')).find((x) => x.key === 'pt-rowan-calm');
  t.must(pic && pic.x === 14 && pic.y === 14 && pic.w === 64 && pic.h === 64, `Rowan's portrait must be drawn whole at 14,14, 64 x 64 (it is ${JSON.stringify(pic)})`);
  const s = await t.ev('T.lines()'); t.must(!s.some((l) => /\bgp\b/.test(l)), `the gold must show as a number by the coin, without "gp" (${JSON.stringify(s.filter((l) => /gp/.test(l)))})`);
  const ov = await t.ev('T.overlaps()'), off = await t.ev('T.offscreen()'); t.must(!ov.length && !off.length, `texts over each other or off the screen: ${[...ov, ...off].join('; ')}`);
});
