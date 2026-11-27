// step 702 (hook.js): node plans/v2-m4-a/tests/step-702.mjs   (in the build folder; exit 0 = pass; Node, with a pretend window)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-702: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-702: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
const HF = await import(pathToFileURL(asset('../tests/hookfix.mjs')).href);
const Hr = await load('core/hero.js'), Bg = await load('core/bag.js'), Sy = await load('core/story.js'), St = await load('core/state.js');
const H = await load('hook.js');
const e = await HF.hookEngine();
H.installHook(e);
const g = window.__game;
for (const k of ['ready', 'idle', 'mode', 'screen']) must(k in g, `window.__game keeps "${k}" (part 1)`);
must(typeof g.drawn === 'function', 'window.__game keeps drawn()');
// player
must(same(g.player, {x: 2, y: 2, map: 'field', facing: 'down'}), `player is {x, y, map, facing} from engine.state.at (got ${JSON.stringify(g.player)})`);
St.setAt(e.state, 'brindlemere', 9, 9, 'up');
must(same(g.player, {x: 9, y: 9, map: 'brindlemere', facing: 'up'}), 'player is read each time (a getter), never copied once');
g.player.x = 1; must(e.state.at.x === 9, 'changing what the hook gave changes nothing in the game');
// party, inventory, gold
e.state.hero.worn.weapon = 'dagger'; e.state.bag['potion-of-healing'] = 2; e.state.gold = 12.5;
const d = Hr.derive(e.state.hero, e.content.items, e.content.srd.rules);
const p = g.party;
must(Array.isArray(p) && p.length === 1, 'party is a list of one: Rowan');
must(p[0] && p[0].name === 'Rowan' && p[0].level === 1 && p[0].xp === 0 && p[0].hp === d.maxHp && p[0].maxHp === d.maxHp && p[0].ac === d.ac && p[0].attack === d.attack && p[0].damage === d.damage && p[0].xpNext === d.xpNext,
  `party[0] is {name, level, xp, hp, maxHp, ac, attack, damage, xpNext} by hero.derive (hp = maxHp while hero.hp is null) (got ${JSON.stringify(p[0])})`);
e.state.hero.hp = 4; must(g.party[0].hp === 4, 'hp is hero.hp once set');
must(same(g.inventory, Bg.rows(e.state, e.content.items)), `inventory is bag.rows(state, items) (got ${JSON.stringify(g.inventory)})`);
must(g.gold === 12.5, 'gold is engine.state.gold, exact');
// battle
must(same(g.battle, {active: false, log: [], lastRoll: null, result: null}), `battle is engine.battle.view() (got ${JSON.stringify(g.battle)})`);
e.battle.setView({active: true, log: ['Rat attacks!'], lastRoll: 15, result: null});
must(g.battle.active === true && g.battle.lastRoll === 15 && same(g.battle.log, ['Rat attacks!']), 'battle follows the battle');
// menu, dialogue
must(g.menuOpen === false, 'menuOpen is false when no page is on top');
e.input.push({name: 'page:items', press() {}});
must(g.menuOpen === true, 'menuOpen is true when the top mode is a page ("page:...")');
e.input.pop(e.input.top());
must(same(g.menuOptions, ['Items', 'Gear', 'Party', 'Quest', 'Save']), `menuOptions are the words of layouts.menu.entries in texts.menu (got ${JSON.stringify(g.menuOptions)})`);
must(g.dialogueOpen === false, 'dialogueOpen is engine.talk.open()'); e.talk.setOpen(true); must(g.dialogueOpen === true, 'dialogueOpen follows the talk box');
// quests, start, places, flags, credits
St.moveQuest(e.state, 'lost-things', 'on');
must(same(g.journal, Sy.journal(e.content.pack, e.state).quests), `journal is story.journal(pack, state).quests (got ${JSON.stringify(g.journal)})`);
must(Object.values(g.quests || {}).every((q) => 'stage' in q && 'done' in q), `quests stays id -> {stage, done} (step 607; the suite reads it) (got ${JSON.stringify(g.quests)})`);
must(same(g.start, e.content.game.start), 'start is the manifest\'s start'); g.start.gold = 0; must(e.content.game.start.gold === 15, 'a copy');
// places on brindlemere: Elder Maren at maren-door, Pella at pond-bench
const pl = g.places;
must(Array.isArray(pl) && pl.length === 2 && pl.every((x) => typeof x.who === 'string' && Number.isInteger(x.x) && Number.isInteger(x.y) && typeof x.facing === 'string'), `places is who stands where now on the current map: [{who, x, y, facing}] (got ${JSON.stringify(pl)})`);
must(pl.some((x) => x.who === 'pella-thrushcombe' && x.facing === 'left'), 'with the facing from the pack');
St.setFlag(e.state, 'storm-night');
must(!g.places.some((x) => x.who === 'elder-maren'), 'places follow the story (Maren is off the map on the storm night)');
must(same(g.flags, ['storm-night']), 'flags are the set flags'); g.flags.push('x'); must(e.state.flags.length === 1, 'a copy');
must(same(g.credits, e.content.texts.credits), 'credits are texts.credits');
} catch (e) { failed++; console.log(`FAIL step-702: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'hook.js'), 'utf8');
if (/\bPhaser\b|export default|from '\.\.?\/(systems|pages|gfx)\//.test(src)) { failed++; console.log('FAIL step-702: hook.js may import only core files (no Phaser, systems, pages, gfx) and has no default export'); }
console.log(failed ? 'FAIL step-702' : 'PASS step-702'); process.exit(failed ? 1 : 0);
