// step 366 (data/world.json): Pella's conversation, word for word from the approved script (Scene 0)
import { run } from './lib.mjs';
const WANT = { greet: ['Morning, Rowan. Up early, for once.'], replies: [
  { say: "What's that noise downstairs?", mood: 'worried', pages: ["Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it."] },
  { say: 'Anything to eat?', mood: 'happy', pages: ['Bread and a heel of cheese. On the house... this once.', { text: "You eat at the bar. It's good." }] },
  { say: 'See you, Pella', leave: true, pages: ["Orwyn was in early, grumbling about the wind. He'll want you."] }] };
run(366, { also: ['data.people', 'data.notes', 'data.orphans', 'data.rest'] }, async (t) => {
  const W = t.json(), p = W.npcs.find((n) => n.id === 'pella-thrushcombe'), raw = t.file('data/world.json');
  t.must(p.short === 'Pella', `Pella needs "short": "Pella" (she has ${JSON.stringify(p.short)})`);
  t.must(JSON.stringify(p.talk) === JSON.stringify(WANT), `Pella's "talk" must be word for word: ${JSON.stringify(WANT).slice(0, 160)}... (she has ${JSON.stringify(p.talk).slice(0, 200)})`);
  t.must(p.name === 'Pella Thrushcombe' && p.rest && p.rest.fee === 5 && p.title === 'innkeeper of the Brass Kettle', 'Pella\'s name, title and inn must stay as they are');
  t.must(/\n {3}\{"id": "pella-thrushcombe", /.test(raw), 'data/world.json must keep its layout: one person per line');
  await t.play();
  t.must(await t.ev(`!!DB.world.npcs.find(n => n.id === 'pella-thrushcombe').talk`), 'the game does not see Pella\'s "talk"');
});
