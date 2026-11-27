// walkfix.mjs - the engine a walk test of this card runs on in Node: the card's content (data/), the real core files of the build
// folder (core/tiled.js, core/content.js, core/story.js, core/state.js), and stand-ins that record what they are asked (log) for
// the map, the actors, the fades, the runner, the triggers, the HUD, the pages, the battle and the dice. Rowan starts on the test
// map "field" (8 x 6; the zone "wheat" covers cells 3..5, 1..4) at cell 2,2. Used by the step tests of this card; never by game code.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL, fileURLToPath } from 'node:url';
import { loadGame, flush } from './fakes.mjs';
const GAME = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'assets', 'game');
const use = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
export async function walkEngine() {
  const Ct = await use('core/content.js'), Tl = await use('core/tiled.js'), St = await use('core/state.js');
  const content = loadGame(GAME), log = [];
  const getJson = (p) => Promise.resolve(JSON.parse(fs.readFileSync(path.join(GAME, p), 'utf8')));
  let cur = null, black = true, waiting = 0, running = false;
  const pos = {};
  const e = { content, state: St.newState(content.game, content.srd.rules), log, chances: [], fights: [], chanceAnswer: true, intAnswer: 0,
    config: { SCREEN: { W: 320, H: 240 }, TILE: 16 },
    map: { async load(id) { log.push('load ' + id); cur = await Ct.loadMap(content, id, getJson); }, current: () => cur,
      setBlocks(n) { log.push('blocks ' + n.join(',')); }, solid: (x, y) => ['solid', 'water'].includes(Tl.kindAt(cur, x, y)) },
    actors: { async setPlaces(l) { log.push('places ' + l.map((p) => p.who).join(',')); }, async setThings(l) { log.push('things ' + l.map((t) => t.id).join(',')); },
      async put(who, x, y, f) { pos[who] = { x, y, facing: f || 'down' }; log.push(`put ${who} ${x},${y} ${f}`); },
      face(who, d) { if (pos[who]) pos[who].facing = d; log.push(`face ${who} ${d}`); },
      async step(who, d) { const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d]; pos[who].x += v[0]; pos[who].y += v[1]; log.push(`step ${who} ${d}`); },
      at: () => null, where: (who) => (pos[who] ? { ...pos[who] } : null), async setOutfit(k) { log.push('outfit ' + k); } },
    fx: { async fade(d) { log.push('fade ' + d); black = d === 'out'; }, overlay(def) { log.push('overlay ' + (def ? def.tint : null)); }, isBlack: () => black, fading: () => false },
    runner: { async run(steps) { running = true; log.push('run ' + JSON.stringify(steps)); await flush(); running = false; }, running: () => running },
    triggers: { fire(k, d) { log.push(`fire ${k} ${JSON.stringify(d)}`); }, async drain() { log.push('drain'); waiting = 0; }, waiting: () => waiting },
    hud: { async show(on) { log.push(on ? 'hud show' : 'hud hide'); }, async refresh() { log.push('hud refresh'); } },
    talk: { async say() {}, async choose() { return 0; }, async hint() {}, open: () => false },
    pages: {}, battle: null,
    rng: { chance(p) { e.chances.push(p); return e.chanceAnswer; }, int(n) { log.push('int ' + n); return e.intAnswer; }, next: () => 0.5 },
    setWaiting(n) { waiting = n; } };
  e.pages.openMenu = async (eng) => { log.push('menu open' + (eng === e ? '' : ' (not given the engine)')); await flush(); log.push('menu closed'); };
  e.battle = { async fight(foe, opts) { e.fights.push([foe, opts]); log.push('fight ' + foe); await flush(); return 'won'; }, active: () => false };
  return e;
}
// the walk on the field: entered at "field#start" (2,2), the log emptied
export async function onField(W, e, ref = 'field#start') { const walk = W.createWalk(e); e.walk = walk; await walk.enter(ref, null); e.log.length = 0; return walk; }
