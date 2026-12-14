// Review 7 (battle): the battle card's Node stand-ins (test/fixtures/v2-battle-a/tests: fakes.mjs, mk.mjs) on the REAL data of the build
// folder (data/, data/srd/), with the real core files, pages/parts.js, systems/battle.js and systems/defeat.js. Run from the build folder.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const here = (rel) => pathToFileURL(path.resolve(process.cwd(), rel)).href;
export const F = await import(here('test/fixtures/v2-battle-a/tests/fakes.mjs'));
export const M = await import(here('test/fixtures/v2-battle-a/tests/mk.mjs'));
export const B = await import(here('systems/battle.js'));
export const Dft = await import(here('systems/defeat.js'));
const parts = await import(here('pages/parts.js'));
const { newState } = await import(here('core/state.js'));
const { makeRng } = await import(here('core/rng.js'));

// An engine like the card's mkEngine, but its content is the game's own data.
export async function mkReal({ seed = 5 } = {}) {
  const e = await M.mkEngine({ seed, parts });
  e.content = F.loadGame(process.cwd());
  // these tests check the menu battle (the engine's default); CinderKing's game.json picks the arena since 7 Dec, which has its own
  // tests, so the menu battle is chosen here
  e.content.game.battle = 'menu';
  e.state = newState(e.content.game, e.content.srd.rules);
  e.rng = makeRng(seed);
  // the defeat fades in from black since its fall (systems/defeat.js); the card's stand-in had no fx (engine audit H6, B4: r36 red
  // since 79ee597): a still screen that records its fades
  if (!e.fx) { let black = false; e.fx = { fades: [], isBlack: () => black, fade: async (way) => { e.fx.fades.push(way); black = way === 'out'; }, flash: async () => {} }; }
  return e;
}
export const settle = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
// Start a fight on an engine; returns {b, done: () => result | undefined}.
export async function start(e, foe = 'rat', opts = {}) {
  const b = e.battle || (e.battle = B.createBattle(e));
  let res; b.fight(foe, opts).then((r) => { res = r; }, (err) => { res = 'threw ' + err.message; });
  await settle();
  return { b, done: () => res };
}
export const log = (e) => e.text.live().filter((h) => h.layer === 'page' && h.visible && h.y >= 195 && h.x === 12).sort((a, b) => a.y - b.y).map((h) => h.str);
