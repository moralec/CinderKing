// step 704 (hook.js): node plans/v2-m4-a/tests/step-704.mjs   (in the build folder; exit 0 = pass; Node, with a pretend window)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-704: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-704: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const tick = () => new Promise((r) => setImmediate(r));
try {
const HF = await import(pathToFileURL(asset('../tests/hookfix.mjs')).href);
const Sv = await load('core/store.js');
const H = await load('hook.js');
const e = await HF.hookEngine();
H.installHook(e);
const a = window.__game.actions;
for (const f of ['move', 'addItem', 'equip', 'setQuest']) must(a && typeof a[f] === 'function', `keep actions.${f} (step 704)`);
for (const f of ['travel', 'forceBattle', 'startBattle', 'setEncounters', 'forceDefeat', 'save', 'load']) must(a && typeof a[f] === 'function', `actions.${f} is a function`);
// travel
const pt = a.travel('brindlemere#rowan');
must(pt && typeof pt.then === 'function', 'travel returns a promise');
must((await pt) === true && e.log.includes('enter brindlemere#rowan from field'), `travel(place): engine.walk.enter(place, the current map's id), resolving true (log: ${JSON.stringify(e.log)})`);
// battles
e.log.length = 0;
must(a.forceBattle('rat') === true, 'forceBattle(foe) returns true at once (the fight goes on with keys)');
await tick();
must(e.log.includes('fight rat {}'), `and starts engine.battle.fight(foe, {}) without waiting for it (log: ${JSON.stringify(e.log)})`);
must(a.forceBattle('dragon') === false && !e.log.some((l) => l.includes('dragon')), 'a foe not in data/srd/monsters.json: false, no fight');
must(a.startBattle('bat', {boss: true, as: 'the Night Bat'}) === true, 'startBattle(foe, opts) returns true');
await tick();
must(e.log.includes('fight bat {"boss":true,"as":"the Night Bat"}'), 'and passes its opts to engine.battle.fight');
must(a.setEncounters(false) === true && e.log.includes('encounters false'), 'setEncounters(on): engine.walk.encounters(on)');
must(a.forceDefeat('robbed') === true && e.log.includes('force robbed'), 'forceDefeat(outcome): engine.defeat.force(outcome)');
// save and load
e.state.gold = 77; e.state.flags.push('morning'); e.rng.next(); e.rng.next();
const seed = e.rng.seed();
must(a.save() === true, 'save() writes the save and returns true');
must(Sv.hasSave(e.storage, e.content), 'save() writes through core/store.js writeSave into engine.storage');
const stored = Sv.readSave(e.storage, e.content);
must(stored && stored.state.gold === 77 && stored.state.rng === seed, `the save holds the state, with the dice's seed now (state.rng = engine.rng.seed()) (rng ${stored && stored.state.rng}, wanted ${seed})`);
must(typeof stored.state.saved === 'string' && !isNaN(Date.parse(stored.state.saved)), 'saved with the time now as an ISO date');
e.state.gold = 1; e.state.flags.length = 0; e.log.length = 0; const old = e.state;
const pl = a.load();
must(pl && typeof pl.then === 'function', 'load returns a promise');
must((await pl) === true && e.state !== old && e.state.gold === 77 && e.state.flags.includes('morning'), 'load() reads the save into engine.state and resolves true');
must(e.rng.seed() === seed, 'the dice go on from the saved seed');
must(e.log.some((l) => l.startsWith('enter {"map":"field"')), `and enters the saved place: engine.walk.enter(state.at, null) (log: ${JSON.stringify(e.log)})`);
e.storage.removeItem(e.content.game.save_key);
must((await a.load()) === false, 'load() with no save resolves false');
} catch (e) { failed++; console.log(`FAIL step-704: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'hook.js'), 'utf8');
if (/\bPhaser\b|export default|from '\.\.?\/(systems|pages|gfx)\/|localStorage/.test(src)) { failed++; console.log('FAIL step-704: hook.js may import only core files (no Phaser, systems, pages, gfx), saves only through engine.storage, has no default export'); }
console.log(failed ? 'FAIL step-704' : 'PASS step-704'); process.exit(failed ? 1 : 0);
