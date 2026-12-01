// _people.mjs - the made-up map and the Node engines the step tests of card V2PE (behaviour-pieces, R4b) run on. Never used by game code.
// The map "yard" (9 x 7 cells, 16 px): row 0 is wall with a door "gate" at 2,0 (into the sample game's hall); rows 1..5 are floor but
// the solid cell 2,2; row 6 is wall; the exit "east" is column 8, rows 1..5 (to the sample game's yard), and the exit "hole" is the
// one cell 7,3. The zone "pen" is two rectangles, 1,0..5,3 and 5,3..7,3 (22 cells: it holds the door, the solid cell and the hole,
// which a wanderer must never step on). The zone "pool" (1,5..3,5) is read by an encounter in the tests of step 948. Spots: "start"
// 6,2, "post" 3,2, "corner" 1,4.
// The game is the sample game (test/sample-game) with "yard" added to its maps; nothing outside the engine is read.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';

export const SAMPLE = 'test/sample-game';
export const use = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
export const HERE = path.dirname(new URL(import.meta.url).pathname);
const W = 9, H = 7, T = 16;
const prop = (name, value) => ({ name, type: 'string', value });
const obj = (id, name, type, x, y, w, h, props) => ({ id, name, type, x: x * T, y: y * T, width: w * T, height: h * T, rotation: 0,
  visible: true, ...(props && props.length ? { properties: props } : {}) });

/** The map file "yard"; `edit(objects)` may change its objects before it is returned. */
export function yardTmj(edit) {
  const walk = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) walk.push(y === 0 ? (x === 2 ? 4 : 2) : y === H - 1 ? 2 : (x === 2 && y === 2) ? 2 : 1);
  const objects = [
    obj(1, 'gate', 'door', 2, 0, 1, 1, [prop('out', '2,1'), prop('to', 'sample-hall#door')]),
    obj(2, 'east', 'exit', 8, 1, 1, 5, [prop('to', 'sample-yard#door')]),
    obj(3, 'hole', 'exit', 7, 3, 1, 1, [prop('to', 'sample-yard#door')]),
    obj(4, 'pen', 'zone', 1, 0, 5, 4, null),
    obj(5, 'pen', 'zone', 5, 3, 3, 1, null),
    obj(6, 'pool', 'zone', 1, 5, 3, 1, null),
    obj(7, 'start', 'spot', 6, 2, 1, 1, null),
    obj(8, 'post', 'spot', 3, 2, 1, 1, null),
    obj(9, 'corner', 'spot', 1, 4, 1, 1, null),
  ];
  if (edit) edit(objects);
  return { type: 'map', version: '1.10', orientation: 'orthogonal', width: W, height: H, tilewidth: T, tileheight: T, infinite: false,
    properties: [prop('id', 'yard'), prop('name', 'Yard')],
    layers: [{ type: 'imagelayer', name: 'ground', image: '../../assets/maps/sample-hall.png' },
      { type: 'tilelayer', name: 'walk', width: W, height: H, data: walk },
      { type: 'objectgroup', name: 'places', objects }] };
}

const rd = (rel) => JSON.parse(fs.readFileSync(path.join(SAMPLE, rel), 'utf8'));
/** getJson over the sample game, with "yard" in game.json's maps and `extra` files ({path: json}). */
export function sampleFiles(extra = {}) {
  return async (p) => {
    if (p in extra) return JSON.parse(JSON.stringify(extra[p]));
    if (p === 'data/maps/yard.tmj') return yardTmj();
    const j = rd(p);
    if (p === 'data/game.json') j.maps = [...j.maps, 'yard'];
    return j;
  };
}

/** A card asset of this folder (JSON). */
export const asset = (name) => JSON.parse(fs.readFileSync(path.join(HERE, name), 'utf8'));

/**
 * The talk cases of a frozen pack (tests/talks-P.json, tests/talks-S.json: the talks and quests of CinderKing's Prologue and of the
 * sample game, 1 Dec): for each person and each of their talks, the pack with that one talk (its `when` taken off), under the two
 * pick rules ("first": the first reply each time, "last": the last one, as B does); a talk with `turn` is pressed three times.
 */
export function talkCases(file) {
  const fx = asset(file), out = [];
  for (const [who, list] of Object.entries(fx.talks)) list.forEach((t, i) => {
    const one = { ...t }; delete one.when;
    for (const rule of ['first', 'last']) out.push({ name: `${file} ${who} #${i} ${rule}`, who, rule, presses: t.turn ? 3 : 1,
      pack: { places: [], things: [], talks: { [who]: [one] }, quests: fx.quests } });
  });
  return out;
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const micro = async () => { for (let i = 0; i < 25; i++) await null; };

/**
 * A talk engine in Node: the sample game's content with the case's pack, the map "yard", the hero (the cast's) at 3,3 facing up and
 * the person at 3,2 facing left; stand-ins record what they are asked in `log`: face, talk.say, talk.choose (answered by the case's
 * rule; after 10 choices in one talk, a reply that leaves, else the last; after 30, it throws), runner.run, and hud.refresh as
 * "afterScript" (the walk's afterScript ends with it). game.json `xp_first.person` is 7, so the first talk's XP shows as a run.
 */
export async function talkEngine(c) {
  const Ct = await use('core/content.js'), St = await use('core/state.js');
  const getJson = sampleFiles();
  const content = await Ct.loadContent(getJson);
  content.pack = JSON.parse(JSON.stringify(c.pack));
  content.game = { ...content.game, xp_first: { person: 7, thing: 0 } };
  const yard = await Ct.loadMap(content, 'yard', getJson);
  const log = [], pos = {}, hero = content.cast.hero.id;
  let chosen = 0;
  const pagesText = (pages) => (pages || []).map((p) => (typeof p === 'string' ? p : JSON.stringify(p)));
  const e = { content, log, state: St.newState(content.game, content.srd && content.srd.rules),
    config: { SCREEN: { W: 320, H: 240 }, TILE: 16, WALK_MS: 1 },
    map: { async load() {}, current: () => yard, setBlocks() {}, solid: () => false },
    actors: { async setPlaces() {}, async setThings() {},
      at: (x, y) => { for (const [w, p] of Object.entries(pos)) if (w !== hero && p.x === x && p.y === y) return { kind: 'person', id: w, solid: true }; return null; },
      async put(who, x, y, f) { pos[who] = { x, y, facing: f || 'down' }; },
      face(who, d) { log.push(`face ${who} ${d}`); if (pos[who]) pos[who].facing = d; },
      async step() {}, where: (who) => (pos[who] ? { ...pos[who] } : null) },
    fx: { async fade() {}, overlay() {}, isBlack: () => false, fading: () => false },
    runner: { async run(steps) { log.push('run ' + JSON.stringify(steps)); await flush(); }, running: () => false },
    talk: {
      async say(pages, who, mood, opts) { log.push(`say ${who}/${mood}${opts ? ' ' + JSON.stringify(opts) : ''}: ${pagesText(pages).join(' | ')}`); await flush();
        return !(opts && opts.skip && c.rule === 'last'); },
      async choose(ask, replies, who, mood) {
        chosen++;
        if (chosen > 30) throw new Error('more than 30 choices in one talk');
        let i = c.rule === 'first' ? 0 : replies.length - 1;
        if (chosen > 10) { const t = (content.pack.talks[c.who] || [])[0] || {}; const lv = (t.replies || []).filter((r) => r.leave).map((r) => r.say); const k = replies.findIndex((s) => lv.includes(s)); i = k >= 0 ? k : replies.length - 1; }
        log.push(`choose ${who}/${mood}: ${ask == null ? '-' : pagesText([ask])[0]} [${replies.join(' / ')}] -> ${i}`); await flush(); return i; } },
    hud: { async show() {}, async refresh() { log.push('afterScript'); } },
    pages: { async openMenu() {} }, battle: { async fight() { return 'won'; }, active: () => false },
    rng: { chance: () => false, int: () => 0, next: () => 0.5 } };
  pos[hero] = { x: 3, y: 3, facing: 'up' };
  pos[c.who] = { x: 3, y: 2, facing: 'left' };
  e.newTalk = () => { chosen = 0; };
  return e;
}

/**
 * talkTo's own hooks on a talk engine, doing what the walk's do: `first` names the talk; `afterScript` gives the first talk's XP
 * once per person (game.json xp_first, as the walk's firstXp), then "afterScript" is logged (where the walk's hud.refresh logs it).
 */
export function walkHooks(e) {
  let pending = null;
  const given = new Set();
  return {
    first: (kind, id) => { pending = { kind, id }; },
    afterScript: async () => {
      const f = pending; pending = null;
      if (f && !given.has(f.kind + ':' + f.id)) { given.add(f.kind + ':' + f.id); await e.runner.run([{ give: [], xp: e.content.game.xp_first[f.kind] }]); }
      await e.hud.refresh();
    },
  };
}

/**
 * A people engine in Node: a clock moved by the test (`e.advance(ms)`), stand-in actors whose step moves the cell at once and ends
 * after `ms` by that clock, the sample game's content on the map "yard" (zones "pen" and "pool"), a stand-in walk (`e.walkBusy`), runner
 * (`e.running`) and input (`e.top`: 'walk' or another mode). cast.json gets `wander.pause_ms` [`lo`, `hi`].
 */
export async function peopleEngine({ lo = 400, hi = 900, walkMs = 180, wander = true } = {}) {
  const Ct = await use('core/content.js'), St = await use('core/state.js'), Ck = await use('core/clock.js');
  const getJson = sampleFiles();
  const content = await Ct.loadContent(getJson);
  if (wander) content.cast = { ...content.cast, wander: { pause_ms: [lo, hi] } };
  const yard = await Ct.loadMap(content, 'yard', getJson);
  let now = 0, cur = yard;
  const clock = Ck.makeClock(() => now);
  const log = [], pos = {}, hero = content.cast.hero.id;
  const V = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const Tl = await use('core/tiled.js');
  const walkMode = { name: 'walk', press: async () => {}, busy: () => false };
  const e = { content, log, pos, clock, state: St.newState(content.game, content.srd && content.srd.rules),
    config: { SCREEN: { W: 320, H: 240 }, TILE: 16, WALK_MS: walkMs },
    walkBusy: false, running: false, top: 'walk',
    map: { current: () => cur, solid: (x, y) => Tl.kindAt(cur, x, y) !== 'walk' && Tl.kindAt(cur, x, y) !== 'door' },
    actors: {
      async setPlaces(list) { log.push('setPlaces ' + list.map((p) => `${p.who}@${p.x},${p.y},${p.facing}`).join(' '));
        for (const w of Object.keys(pos)) if (w !== hero && !list.some((p) => p.who === w)) delete pos[w];
        for (const p of list) pos[p.who] = { x: p.x, y: p.y, facing: p.facing ?? 'down' }; },
      async put(who, x, y, f) { if (x === null) delete pos[who]; else pos[who] = { x, y, facing: f || 'down' }; },
      face(who, d) { if (pos[who]) pos[who].facing = d; },
      at: (x, y) => { for (const [w, p] of Object.entries(pos)) if (p.x === x && p.y === y) return { kind: 'person', id: w, solid: true }; return null; },
      where: (who) => (pos[who] ? { ...pos[who] } : null),
      async step(who, d, ms) {
        if (!pos[who]) throw new Error(who + ' is not on the map');
        const p = pos[who]; p.x += V[d][0]; p.y += V[d][1]; p.facing = d;
        log.push(`step ${who} ${d} to ${p.x},${p.y} at ${now} for ${ms}`);
        await clock.after(ms ?? walkMs);
        log.push(`stepped ${who} at ${now}`);
      } },
    runner: { running: () => e.running },
    input: { top: () => (e.top === 'walk' ? e.walk.mode : e.top ? { name: e.top } : null) },
  };
  e.walk = { busy: () => e.walkBusy, mode: walkMode };
  e.hero = hero;
  e.setMap = (m) => { cur = m; };
  /** move the clock on by ms, one millisecond at a time, letting every promise run at each */
  e.advance = async (ms) => { for (let i = 0; i < ms; i++) { now++; clock.tick(); await micro(); } };
  e.now = () => now;
  /** move the clock on until the promise settles (at most `max` ms); its value, or it throws */
  e.until = async (promise, max = 20000) => {
    let done = false, val, err;
    promise.then((v) => { done = true; val = v; }, (x) => { done = true; err = x; });
    for (let i = 0; i < max && !done; i++) { now++; clock.tick(); await micro(); }
    if (!done) throw new Error('still waiting after ' + max + ' ms');
    if (err) throw err;
    return val;
  };
  return e;
}

/**
 * The people engine with the real walk (systems/walk.js) and the real people (systems/people.js, as engine.people): the pack's places
 * and talks are the test's, the maps "yard" and the sample game's hall; the runner records each script (`run ...`) and is running
 * while it does; a fade, the HUD and the things are stand-ins. `e.press(k)` presses a key and moves the clock until it is done.
 * `people: false`: no engine.people (a test's stand-in engine, as the walk's older fixtures make it).
 */
export async function walkPeopleEngine({ places, talks, lo = 400, hi = 900, walkMs = 180, people = true }) {
  const e = await peopleEngine({ lo, hi, walkMs });
  const Ct = await use('core/content.js'), Tl = await use('core/tiled.js');
  const getJson = sampleFiles();
  e.content.pack = { ...e.content.pack, places, talks, things: [], gates: [], locks: [], lights: [], patches: [], encounters: [], triggers: [] };
  let cur = e.map.current(), closed = new Set(), black = false;
  e.setMap = (m) => { cur = m; };
  e.map = { async load(id) { e.log.push('load ' + id); cur = await Ct.loadMap(e.content, id, getJson); }, current: () => cur,
    setBlocks(names) { closed = new Set(names); },
    solid(x, y) { const k = Tl.kindAt(cur, x, y); if (k === 'solid' || k === 'water') return true;
      for (const n of closed) if (cur.blocks[n].cells.some((c) => c.x === x && c.y === y)) return true; return false; } };
  e.actors.setThings = async () => {};
  e.fx = { async fade(d) { black = d === 'out'; }, overlay() {}, isBlack: () => black, fading: () => false };
  e.runner = { async run(steps) { e.running = true; e.log.push('run ' + JSON.stringify(steps)); await micro(); e.running = false; }, running: () => e.running };
  e.hud = { async show() {}, async refresh() {} };
  e.pages = { async openMenu() {} };
  e.rng = { chance: () => false, int: () => 0, next: () => 0.5 };
  const People = await use('systems/people.js'), Wk = await use('systems/walk.js');
  if (people) e.people = People.createPeople(e);
  e.walk = Wk.createWalk(e);
  e.top = 'walk';
  e.press = (k) => e.until(e.walk.mode.press(k));
  e.enter = (ref) => e.until(e.walk.enter(ref, null));
  return e;
}
