// step 696 (systems/walk.js): node plans/v2-m4-a/tests/step-696.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-696: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-696: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
const WF = await import(pathToFileURL(asset('../tests/walkfix.mjs')).href);
const W = await load('systems/walk.js');
// the pack's encounter: {map: field, zone: wheat, when: armed, rate: 0.5, foes: [rat, bat], backdrop: plains}
const armed = (e) => { e.state.hero.worn.weapon = 'dagger'; };
let e = await WF.walkEngine(); let walk = await WF.onField(W, e); armed(e); e.intAnswer = 1;
let busyInFight = null; const f0 = e.battle.fight; e.battle.fight = async (...a) => { busyInFight = walk.busy(); return f0(...a); };
await walk.mode.press('right');   // 2,2 -> 3,2: into the wheat
must(e.log.includes('step rowan right'), 'the step itself happens as before');
must(same(e.chances, [0.5]), `after a step into a zone with a true encounter, the dice are asked: engine.rng.chance(rate) (asked ${JSON.stringify(e.chances)})`);
must(e.log.includes('int 2'), `the foe is drawn from its list: engine.rng.int(foes.length) (log: ${JSON.stringify(e.log)})`);
must(same(e.fights, [['bat', {backdrop: 'plains'}]]), `then engine.battle.fight(foe, {backdrop}) is awaited, with the entry's backdrop (fights: ${JSON.stringify(e.fights)})`);
must(e.log.indexOf('fight bat') > e.log.indexOf('step rowan right'), 'the fight starts after the step');
must(busyInFight === true && walk.busy() === false, 'busy() is true during the fight, false after');
const iF = e.log.indexOf('fight bat');
must(e.log.slice(iF).some((l) => l.startsWith('places ')), 'after the fight the walk refreshes (a lost fight may have moved him)');
must(e.state.at.x === 3 && e.state.at.y === 2, 'his place is kept as before (setAt after the step)');
// a step inside the zone where the dice say no
e.chances.length = 0; e.fights.length = 0; e.chanceAnswer = false;
await walk.mode.press('right');   // 3,2 -> 4,2
must(e.chances.length === 1 && e.fights.length === 0, 'when chance(rate) is false there is no fight');
// a step out of the zone
e.chances.length = 0; e.chanceAnswer = true;
await walk.mode.press('down'); await walk.mode.press('down'); await walk.mode.press('down');   // 4,2 -> 4,5? 4,5 is the wall: 4,3 4,4 then stop
await walk.mode.press('left'); await walk.mode.press('left'); // 4,4 -> 3,4 (zone) -> 2,4 (out)
const asked = e.chances.length; e.chances.length = 0; e.fights.length = 0;
await walk.mode.press('up');   // 2,4 -> 2,3: not in the zone
must(e.chances.length === 0 && e.fights.length === 0, 'a step outside every zone asks no dice');
// not armed: the encounter's when is false
e = await WF.walkEngine(); walk = await WF.onField(W, e);
await walk.mode.press('right');
must(e.chances.length === 0 && e.fights.length === 0, 'an encounter whose when is false (not armed) asks no dice and starts no fight');
// a turn that does not step (the wall) asks nothing
e = await WF.walkEngine(); walk = await WF.onField(W, e, 'field#corner'); armed(e);   // 1,4
await walk.mode.press('left');
must(e.chances.length === 0, 'a press that does not step (a wall) asks no dice');
// encounters(on)
e = await WF.walkEngine(); walk = await WF.onField(W, e); armed(e);
must(typeof walk.encounters === 'function', 'createWalk returns encounters(on) too (the hook\'s setEncounters)');
walk.encounters(false);
await walk.mode.press('right');
must(e.chances.length === 0 && e.fights.length === 0, 'encounters(false): no fights after steps');
walk.encounters(true);
await walk.mode.press('right');
must(e.chances.length === 1 && e.fights.length === 1, 'encounters(true): fights again');
} catch (e) { failed++; console.log(`FAIL step-696: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default|Math\.random/.test(src)) { failed++; console.log('FAIL step-696: systems/walk.js must not use Phaser, window, document, Math.random (the dice are engine.rng) or a default export'); }
console.log(failed ? 'FAIL step-696' : 'PASS step-696'); process.exit(failed ? 1 : 0);
