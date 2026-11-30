// step 378 (js/talkbox.js): several talks per person, replies that show only at times: Pella during and after Orwyn's mission
import { run } from './lib.mjs';
import { newGame, upto, talk, pellaAt } from './orwyn.mjs';
const Q = "Seen anything of Orwyn's?";
run(378, { also: ['story.side.cellar-rats'] }, async (t) => {
  await newGame(t);
  t.must(await t.ev(`typeof Talk.which === 'function'`), 'js/talkbox.js must add Talk.which(npc)');
  const P = await pellaAt(t);
  let p = await talk(t, P);
  t.must(p[0] && JSON.stringify(p[0].replies) === JSON.stringify(["What's that noise downstairs?", 'Anything to eat?', 'See you, Pella']), `in the Prologue Pella offers three replies (${JSON.stringify(p[0] && p[0].replies)})`);
  await upto(t, 1);
  p = await talk(t, P, [2]);
  t.must(p[0].replies.length === 4 && p[0].replies[2] === Q, `during the mission Pella offers four replies, the third "${Q}" (${JSON.stringify(p[0].replies)})`);
  const r0 = await talk(t, P, [0]), last = r0.slice(1).find((x) => x.replies.length) || r0[r0.length - 1];
  t.must(r0.length >= 2 && last.replies.length === 4, `after an answer her replies come back on its last page (four during the mission; step 379 needs them): ${JSON.stringify(last && last.replies)}`);
  t.must(p[1] && p[1].said === 'Pella A little bottle? There was something glinting in the grass across the road this morning. North side.', `"${Q}" must answer with her hint (it answered ${JSON.stringify(p[1] && p[1].said)})`);
  await upto(t, 4);
  p = await talk(t, P, [2]);
  t.must(p[1] && p[1].said === "Pella Found them all? Go on then, he's waiting.", `with all three found "${Q}" answers "Found them all? Go on then, he's waiting." (${JSON.stringify(p[1] && p[1].said)})`);
  await upto(t, 5);
  // after the mission A on Pella starts her rats (card CK71B opens them then); her talk for after the mission is the one chosen
  const w = await t.ev(`(() => { const t = Talk.which(DB.world.npcs.find(n => n.id === 'pella-thrushcombe')); return t && { greet: t.greet[0], n: t.replies.length }; })()`);
  t.must(w && w.greet === "A key? To what? ...Go on, then, don't keep a girl guessing." && w.n === 3, `after the mission Pella's talk greets "A key? To what? ..." with three replies (Talk.which gave ${JSON.stringify(w)})`);
});
