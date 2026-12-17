// mk.mjs - the Engine (D0) for this card's Node tests: the card's little game tree as Content (fakes.mjs loadGame: items as one
// table), the real core files of the build folder (state, rng), the real pages/parts.js as engine.pages.parts, and stand-ins that
// record: screen, draw, text (fakes.mjs), input (a mode stack with a walking mode at the bottom), HUD, talk, walk, map, defeat.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
import * as F from './fakes.mjs';
export const GAME = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../assets/game');
const core = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
export async function mkEngine({ seed = 5, parts } = {}) {
  const { newState } = await core('core/state.js'); const { makeRng } = await core('core/rng.js');
  const content = F.loadGame(GAME), log = [];
  const e = { config: { SCREEN: { W: 320, H: 240 }, TILE: 16 }, content, state: newState(content.game, content.srd.rules), rng: makeRng(seed),
    screen: F.fakeScreen(GAME), draw: F.fakeDraw(), text: F.fakeText(), input: F.fakeInput(), hud: F.fakeHud(), talk: F.fakeTalk(), log,
    pages: { parts }, map: { current: () => ({ id: 'rowan-house', name: 'Your house' }) },
    walk: { entered: [], enter: async (ref, from) => { log.push('enter'); e.walk.entered.push([ref, from]); } },
    defeat: { falls: 0, release: null, fall: () => { e.defeat.falls++; e.defeat.top = e.input.top() && e.input.top().name; return new Promise((r) => { e.defeat.release = r; }); } } };
  const say = e.talk.say; e.talk.say = async (pages, who, mood) => { log.push('say'); return say(pages, who, mood); };
  e.input.push({ name: 'walk', press() {} });
  return e;
}
// what is on the page layer now
export const pageText = (e) => e.text.live().filter((h) => h.layer === 'page' && h.visible);
export const pageDraw = (e) => e.draw.live().filter((h) => h.layer === 'page');
export const textAt = (e, x, y) => { const at = pageText(e).filter((h) => h.x === x && h.y === y); return at.find((h) => h.str !== '') || at[0]; };   // a written text there (an emptied row under it does not count)
// a template of battle.json into a RegExp ({x} = anything)
export const tpl = (s) => new RegExp('^' + s.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '.+') + '$');
