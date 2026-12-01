// _ways.mjs - the made-up map and the Node engine the step tests of card V2DU (door-conditions) run on. Never used by game code.
// The map "ways" (8 x 5 cells, 16 px): row 0 is wall with two doors, "hut" at 2,0 (until flag-hut, shut hut-shut) and "shed" at 5,0
// (until flag-shed, no shut: shut and silent), both into the sample game's hall; rows 1..3 are floor; row 4 is wall. The exit "east"
// is column 7, rows 1..3 (to sample-yard#door, until flag-east, shut east-shut); the exit "west" is column 0, rows 1..3 (to
// sample-yard#door, no until). The block "fence" is cell 4,3 (until flag-fence, shut fence-shut). The spot "start" is 3,2.
// The game is the sample game (test/sample-game) with "ways" added to its maps and three `shut` lines added to its texts (the sample's
// own maps and lines are kept, so these tests still pass once the sample game uses `until` and `shut` itself).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';

export const SAMPLE = 'test/sample-game';
export const LINES = { 'hut-shut': 'The hut is barred from inside. (test hut)', 'east-shut': 'The east road is closed. (test east)',
  'fence-shut': 'A fence stands in the way. (test fence)' };
const W = 8, H = 5, T = 16;
const prop = (name, value) => ({ name, type: 'string', value });
const obj = (id, name, type, x, y, w, h, props) => ({ id, name, type, x: x * T, y: y * T, width: w * T, height: h * T, rotation: 0,
  visible: true, ...(props && props.length ? { properties: props } : {}) });

/** The map file "ways"; `edit(objects)` may change its objects before it is returned. */
export function waysTmj(edit) {
  const walk = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) walk.push(y === 0 ? ((x === 2 || x === 5) ? 4 : 2) : y === H - 1 ? 2 : 1);
  const objects = [
    obj(1, 'hut', 'door', 2, 0, 1, 1, [prop('out', '2,1'), prop('to', 'sample-hall#door'), prop('until', 'flag-hut'), prop('shut', 'hut-shut')]),
    obj(2, 'shed', 'door', 5, 0, 1, 1, [prop('out', '5,1'), prop('to', 'sample-hall#door'), prop('until', 'flag-shed')]),
    obj(3, 'east', 'exit', 7, 1, 1, 3, [prop('to', 'sample-yard#door'), prop('until', 'flag-east'), prop('shut', 'east-shut')]),
    obj(4, 'west', 'exit', 0, 1, 1, 3, [prop('to', 'sample-yard#door')]),
    obj(5, 'fence', 'block', 4, 3, 1, 1, [prop('until', 'flag-fence'), prop('shut', 'fence-shut')]),
    obj(6, 'start', 'spot', 3, 2, 1, 1, null),
  ];
  if (edit) edit(objects);
  return { type: 'map', version: '1.10', orientation: 'orthogonal', width: W, height: H, tilewidth: T, tileheight: T, infinite: false,
    properties: [prop('id', 'ways'), prop('name', 'Ways')],
    layers: [{ type: 'imagelayer', name: 'ground', image: '../../assets/maps/sample-hall.png' },
      { type: 'tilelayer', name: 'walk', width: W, height: H, data: walk },
      { type: 'objectgroup', name: 'places', objects }] };
}

const rd = (rel) => JSON.parse(fs.readFileSync(path.join(SAMPLE, rel), 'utf8'));
/** getJson over the sample game, with "ways" in game.json's maps, the test's `shut` lines added to texts.json's own, and `extra`
 * files ({path: json}). With `lines` null, texts.json is the sample's own. */
export function sampleFiles(extra = {}, lines = LINES) {
  return async (p) => {
    if (p in extra) return JSON.parse(JSON.stringify(extra[p]));
    const j = rd(p);
    if (p === 'data/game.json') j.maps = [...j.maps, 'ways'];
    if (p === rd('data/game.json').files.texts && lines) j.shut = { ...(j.shut || {}), ...lines };
    return j;
  };
}

export const use = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
const flush = () => new Promise((r) => setTimeout(r, 0));

/** A walk engine in Node: the real core files and the sample game's content, stand-ins that record what they are asked (log). */
export async function waysEngine(tmj = waysTmj()) {
  const Ct = await use('core/content.js'), Tl = await use('core/tiled.js'), St = await use('core/state.js');
  const getJson = sampleFiles({ 'data/maps/ways.tmj': tmj });
  const content = await Ct.loadContent(getJson);
  const log = [], pos = {};
  let cur = null, closed = new Set(), black = true, running = false;
  const e = { content, log, state: St.newState(content.game, content.srd && content.srd.rules),
    config: { SCREEN: { W: 320, H: 240 }, TILE: 16, WALK_MS: 1 },
    map: { async load(id) { log.push('load ' + id); cur = await Ct.loadMap(content, id, getJson); }, current: () => cur,
      setBlocks(names) { closed = new Set(names); log.push('blocks ' + names.join(',')); },
      solid(x, y) { const k = Tl.kindAt(cur, x, y); if (k === 'solid' || k === 'water') return true;
        for (const n of closed) if (cur.blocks[n].cells.some((c) => c.x === x && c.y === y)) return true; return false; } },
    actors: { async setPlaces() {}, async setThings() {}, at: () => null,
      async put(who, x, y, f) { pos[who] = { x, y, facing: f || 'down' }; },
      face(who, d) { if (pos[who]) pos[who].facing = d; },
      async step(who, d) { const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d]; pos[who].x += v[0]; pos[who].y += v[1]; log.push(`step ${d}`); },
      where: (who) => (pos[who] ? { ...pos[who] } : null) },
    fx: { async fade(d) { black = d === 'out'; }, overlay() {}, isBlack: () => black, fading: () => false },
    runner: { async run(steps) { running = true; log.push('run ' + JSON.stringify(steps)); await flush(); running = false; }, running: () => running },
    triggers: { fire() {}, async drain() {}, waiting: () => 0 },
    hud: { async show() {}, async refresh() {} },
    pages: { async openMenu() {} }, battle: { async fight() { return 'won'; }, active: () => false },
    rng: { chance: () => false, int: () => 0, next: () => 0.5 } };
  e.hero = () => pos[content.cast.hero.id];
  /** put the hero on "ways" at x, y facing f, the log emptied */
  e.at = async (x, y, f) => { await e.walk.enter({ map: 'ways', x, y, facing: f }, null); e.log.length = 0; };
  const Wk = await use('systems/walk.js');
  e.walk = Wk.createWalk(e);
  e.press = (k) => e.walk.mode.press(k);
  return e;
}
