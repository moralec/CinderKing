// mainfix.mjs - an Engine for testing main.js's handler table in Node: the card's content (items made one table), a fresh state
// (core/state.js), the real clock on a hand-moved time, and stand-ins that record what they are asked (log) for the talk box, the
// HUD, the fades, the actors, the map, the walk, the audio, the pages and the battle. Used by the step tests of this card only.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL, fileURLToPath } from 'node:url';
import { loadGame, fakeTalk, fakeHud, handClock, flush } from './fakes.mjs';
const GAME = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'assets', 'game');
const use = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
export async function mainEngine() {
  const St = await use('core/state.js'), Ct = await use('core/content.js'), Ck = await use('core/clock.js');
  const content = loadGame(GAME), log = [], hc = handClock(Ck.makeClock);
  const getJson = (p) => Promise.resolve(JSON.parse(fs.readFileSync(path.join(GAME, p), 'utf8')));
  await Ct.loadMap(content, 'field', getJson); await Ct.loadMap(content, 'rowan-house', getJson);
  const pos = {};
  const e = { content, log, hc, config: { SCREEN: { W: 320, H: 240 }, TILE: 16, HINT_MS: 2500, FADE_MS: 300 },
    state: St.newState(content.game, content.srd.rules), clock: hc.clock, talk: fakeTalk(), hud: fakeHud(),
    fx: { async fade(d, ms) { log.push(`fade ${d} ${ms}`); }, overlay(def) { log.push('overlay ' + (def ? def.tint : null)); }, isBlack: () => false, fading: () => false },
    map: { current: () => content.maps.field },
    actors: { async put(who, x, y, f, pose) { if (x === null) delete pos[who]; else pos[who] = { x, y, facing: f || 'down' }; log.push(`put ${who} ${x}${x === null ? '' : ',' + y + ' ' + f + (pose ? ' ' + pose : '')}`); },
      async step(who, d) { const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d]; pos[who].x += v[0]; pos[who].y += v[1]; pos[who].facing = d; log.push(`step ${who} ${d}`); },
      async walkTo(who, x, y) { pos[who] = { ...pos[who], x, y }; log.push(`walkTo ${who} ${x},${y}`); },
      face(who, d) { if (pos[who]) pos[who].facing = d; log.push(`face ${who} ${d}`); }, where: (who) => (pos[who] ? { ...pos[who] } : null) },
    walk: { async enter(ref, from) { log.push(`enter ${typeof ref === 'string' ? ref : JSON.stringify(ref)} from ${from}`); await flush(); } },
    audio: { sound(id) { log.push('sound ' + id); }, loop(id) { log.push('loop ' + id); }, volume() {}, async ready() {} },
    pages: { async openCover(eng, a) { log.push('cover ' + JSON.stringify(a)); }, async openShop(eng, a) { log.push('shop ' + JSON.stringify(a)); }, async openBook(eng, a) { log.push('book ' + JSON.stringify(a)); } },
    battle: { result: 'won', async fight(foe, opts) { log.push(`fight ${foe} ${JSON.stringify(opts)}`); await flush(); return e.battle.result; }, active: () => false } };
  return e;
}
