// step 411 (core/state.js): node plans/v2-core-a/tests/step-411.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-411: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-411: ${msg}`); } };
try {
const S = await load('core/state.js');
const game = {start: {at: 'brindlemere#rowan', facing: 'down', gold: 15, hero: {stats: {str: 16, dex: 14, con: 15, int: 9, wis: 13, cha: 11}}}};
const s = S.newState(game, {});
const KEYS = ['save','saved','playtime','at','hero','bag','gold','flags','quests','notes','used','seen','rng'];
must(JSON.stringify(Object.keys(s).sort()) === JSON.stringify([...KEYS].sort()), `newState keys must be exactly ${KEYS} (got ${Object.keys(s)})`);
must(s.at.map === 'brindlemere' && s.at.spot === 'rowan' && s.at.facing === 'down', 'at comes from game.start.at and facing');
must(s.gold === 15 && s.hero.level === 1 && s.hero.xp === 0 && s.hero.stats.str === 16, 'gold and the hero from game.start');
game.start.hero.stats.str = 3; must(s.hero.stats.str === 16, 'the hero stats must be a copy');
S.setFlag(s, 'storm-night'); S.setFlag(s, 'storm-night'); must(s.flags.length === 1 && s.flags[0] === 'storm-night', 'setFlag twice keeps one');
must(S.questStatus(s, 'lost-things') === 'off' && S.questStage(s, 'lost-things') === 0, 'an unknown quest is off at stage 0');
must(S.moveQuest(s, 'lost-things', 'on').first === true, "moveQuest 'on' from off returns first: true");
must(S.questStatus(s, 'lost-things') === 'on' && S.questStage(s, 'lost-things') === 1, 'on at stage 1');
must(S.moveQuest(s, 'lost-things', 'on').first === false && S.questStage(s, 'lost-things') === 1, "'on' again changes nothing");
S.moveQuest(s, 'lost-things', 'advance'); must(S.questStage(s, 'lost-things') === 2, "'advance' adds one");
S.moveQuest(s, 'lost-things', 'done'); must(S.questStatus(s, 'lost-things') === 'done' && S.questStage(s, 'lost-things') === 2, "'done' keeps the stage");
let threw = false; try { S.moveQuest(s, 'nope', 'advance'); } catch (e) { threw = /quest not on/.test(e.message); } must(threw, "'advance' on an off quest throws");
must(S.moveQuest(s, 'x', 'done').first === true && S.questStatus(s, 'x') === 'done', "'done' on an off quest: stage 1, done");
} catch (e) { failed++; console.log(`FAIL step-411: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/state.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-411: core/state.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-411' : 'PASS step-411'); process.exit(failed ? 1 : 0);
