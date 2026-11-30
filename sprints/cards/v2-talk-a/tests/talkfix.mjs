// talkfix.mjs - the engine a talk test runs on in Node: the card's cast and layouts, stand-ins for the drawing layer and the input
// (fakes.mjs), the game's own clock moved by hand. Used by the step tests of this card; never by game code.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL, fileURLToPath } from 'node:url';
import * as F from './fakes.mjs';
const GAME = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'assets', 'game');
const json = (rel) => JSON.parse(fs.readFileSync(path.join(GAME, rel), 'utf8'));
export async function talkEngine() {
  const { makeClock } = await import(pathToFileURL(path.resolve(process.cwd(), 'core/clock.js')).href);
  const hc = F.handClock(makeClock);
  const engine = { config: { SCREEN: { W: 320, H: 240 }, TILE: 16, HINT_MS: 2500, FONT: { key: 'font', size: 8, line: 10 } },
    content: { cast: json('data/cast.json'), layouts: json('data/layouts.json') },
    clock: hc.clock, screen: F.fakeScreen(GAME), draw: F.fakeDraw(), text: F.fakeText(), input: F.fakeInput() };
  return { engine, hc, F, L: engine.content.layouts.talk };
}
// let the promises run (a picture load, a key handed on)
export const settle = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
