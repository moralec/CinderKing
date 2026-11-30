// crypt.mjs - what the steps of CK74 share: a new game, set-up travel, the hero's place, A through a talk or a fight, the main quest
// up to the crypt gate. Set-up (travel, encounters off, the hero's HP in a fight) goes through the hook; every thing under test is done
// with real keys.
import fs from 'node:fs';
import path from 'node:path';
import { GAME, ASSETS } from './lib.mjs';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** the card's own data file (plans/ck74-crypt-floor1/assets/crypt.json) */
export const D = JSON.parse(fs.readFileSync(path.join(ASSETS, 'crypt.json'), 'utf8'));
/** the game's file rel is a byte-for-byte copy of the card's asset name */
export const same = (rel, name) => fs.existsSync(path.join(GAME, rel)) && fs.readFileSync(path.join(GAME, rel)).equals(fs.readFileSync(path.join(ASSETS, name)));
/** a new game on the map, with no random fights */
export async function newGame(t) { await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); }
/** set-up: put the hero on map x, y (travel) */
export async function go(t, map, x, y) { await t.ev(`T.go(${JSON.stringify(map)}, ${x}, ${y})`); await t.ev('T.idle()'); }
/** where the hero is: "map x,y" */
export async function at(t) { const s = await t.state(); return `${s.map} ${s.x},${s.y}`; }
/** walk with the arrow keys; a warp at the end of a step changes the map; waits until the game is idle again */
export async function walk(t, dir, n = 1) { for (let i = 0; i < n; i++) { await t.arrow(dir, 60); await t.ev('T.idle(4000)'); await sleep(60); } await sleep(250); await t.ev('T.idle(4000)'); }
/** a list of [dir, n] walked in order */
export async function path_(t, legs) { for (const [d, n] of legs) await walk(t, d, n); }
/** A, then A through every page and every round of a fight (the hero cannot die: his HP is set high, a set-up); returns the pages read */
export async function press(t) {
  await t.A(120); const pages = []; let fought = false;
  for (let i = 0; i < 900; i++) { const st = await t.state();
    if (st.dialogue) { pages.push(st.page); await t.A(); }
    else if (st.battle) { if (!fought) { fought = true; await t.ev('TA.setHp(99999)'); } await t.A(); }
    else if (!st.idle) await sleep(30);
    else break; }
  if (fought) await t.ev('TA.setHp(T.hero().maxHp)');
  return { pages, fought };
}
/** the main quest, as the hook shows it: { stage, status } */
export const quest = (t) => t.ev(`(() => { const q = window.__game.quests.main.find(q => q.id === 'the-restless-crypt'); return { stage: q.stage, status: q.status }; })()`);
/** set-up travel beside a landmark (T.standBy), then the arrow key to face it and A (real keys) */
export async function talkTo(t, landmark) {
  const lm = await t.ev(`window.__game.landmarks[${JSON.stringify(landmark)}]`);
  const s = await t.ev(`T.standBy(${JSON.stringify(lm)})`); await t.ev('T.idle()');
  await t.arrow(s.dir, 120); return press(t);
}
/** the main quest with the keys, from a new game to the crypt gate open: Maren, Brother Tobin, the chest (the Crypt Key), the gate.
 *  Ends on forest 27,14, below the open gate, facing up. */
export async function upToGate(t) {
  let r = await talkTo(t, 'giver'), q = await quest(t);
  t.must(q.stage === 1, `talking to Elder Maren begins the Restless Crypt (stage ${q.stage}); she said ${JSON.stringify(r.pages[0] || '')}`);
  r = await talkTo(t, 'keeper'); q = await quest(t);
  t.must(q.stage === 2, `talking to Brother Tobin moves the Restless Crypt on (stage ${q.stage}); he said ${JSON.stringify(r.pages[0] || '')}`);
  r = await talkTo(t, 'chest'); q = await quest(t);
  t.must(q.stage === 3, `opening the chest in the north glade gives the Crypt Key (stage ${q.stage}); it said ${JSON.stringify(r.pages[0] || '')}`);
  await go(t, 'forest', 27, 14); await t.arrow('up', 120);
  r = await press(t); q = await quest(t);
  t.must(q.stage === 4, `A on the crypt gate (forest 27,13) with the key opens it (stage ${q.stage}); it said ${JSON.stringify(r.pages[0] || '')}`);
}
/** the pictures drawn on the map's scene whose centre is on tile x, y */
export const drawnAt = (t, x, y) => t.ev(`T.sprites().filter(s => s.scene !== 'UI' && Math.floor(s.cx / 16) === ${x} && Math.floor(s.cy / 16) === ${y}).map(s => ({ key: s.key, frame: s.frame }))`);
/** the crypt's actors that show a picture now: ["x,y", ...] */
export const shown = (t) => t.ev(`ACTORS.filter(a => a.map === 'crypt' && (typeof a.f !== 'function' || a.f() >= 0)).map(a => a.x + ',' + a.y)`);
/** from the crypt's arrival (11,3) to the floor in front of the Gravecaller's throne (5,5), with the keys */
export const TO_THRONE = [['down', 3], ['down', 1], ['left', 3], ['up', 1], ['left', 3], ['up', 1]];
/** from the throne (5,5) back to the stair up: down, along row 6, row 7, up the middle hall to 11,3 */
export const THRONE_TO_STAIR = [['down', 1], ['right', 3], ['down', 1], ['right', 3], ['up', 4]];
