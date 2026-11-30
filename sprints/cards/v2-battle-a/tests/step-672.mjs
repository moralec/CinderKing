// step 672 (systems/battle.js): node plans/v2-battle-a/tests/step-672.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-672: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-672: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-battle-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const M = await import(pathToFileURL(asset('../tests/mk.mjs')).href);
const B = await load('systems/battle.js'); const parts = await load('pages/parts.js');
const L = JSON.parse(fs.readFileSync(asset('game/data/battle.json'), 'utf8')).lines;
const T = JSON.parse(fs.readFileSync(asset('game/data/texts.json'), 'utf8')).battle;
const is = (kind, s) => L[kind].some((x) => M.tpl(x).test(s));
const start = async (seed, foe, opts, set) => { const e = await M.mkEngine({seed, parts}); e.state.hero.worn = {weapon: 'rapier'}; if (set) set(e);
  const b = B.createBattle(e); b.fight(foe, opts); for (let i = 0; i < 10; i++) await F.flush(); return {e, b}; };
// Item with nothing to drink
let {e, b} = await start(3, 'giant-rat', {}, (x) => { x.state.bag = {torch: 1}; });
await F.keys(e.input, 'down', 'a');
must(M.textAt(e, 12, 195) && M.textAt(e, 12, 195).str === T.none, `Item with no potion in the bag: the log says texts.battle.none (got ${M.textAt(e, 12, 195) && M.textAt(e, 12, 195).str})`);
must(b.view().log.length === 1 && e.input.top().name === 'battle', 'and it is not a turn: nothing is told to view().log, the foe does not answer');
await F.keys(e.input, 'up'); must(M.textAt(e, 245, 141) && M.textAt(e, 245, 141).str === '>Attack', 'the command menu still works after it');
// Item with potions: the list in the log panel, B backs out, A drinks
({e, b} = await start(3, 'giant-rat', {}, (x) => { x.state.bag = {'potion-of-healing': 2, torch: 1}; x.state.hero.hp = 3; }));
await F.keys(e.input, 'down', 'a');
const row0 = M.textAt(e, 12, 195);
must(row0 && row0.str === '>Potion of Healing x2', `Item lists the potions of the bag in the log panel at log.at, "<name> x<count>" with the cursor (got ${row0 && JSON.stringify(row0.str)})`);
must(!M.pageText(e).some((h) => /Torch/.test(h.str)), 'only potions are listed (kind "potion")');
await F.keys(e.input, 'b');
must(!M.pageText(e).some((h) => /Potion of Healing/.test(h.str)) && e.input.top().name === 'battle', 'B closes the list and goes back to the commands (no turn)');
must(b.view().log.length === 1 && e.state.bag['potion-of-healing'] === 2, 'backing out drinks nothing');
await F.keys(e.input, 'a', 'a');
must(e.state.bag['potion-of-healing'] === 1, `A on the row drinks one: the bag has 1 left (got ${e.state.bag['potion-of-healing']})`);
let told = b.view().log.slice(1);
const drink = told.findIndex((s) => is('drink', s));
must(drink === 0, `the drink is told first (a drink line of battle.json) (got ${JSON.stringify(told)})`);
const hp = drink === 0 ? +(/(\d+)\/12/.exec(told[0]) || [0, 0])[1] : 0;
must(hp >= 7 && hp <= 12, `HP after the drink is 3 + 2d4+2 (rolled with engine.rng), at most the max (told ${hp})`);
must(told.slice(1).some((s) => /^d20: \d+ [+-] \d+ = -?\d+ vs AC 12$/.test(s)), 'a drink costs the turn: the foe answers (its roll against Rowan\'s AC 12 is told)');
must(!M.pageText(e).some((h) => /Potion of Healing x/.test(h.str)), 'after the drink the list is gone');
must(e.state.hero.hp <= hp && e.state.hero.hp >= hp - 6, 'state.hero.hp is the fight\'s HP after the foe\'s answer');
// Run from a boss: never works
({e, b} = await start(4, 'giant-rat', {boss: true}, (x) => { x.state.hero.hp = 12; }));
await F.keys(e.input, 'up', 'a', 'a', 'a');
told = b.view().log;
must(told.filter((s) => is('boss_flee', s)).length === 3, `Run three times on a boss: three boss_flee lines (got ${JSON.stringify(told)})`);
must(b.active() && e.input.top().name === 'battle', 'there is no running from a boss: the fight goes on');
// Run from a rat: over many fights some fail and some get away
let fail = 0, away = 0;
for (let s = 1; s <= 14; s++) { ({e, b} = await start(100 + s, 'rat'));
  await F.keys(e.input, 'up', 'a'); const t = b.view().log.slice(1);
  if (t.some((x) => is('flee_fail', x))) { fail++; must(t.some((x) => /vs AC 12$/.test(x)), 'a failed run costs the turn: the foe answers'); }
  else { away++; must(!t.some((x) => /^d20/.test(x)), 'a run that works: the foe does not answer');
  } }
must(fail > 0 && away > 0, `Run can fail and can work (14 fights: ${fail} failed, ${away} got away)`);
} catch (e) { failed++; console.log(`FAIL step-672: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/battle.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-672: systems/battle.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-672' : 'PASS step-672'); process.exit(failed ? 1 : 0);
