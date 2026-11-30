// step 383 (js/treasures.js): the things before Orwyn speaks; Orwyn's talks during and after his mission, with the keys
import { run } from './lib.mjs';
import { newGame, upto, talk, orwynAt, thingAt } from './orwyn.mjs';
run(383, { must: ['story.side.lost-things', 'engine.replay'], also: ['ui.layout.talk'] }, async (t) => {
  await newGame(t);
  const b = (await talk(t, await thingAt(t, 1))).map((x) => x.raw.replace(/\s+/g, ' ').trim());
  t.must(JSON.stringify(b) === JSON.stringify(["Someone's things. Orwyn will know whose."]), `before Orwyn speaks the oak shield must say "Someone's things. Orwyn will know whose." (it said ${JSON.stringify(b)})`);
  await upto(t, 1);
  let p = await talk(t, await orwynAt(t), [0]);
  t.must(p[0] && p[0].said === 'Orwyn How are you getting on, lad?', `during the mission Orwyn greets "How are you getting on, lad?" (${JSON.stringify(p[0] && p[0].said)}; no old "Welcome to Brindlemere")`);
  t.must(JSON.stringify(p[0].replies) === JSON.stringify(['Any idea where they went?', 'Tell me about my father', "I'll keep looking"]), `his replies (${JSON.stringify(p[0].replies)})`);
  t.must(p[1] && p[1].said === "Orwyn If I knew that, I'd have fetched them myself." && p[2] && /^Orwyn The wind went every which way/.test(p[2].said) && p[2].replies.length === 3,
    `"Any idea where they went?" answers in two pages, the replies on the second (${JSON.stringify(p.slice(1, 3).map((x) => x.said))})`);
  t.must(p.every((x) => x.pics.some((k) => k.startsWith('pt-orwyn'))), 'Orwyn\'s face shows on every page of his talk');
  await upto(t, 5);
  p = await talk(t, await orwynAt(t), [0]);
  t.must(p[0] && p[0].said === "Orwyn Go on, lad. The chest won't open itself.", `after the mission: "Go on, lad. The chest won't open itself." (${JSON.stringify(p[0] && p[0].said)})`);
  t.must(p.some((x) => x.said === "Orwyn He packed that chest the night before he left. Wouldn't tell me what was in it."), `"Tell me about my father" adds "He packed that chest ..." (${JSON.stringify(p.map((x) => x.said))})`);
});
