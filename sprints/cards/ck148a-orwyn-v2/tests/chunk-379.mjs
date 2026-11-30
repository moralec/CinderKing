// step 379 (js/talkbox.js): a long page fits: Pella's answer about the rats with four replies, her face shown, nothing off the screen
import { run } from './lib.mjs';
import { newGame, upto, box, pellaAt, sleep } from './orwyn.mjs';
run(379, { must: ['ui.layout.talk'], also: ['engine.replay'] }, async (t) => {
  await newGame(t); await upto(t, 1);
  const s = await t.ev(`T.standBy(${await pellaAt(t)})`); await t.arrow(s.dir, 150); await t.ev('T.idle(3000)');
  await t.A(250); await t.A(300); await sleep(200);
  const b = await box(t);
  t.must(b.choosing && b.replies.length === 4, `set-up: her answer about the rats with four replies (${JSON.stringify(b.replies)})`);
  t.must(b.pics.some((p) => p.key === 'pt-pella-thrushcombe-worried'), `her worried face must show (pictures ${JSON.stringify(b.pics)})`);
  t.must(b.rows.every((r) => r.y >= 0), `nothing may start above the screen (rows at ${JSON.stringify(b.rows.map((r) => r.y))})`);
  t.must((await t.ev('T.offscreen()')).length === 0, 'off the screen: ' + JSON.stringify(await t.ev('T.offscreen()')));
  const face = b.pics[0], below = b.rows.filter((r) => r.y >= face.y + 2 + 48 && !b.replies.includes(r.text) && r.x < 40);
  t.must(below.length >= 1, `once below her face her words must use the whole box (a row at x 12 under the face): ${JSON.stringify(b.rows)}`);
  t.must(b.rows.filter((r) => r.y < face.y + 2 + 48 && r.y + 8 > face.y + 2 && r.x < 60).length === 0, `no row may lie over her face: ${JSON.stringify(b.rows)}`);
  await t.B(250);
});
