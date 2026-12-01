// step 861 (systems/walk.js: after a random fight, fire win, level and hurt): node plans/v2-tip-triggers/tests/step-861.mjs   (exit 0 = pass)
// Node: the real walk on the real Brindlemere map, a stand-in engine whose battle.fight changes the hero as told and returns a result;
// engine.triggers.fire is recorded. After `await engine.battle.fight(...)` in the encounter check: 'win' {foe} when the result is
// 'won'; 'level' {level} when the hero's level went up in the fight; 'hurt' {} when the result is not 'lost' and hp * 2 <= max HP
// (core/hero.js derive(...).maxHp; hp null means full).
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-861: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-861: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const tiled = await load('core/tiled.js');
const H = await load('core/hero.js');
const ST = await load('core/state.js');
const W = await load('systems/walk.js');
const rd = (f) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), f), 'utf8'));
const map = tiled.parseMap(rd('data/maps/brindlemere.tmj'));
const rules = rd('data/srd/rules.json'); const items = Object.fromEntries((rd('data/items.json').list || []).map((i) => [i.id, i]));
// a walk cell next to a wheat cell, stepping into it
const wheat = []; for (const z of map.zones.wheat || []) for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) wheat.push({x, y});
let from = null, dir = null;
for (const c of wheat) { for (const [d, dx, dy] of [['up', 0, 1], ['down', 0, -1], ['left', 1, 0], ['right', -1, 0]]) { const x = c.x + dx, y = c.y + dy;
  if (!from && tiled.kindAt(map, x, y) === 'walk' && tiled.kindAt(map, c.x, c.y) === 'walk' && !wheat.some((w) => w.x === x && w.y === y)) { from = {x, y}; dir = d; } } }
must(!!from, `set-up: a walk cell beside the wheat (wheat cells ${wheat.length})`);
function engineFor(outcome) {
  const rowan = {x: from.x, y: from.y, facing: dir};
  const hero = ST.newState(rd('data/game.json'), rules).hero;   // the real new hero
  const e = {fired: [], ran: [],
    config: {WALK_MS: 180, TILE: 16},
    map: {current: () => map, setBlocks() {}, solid: (x, y) => { const k = tiled.kindAt(map, x, y); return k !== 'walk' && k !== 'door'; }, async load() {}},
    actors: {where: (id) => (id === 'rowan' ? {...rowan} : null), at: () => null, face(id, d) { rowan.facing = d; }, async setPlaces() {}, async setThings() {}, async put() {},
      async step(who, d) { rowan.x += {left: -1, right: 1}[d] || 0; rowan.y += {up: -1, down: 1}[d] || 0; }},
    fx: {overlay() {}, isBlack: () => false, async fade() {}},
    rng: {chance: () => true, int: () => 0, next: () => 0},
    content: {cast: {hero: {id: 'rowan'}}, maps: {brindlemere: map}, overlays: {}, items, srd: {rules}, pack: {places: [], things: [], talks: {}, quests: {}, gates: [], locks: [], triggers: [],
      encounters: [{map: 'brindlemere', zone: 'wheat', rate: 1, foes: ['rat']}]}},
    state: {flags: [], quests: {}, notes: {}, used: [], bag: {}, gold: 0, hero, at: {map: 'brindlemere', ...from, facing: dir}, seen: {lines: {}}},
    battle: {async fight(foe) { outcome(hero); return outcome.result; }},
    triggers: {fire(kind, detail) { e.fired.push([kind, detail]); }, async drain() {}, waiting: () => false},
    runner: {running: () => false, async run(s) { e.ran.push(s); }},
    pages: {async openMenu() {}}, input: {down: () => false}};
  e.walk = W.createWalk(e);
  return e;
}
const max = (hero) => H.derive(hero, items, rules).maxHp;
const cases = [
  ['won, no level, unhurt', Object.assign((h) => {}, {result: 'won'}), [['win', {foe: 'rat'}]]],
  ['won with a level', Object.assign((h) => { h.level = 2; }, {result: 'won'}), [['win', {foe: 'rat'}], ['level', {level: 2}]]],
  ['won, at half HP', Object.assign((h) => { h.hp = Math.floor(max(h) / 2); }, {result: 'won'}), [['win', {foe: 'rat'}], ['hurt', {}]]],
  ['fled, at 1 HP', Object.assign((h) => { h.hp = 1; }, {result: 'fled'}), [['hurt', {}]]],
  ['lost', Object.assign((h) => { h.hp = 0; }, {result: 'lost'}), []]];
if (from) for (const [name, outcome, want] of cases) {
  const e = engineFor(outcome);
  await e.walk.mode.press(dir);
  const got = e.fired.filter(([k]) => ['win', 'level', 'hurt'].includes(k));
  must(J(got) === J(want), `${name}: fires ${J(want)} (got ${J(got)})`);
}
} catch (x) { failed++; console.log(`FAIL step-861: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-861' : 'PASS step-861'); process.exit(failed ? 1 : 0);
