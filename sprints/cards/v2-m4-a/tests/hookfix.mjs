// hookfix.mjs - an Engine for testing hook.js in Node, with a pretend window: the card's content (items one table, the field map
// loaded), a fresh state, a fake input stack, and stand-ins that record what they are asked (log) for the talk box, the battle, the
// walk, the actors, the triggers, the defeat, the HUD and the drawing layer. Used by the step tests of this card only.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL, fileURLToPath } from 'node:url';
import { loadGame, fakeInput, fakeStorage, flush } from './fakes.mjs';
const GAME = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'assets', 'game');
const use = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
export async function hookEngine() {
  const St = await use('core/state.js'), Ct = await use('core/content.js'), Rg = await use('core/rng.js');
  const content = loadGame(GAME), log = [];
  const getJson = (p) => Promise.resolve(JSON.parse(fs.readFileSync(path.join(GAME, p), 'utf8')));
  await Ct.loadMap(content, 'field', getJson); await Ct.loadMap(content, 'brindlemere', getJson);
  const state = St.newState(content.game, content.srd.rules); St.setAt(state, 'field', 2, 2, 'down');
  let open = false, view = { active: false, log: [], lastRoll: null, result: null };
  const e = { ready: true, content, state, log, rng: Rg.makeRng(5), storage: fakeStorage(), input: fakeInput(),
    screen: { w: 320, h: 240, scale: 2 }, text: { drawn: () => [] }, draw: { drawn: () => [] }, fx: { fading: () => false },
    map: { current: () => content.maps[e.state.at.map] },
    talk: { open: () => open, setOpen(v) { open = v; } },
    battle: { async fight(foe, opts) { log.push(`fight ${foe} ${JSON.stringify(opts)}`); await flush(); return 'won'; }, active: () => view.active, view: () => ({ ...view, log: [...view.log] }), setView(v) { view = v; } },
    walk: { async enter(ref, from) { log.push(`enter ${typeof ref === 'string' ? ref : JSON.stringify(ref)} from ${from}`); }, encounters(on) { log.push('encounters ' + on); }, async refresh() { log.push('refresh'); } },
    actors: { async setOutfit(k) { log.push('outfit ' + k); } },
    triggers: { fire(k, d) { log.push(`fire ${k} ${JSON.stringify(d)}`); } },
    defeat: { force(o) { log.push('force ' + o); } },
    hud: { async refresh() { log.push('hud refresh'); } } };
  globalThis.window = {};
  return e;
}
