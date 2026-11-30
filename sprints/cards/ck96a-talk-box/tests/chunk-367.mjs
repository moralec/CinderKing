// step 367 (new file js/talkbox.js): Talk.rows (one sentence a row, a wrapped row indented) and Talk.who (who speaks a page)
import { run } from './lib.mjs';
run(367, { also: ['ui.title.new'] }, async (t) => {
  t.newTag('talkbox');
  await t.play();
  t.must(await t.ev(`typeof Talk === 'object' && typeof Talk.rows === 'function' && typeof Talk.who === 'function'`), 'js/talkbox.js must define const Talk = { rows(said, width), who(page), ... }');
  const rows = (s, w) => t.ev(`Talk.rows(${JSON.stringify(s)}, ${w})`);
  let r = await rows('Rats. Big ones, by the sound of it.', 232);
  t.must(JSON.stringify(r) === JSON.stringify([{ text: 'Rats.', indent: false }, { text: 'Big ones, by the sound of it.', indent: false }]), `each sentence starts its own row: Talk.rows("Rats. Big ones, by the sound of it.", 232) gave ${JSON.stringify(r)}`);
  r = await rows("Don't you go down there; I'll deal with it.", 180);
  t.must(r.length >= 2 && !r[0].indent && r.slice(1).every((x) => x.indent) && r.map((x) => x.text).join(' ') === "Don't you go down there; I'll deal with it." && r.every((x) => x.text.length <= 22),
    `a long sentence wraps into indented rows of at most 22 letters at width 180: gave ${JSON.stringify(r)}`);
  r = await rows('Bread and a heel of cheese. On the house... this once.', 232);
  t.must(r.length === 2 && r[1].text === 'On the house... this once.', `"On the house... this once." stays one sentence: gave ${JSON.stringify(r)}`);
  r = await rows('Hmm... the Thornwood road.', 232);
  t.must(r.length === 1, `"Hmm... the Thornwood road." is one sentence: gave ${JSON.stringify(r)}`);
  const w = await t.ev(`(() => { const x = Talk.who('Pella Thrushcombe: Hello there.'); return { id: x.npc && x.npc.id, name: x.name, said: x.said }; })()`);
  t.must(w.id === 'pella-thrushcombe' && w.name === 'Pella' && w.said === 'Hello there.', `Talk.who("Pella Thrushcombe: Hello there.") must give her, name "Pella" (her short name), said "Hello there." (gave ${JSON.stringify(w)})`);
  const m = await t.ev(`(() => { const x = Talk.who('Elder Maren: Well.'); return { id: x.npc && x.npc.id, name: x.name }; })()`);
  t.must(m.id === 'elder-maren' && m.name === 'Elder Maren', `a person with no short name shows their name (gave ${JSON.stringify(m)})`);
  const n = await t.ev(`(() => { const x = Talk.who('You eat at the bar. It is good.'); return { npc: x.npc, name: x.name, said: x.said }; })()`);
  t.must(n.npc === null && n.name === null && n.said === 'You eat at the bar. It is good.', `a page with no person is narration: npc null, the whole page (gave ${JSON.stringify(n)})`);
});
