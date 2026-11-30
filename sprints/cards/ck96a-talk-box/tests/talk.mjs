// talk.mjs - helpers of card CK96A: a new game, standing by a person, what the conversation box shows
import fs from 'node:fs';
import path from 'node:path';
import { GAME, ASSETS } from './lib.mjs';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const PEOPLE = ['rowan', 'orwyn', 'elder-maren', 'mabel-fenn', 'pella-thrushcombe'], MOODS = ['calm', 'happy', 'worried'];
export const same = (rel, abs) => fs.existsSync(path.join(GAME, rel)) && fs.readFileSync(path.join(GAME, rel)).equals(fs.readFileSync(abs));
export const portrait = (id, m) => path.join(ASSETS, 'portraits', `${id}-${m}.png`);
/** a new game, with no random fights */
export async function newGame(t) { await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); }
/** stand by the person of a quest's first step (set-up), turn to them with the arrow key, A once */
export async function faceQuest(t, kind, id) {
  const i = await t.ev(`DB.world.quests.${kind}.findIndex(q => q.id === ${JSON.stringify(id)})`);
  const s = await t.ev(`T.standBy(T.quest('${kind}', ${i}).steps[0].at)`); await t.arrow(s.dir, 150); await t.ev('T.idle(3000)');
  await t.A(250);
}
/** what the conversation box shows: its texts (top to bottom), the pictures in it, whether the replies are up and the cursor */
export const box = (t) => t.ev(`(() => { const o = Talk.objs || [];
  const texts = o.filter(x => x.type === 'Text' && x.visible).sort((a, b) => a.y - b.y || a.x - b.x).map(x => ({ text: x.text, x: x.x, y: x.y }));
  const pics = o.filter(x => x.type === 'Image').map(x => x.texture.key);
  const ui = uiScene();
  return { texts, pics, oldBox: ui.box.visible, oldMsg: ui.msg.visible, choosing: typeof Talk.choosing === 'function' ? Talk.choosing() : false, cur: Talk.cur, n: o.length }; })()`);
