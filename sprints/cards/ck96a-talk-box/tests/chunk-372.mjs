// step 372 (js/talkbox.js): Pella's conversation with the keys (script Scene 0): greeting and replies, an answer with her happy face,
// the narration with the replies again, B leaves with her last line
import { run } from './lib.mjs';
import { newGame, faceQuest, box, sleep } from './talk.mjs';
const said = (b) => b.texts.filter((x) => !['What\'s that noise downstairs?', 'Anything to eat?', 'See you, Pella'].includes(x.text)).map((x) => x.text).join(' ');
run(372, { must: ['ui.layout.talk', 'story.side.cellar-rats'], also: ['data.rest', 'engine.replay'] }, async (t) => {
  await newGame(t);
  await faceQuest(t, 'side', 'cellar-rats');
  let b = await box(t);
  t.must(b.pics.includes('pt-pella-thrushcombe-calm'), `Pella's greeting must show her calm portrait (pictures ${JSON.stringify(b.pics)})`);
  t.must(said(b) === 'Pella Morning, Rowan. Up early, for once.', `her greeting must read "Pella / Morning, Rowan. / Up early, for once." (it reads ${JSON.stringify(said(b))})`);
  t.must(b.choosing, 'her greeting must offer Rowan\'s three replies');
  await t.arrow('down', 120); await sleep(250); await t.A(250);
  b = await box(t);
  t.must(said(b) === 'Pella Bread and a heel of cheese. On the house... this once.', `"Anything to eat?" must answer "Bread and a heel of cheese. On the house... this once." (it reads ${JSON.stringify(said(b))})`);
  t.must(b.pics.includes('pt-pella-thrushcombe-happy'), `that answer must show her happy portrait (pictures ${JSON.stringify(b.pics)})`);
  await t.A(250);
  b = await box(t);
  t.must(said(b) === "You eat at the bar. It's good." && b.pics.length === 0, `then the narration "You eat at the bar. It's good." with no portrait (it reads ${JSON.stringify(said(b))}, pictures ${JSON.stringify(b.pics)})`);
  t.must(b.choosing && b.cur === 0, 'the replies must come back on the last page of the answer, the cursor on the first');
  await t.B(250);
  b = await box(t);
  t.must(said(b) === "Pella Orwyn was in early, grumbling about the wind. He'll want you.", `B must leave with "Orwyn was in early, grumbling about the wind. He'll want you." (it reads ${JSON.stringify(said(b))})`);
  t.must(!b.choosing, 'the leave answer offers no replies');
  await t.A(250);
  t.must(!(await t.state()).dialogue, 'A after her last line must close the talk');
  t.must((await t.ev(`T.quest('side', DB.world.quests.side.findIndex(q => q.id === 'cellar-rats')).stage`)) === 0, 'talking to Pella in the Prologue must not start her quest');
});
