// step 703 (hook.js): node plans/v2-m4-a/tests/step-703.mjs   (in the build folder; exit 0 = pass; Node, with a pretend window)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-703: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-703: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
const HF = await import(pathToFileURL(asset('../tests/hookfix.mjs')).href);
const Hr = await load('core/hero.js'), St = await load('core/state.js');
const H = await load('hook.js');
const e = await HF.hookEngine();
H.installHook(e);
const g = window.__game;
must('player' in g && 'gold' in g, 'keep the members of part 2');
const a = g.actions;
must(a && typeof a === 'object', 'window.__game.actions is an object');
for (const f of ['move', 'pressA', 'pressB', 'pressStart', 'addItem', 'addGold', 'grantXp', 'equip', 'setFlag', 'setQuest']) must(a && typeof a[f] === 'function', `actions.${f} is a function`);
// the keys: the same as a press
const got = []; e.input.push({name: 'walk', press: (k) => got.push(k)});
const r1 = a.move('left'); a.pressA(); a.pressB(); a.pressStart();
must(same(got, ['left', 'a', 'b', 'start']), `move(dir), pressA, pressB, pressStart hand the action to the top mode through engine.input.press (got ${JSON.stringify(got)})`);
must(r1 === true, 'they return true');
// set-ups on the bag and the hero
must(a.addItem('potion-of-healing', 2) === true && e.state.bag['potion-of-healing'] === 2, 'addItem(id, n) adds n to the bag (bag.add) and returns true');
must(a.addItem('rapier') === true && e.state.bag.rapier === 1, 'n defaults to 1');
must(a.addItem('nope') === false && !('nope' in e.state.bag), 'an id the items table lacks: false, nothing added');
must(e.log.includes('hud refresh'), 'a set-up that changes what the HUD shows refreshes it');
must(a.addGold(10) === true && e.state.gold === 25, 'addGold(n) adds gold (bag.addGold) and returns its answer');
must(a.addGold(-100) === false && e.state.gold === 25, 'gold never below 0: false, no change');
const lv = a.grantXp(300);
must(lv === 1 && e.state.hero.level === 2 && e.state.hero.xp === 300, `grantXp(n): hero.grantXp, returning the levels gained (got ${lv}, level ${e.state.hero.level})`);
// equip
e.log.length = 0;
must(a.equip('rapier') === true && e.state.hero.worn.weapon === 'rapier' && !e.state.bag.rapier, 'equip(id) wears it from the bag (bag.wear) and returns true');
const want = Hr.outfit(e.state.hero, e.content.items, e.content.cast);
must(e.log.includes('outfit ' + want), `and sets Rowan's outfit: engine.actors.setOutfit(hero.outfit(...)) (log: ${JSON.stringify(e.log)})`);
must(e.log.includes('fire wear {"item":"rapier"}'), 'and fires the wear triggers: engine.triggers.fire("wear", {item})');
must(a.equip('dagger') === false, 'something not in the bag: false');
must(a.equip('potion-of-healing') === false && e.state.bag['potion-of-healing'] === 2, 'something that cannot be worn: false, nothing changed');
// story set-ups
e.log.length = 0;
must(a.setFlag('morning') === true && e.state.flags.includes('morning'), 'setFlag(flag) sets it (state.setFlag)');
must(e.log.includes('refresh'), 'and the walk works the map out again (engine.walk.refresh)');
must(a.setQuest('lost-things', 'on') === true && St.questStatus(e.state, 'lost-things') === 'on', 'setQuest(id, to) moves the quest (state.moveQuest)');
a.setQuest('lost-things', 'advance'); must(St.questStage(e.state, 'lost-things') === 1, 'advance works');
} catch (e) { failed++; console.log(`FAIL step-703: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'hook.js'), 'utf8');
if (/\bPhaser\b|export default|from '\.\.?\/(systems|pages|gfx)\//.test(src)) { failed++; console.log('FAIL step-703: hook.js may import only core files (no Phaser, systems, pages, gfx) and has no default export'); }
console.log(failed ? 'FAIL step-703' : 'PASS step-703'); process.exit(failed ? 1 : 0);
