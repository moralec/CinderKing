// The card's stage: the engine stand-ins of card V2FD (mk.mjs, fakes.mjs) on the card's game (assets/game: V2FD's, with the arena's
// data added), the arrows held by hand (input.down), the looks dice, and a fight spec as systems/battle.js will give it (card V2AM).
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const here = path.dirname(new URL(import.meta.url).pathname);
export const F = await import(pathToFileURL(path.join(here, 'fakes.mjs')).href);
export const M = await import(pathToFileURL(path.join(here, 'mk.mjs')).href);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
export const parts = await imp('pages/parts.js');
export const { makeRng } = await imp('core/rng.js');
export async function stage(seed = 5) {
  const e = await M.mkEngine({ seed, parts });
  const held = new Set(); e.input.down = (k) => held.has(k); e.held = held;
  e.looks = makeRng(99);
  return e;
}
export function spec(e, foeId, more = {}) {
  const foe = e.content.srd.monsters.monsters.find((m) => m.id === foeId);
  return { foeId, foe, hero: { hp: 20, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3' }, dice: makeRng(7), boss: false, backdrop: null, ...more };
}
