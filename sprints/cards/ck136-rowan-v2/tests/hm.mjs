// hm.mjs - test helpers shared by the picture cards (CK75, CK132, CK133, CK136): a new game, set-up travel, the hero's place, walking with the keys.
// Set-up (travel, encounters off) goes through the hook; every thing under test is done with real keys.
import fs from 'node:fs';
import path from 'node:path';
import { GAME, ASSETS } from './lib.mjs';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** the card's own data file (plans/ck132-highmarrow-houses/assets/highmarrow.json) */
export const D = JSON.parse(fs.readFileSync(path.join(ASSETS, 'highmarrow.json'), 'utf8'));
/** the game's file rel is a byte-for-byte copy of the card's asset name */
export const same = (rel, name) => fs.existsSync(path.join(GAME, rel)) && fs.readFileSync(path.join(GAME, rel)).equals(fs.readFileSync(path.join(ASSETS, name)));
/** a new game, with no random fights */
export async function newGame(t) { await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); }
/** set-up: put the hero on map x, y (travel) */
export async function go(t, map, x, y) { await t.ev(`T.go(${JSON.stringify(map)}, ${x}, ${y})`); await t.ev('T.idle()'); }
/** where the hero is: "map x,y" */
export async function at(t) { const s = await t.state(); return `${s.map} ${s.x},${s.y}`; }
/** walk with the arrow keys; a warp at the end of a step changes the map; waits until the game is idle again */
export async function walk(t, dir, n = 1) { for (let i = 0; i < n; i++) { await t.arrow(dir, 60); await t.ev('T.idle(4000)'); await sleep(60); } await sleep(250); await t.ev('T.idle(4000)'); }
/** a list of [dir, n] walked in order */
export async function path_(t, legs) { for (const [d, n] of legs) await walk(t, d, n); }
/** A, then A through every page; returns the pages read */
export async function press(t) {
  await t.A(120); const pages = [];
  for (let i = 0; i < 200; i++) { const st = await t.state();
    if (st.dialogue) { pages.push(st.page); await t.A(); }
    else if (!st.idle) await sleep(30);
    else break; }
  return { pages };
}
/** the step onto a closed cell: the arrow key once, then every page read with A; returns { pages, at } */
export async function bump(t, dir) {
  await t.arrow(dir, 120); await sleep(300); const pages = [];
  for (let i = 0; i < 20; i++) { const st = await t.state(); if (!st.dialogue) break; pages.push(st.page); await t.A(); }
  await t.ev('T.idle(4000)'); return { pages, at: await at(t) };
}
/** from the foot of the road (31,46) up through both gates to the spawn inside the town (31,24) */
export const UP = [['up', 2], ['right', 5], ['up', 1], ['right', 4], ['up', 9], ['left', 2], ['up', 1], ['left', 4], ['up', 1], ['left', 2], ['up', 8], ['left', 1]];
/** from 31,24 back down to the foot of the road (31,46) */
export const DOWN = [['right', 1], ['down', 8], ['right', 2], ['down', 1], ['right', 4], ['down', 1], ['right', 2], ['down', 9], ['left', 4], ['down', 1], ['left', 5], ['down', 2]];
/** the four doors: [room, door x, door y] */
export const DOORS = [['highmarrow-house', 16, 12], ['hammerfall-smithy', 33, 17], ['crossroads-inn', 29, 17], ['quill-hall', 41, 15]];
