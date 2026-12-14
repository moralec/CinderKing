// engine.mjs - an Engine (D0) for the Node step tests of this card: the card's game tree as Content (fakes.mjs loadGame), a fresh State
// from the build folder's core/state.js, real dice (core/rng.js), and stand-ins that record what they are asked: screen, draw, text
// (6 px a letter), input, hud, talk, actors.setOutfit, triggers.fire. Used by the step tests; never by game code.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
import * as F from './fakes.mjs';
const here = path.dirname(new URL(import.meta.url).pathname);
export const root = path.resolve(here, '../assets/game');
export async function mkEngine(seed = 5) {
  const { newState } = await import(pathToFileURL(path.resolve(process.cwd(), 'core/state.js')).href);
  const { makeRng } = await import(pathToFileURL(path.resolve(process.cwd(), 'core/rng.js')).href);
  const content = F.loadGame(root);
  const actors = { outfits: [], setOutfit: async (k) => { actors.outfits.push(k); } };
  const triggers = { fired: [], fire: (kind, detail) => { triggers.fired.push({ kind, detail }); }, drain: async () => {}, waiting: () => 0 };
  const input = F.fakeInput(); input.push({ name: 'walk', press() {} });
  return { config: { SCREEN: { W: 320, H: 240 }, TILE: 16 }, content, state: newState(content.game, content.srd.rules), rng: makeRng(seed),
    screen: F.fakeScreen(root), draw: F.fakeDraw(), text: F.fakeText(), input, hud: F.fakeHud(), talk: F.fakeTalk(), actors, triggers, pages: {} };
}
// the texts on the page layer now, top to bottom, left to right: [{str, x, y, ink, right}]
export const texts = (e) => e.text.live().filter((h) => h.visible && h.str !== '' && h.layer === 'page').sort((a, b) => a.y - b.y || a.x - b.x)
  .map((h) => ({ str: h.str, x: h.x, y: h.y, ink: h.opts.ink, right: !!h.opts.right }));
export const find = (e, re) => texts(e).find((t) => re.test(t.str));
export { F };
