// orwyn.mjs - helpers of card CK148A: a new game, the quest Lost Things, talking and pressing with the keys, what the box shows
import fs from 'node:fs';
import path from 'node:path';
import { ASSETS } from './lib.mjs';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const X = JSON.parse(fs.readFileSync(path.join(ASSETS, 'expected.json'), 'utf8'));
export async function newGame(t) { await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); }
export const L = (t) => t.ev(`DB.world.quests.side.findIndex(q => q.id === 'lost-things')`);
export const stage = async (t) => t.ev(`T.quest('side', ${await L(t)}).stage`);
/** set-up: play Lost Things through the hook up to (not including) step upto */
export async function upto(t, n) { await t.ev(`T.hookPlay('side', ${await L(t)}, ${n})`, 90000); await t.ev('T.shut()'); }
/** the words the conversation box shows now (rows top to bottom, joined with ' / '), and its pictures, replies, cursor */
export const box = (t) => t.ev(`(() => { const o = Talk.objs || [];
  return { rows: o.filter(x => x.type === 'Text').sort((a, b) => a.y - b.y || a.x - b.x).map(x => ({ text: x.text, x: x.x, y: x.y })),
    pics: o.filter(x => x.type === 'Image').map(x => ({ key: x.texture.key, x: x.x, y: x.y })), choosing: Talk.choosing(), replies: Talk.choosing() ? Talk.replies.slice() : [] }; })()`);
const words = (b) => b.rows.filter((r) => !b.replies.includes(r.text)).map((r) => r.text).join(' ').replace(/\s+/g, ' ').trim();
/** stand by a spot (set-up), turn to it with the arrow key, A; then read every page with A; on a page with replies pick the next of
 *  `picks` (an index: down that many times, then A) or leave with B. Returns [{ said, pics, replies }] for each page read. */
export async function talk(t, where, picks = []) {
  if ((await t.state()).dialogue) await t.ev('T.shut()');
  const s = await t.ev(`T.standBy(${where})`); await t.arrow(s.dir, 150); await t.ev('T.idle(3000)');
  await t.A(250); const out = [];
  for (let i = 0; i < 40; i++) {
    const st = await t.state(); if (!st.dialogue) break;
    const b = await box(t); out.push({ said: words(b), pics: b.pics.map((p) => p.key), replies: b.replies, raw: st.page });
    if (b.choosing) { const k = picks.shift(); if (k === undefined) { await t.B(250); continue; }
      for (let j = 0; j < k; j++) { await t.arrow('down', 100); await sleep(220); } await t.A(250); }
    else await t.A(250);
  }
  return out;
}
export const orwynAt = async (t) => `T.quest('side', ${await L(t)}).steps[0].at`;
export const thingAt = async (t, k) => `T.quest('side', ${await L(t)}).steps[${k}].at`;
export const pellaAt = (t) => t.ev(`JSON.stringify(T.quest('side', DB.world.quests.side.findIndex(q => q.id === 'cellar-rats')).steps[0].at)`);
export const marenAt = `T.quest('main', 0).steps[0].at`;
export const journal = async (t) => t.ev(`Journal.text(DB.world.quests.side[${await L(t)}])`);
