// engine.mjs - an Engine (D0) for the Node step tests of this card, on the BUILD FOLDER's own data (data/ as main.js part 2 reads it, the
// first pack), a fresh State, and stand-ins that record what they are asked: screen, draw, text (6 px a letter), input, hud, and a clock
// (`clock`: core/clock.js on a time the test moves, or by default one whose after() resolves at once). Used by the step tests only.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
import * as F from './fakes.mjs';
export const root = process.cwd();
export async function mkEngine({ clock } = {}) {
  const { newState } = await import(pathToFileURL(path.resolve(root, 'core/state.js')).href);
  const content = F.loadGame(root);
  const input = F.fakeInput(); input.push({ name: 'walk', press() {} });
  return { config: { SCREEN: { W: 320, H: 240 }, TILE: 16 }, content, state: newState(content.game, content.srd.rules),
    clock: clock || { now: () => 0, after: async () => {}, tick() {} },
    screen: F.fakeScreen(root), draw: F.fakeDraw(), text: F.fakeText(), input, hud: F.fakeHud(), pages: {} };
}
// the texts on the page layer now, top to bottom, left to right: [{str, x, y, ink, scale}]
export const texts = (e) => e.text.live().filter((h) => h.visible && h.str !== '' && h.layer === 'page').sort((a, b) => a.y - b.y || a.x - b.x)
  .map((h) => ({ str: h.str, x: h.x, y: h.y, ink: h.opts.ink, scale: h.opts.scale || 1 }));
// the rectangles on the page layer now, in draw order: [x, y, w, h, '#rrggbb', alpha]
export const rects = (e) => e.draw.live().filter((h) => h.kind === 'rect' && h.layer === 'page')
  .map((h) => [h.x, h.y, h.w, h.h, '#' + h.colour.toString(16).padStart(6, '0'), h.alpha]);
export const flush = async () => { for (let i = 0; i < 20; i++) await F.flush(); };
// Rowan in front of the bookshelf of his house in the real game (test/review/_game.mjs openReal), then A on it
export async function toShelf(g) {
  await g.ev(`const e = __main.engine; await e.walk.enter('rowan-house#bedside', e.map.current().id); return 1;`); await g.idle(5000);
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowRight']) { await g.press(k); await g.wait(350); }
  await g.press('Space'); await g.wait(500);
}
export { F };
