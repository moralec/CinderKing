// step 671 (systems/battle.js): node plans/v2-battle-a/tests/step-671.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-671: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-671: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-battle-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const M = await import(pathToFileURL(asset('../tests/mk.mjs')).href);
const B = await load('systems/battle.js'); const parts = await load('pages/parts.js');
const L = JSON.parse(fs.readFileSync(asset('game/data/battle.json'), 'utf8')).lines;
const ROLL = /^d20: (\d+) ([+-]) (\d+) = (-?\d+) vs AC (\d+)$/;
const TX = JSON.parse(fs.readFileSync(asset('game/data/texts.json'), 'utf8'));
const ends = [TX.battle.won, TX.battle.fled, TX.battle.spoils, TX.battle.found, TX.level_up];   // the endings (step 673) may follow a last round
const known = (s) => ROLL.test(s) || Object.values(L).flat().concat(ends).some((x) => M.tpl(x).test(s));
const e = await M.mkEngine({seed: 11, parts}); e.state.hero.worn = {weapon: 'rapier'};
const b = B.createBattle(e);
let settled = false; b.fight('giant-rat').then(() => { settled = true; }, () => { settled = true; });
for (let i = 0; i < 10; i++) await F.flush();
await F.keys(e.input, 'a');
let v = b.view();
must(v.log.length > 1, `A on Attack fights a round: new lines in view().log (got ${JSON.stringify(v.log)})`);
const turn = v.log.slice(1);
const m = ROLL.exec(turn[0] || '');
must(m, `the turn starts with the hero's roll as one line "d20: 15 + 5 = 20 vs AC 12" (texts.battle.roll) (got ${JSON.stringify(turn[0])})`);
if (m) {
  must(m[2] === '+' && m[3] === '5' && +m[4] === +m[1] + 5 && m[5] === '12', `the hero's roll adds his attack (+5 with the rapier: derive) and is against the giant rat's AC 12 (got ${turn[0]})`);
  must(v.lastRoll === +m[1], `view().lastRoll is the last d20 rolled (got ${v.lastRoll})`);
}
must(turn.every(known), `every line told is the roll line or a wording of battle.json lines (or an ending of texts.battle) with the names filled in (got ${JSON.stringify(turn.filter((s) => !known(s)))})`);
must(!turn.some((s) => /\{\w+\}/.test(s)), 'no {name} is left in a told line');
const rows = [0, 1, 2, 3].map((i) => M.textAt(e, 12, 195 + i * 10)).map((h) => (h ? h.str : null));
const want = turn.slice(-4); while (want.length < 4) want.push('');
must(JSON.stringify(rows) === JSON.stringify(want), `the log's four rows (log.at, log.gap apart) show this turn's lines, the last log.rows of them (got ${JSON.stringify(rows)}, wanted ${JSON.stringify(want)})`);
must(Number.isInteger(e.state.hero.hp) && M.textAt(e, 181, 158) && M.textAt(e, 181, 158).str === `${e.state.hero.hp}/12`, `after the turn state.hero.hp is the fight's HP and the hero panel shows it (got hp ${e.state.hero.hp}, shown ${M.textAt(e, 181, 158) && M.textAt(e, 181, 158).str})`);
// fight on until the rat is hurt, the hero has been hit, or it ends: the bars follow
let hit = false, hurt = false;
for (let i = 0; i < 8; i++) {
  const lines = b.view().log;
  hit = hit || lines.some((s) => { const r = ROLL.exec(s); return r && r[5] === '12' && r[3] === '5' && (+r[4] >= 12 || r[1] === '20') && r[1] !== '1'; });
  hurt = hurt || e.state.hero.hp < 12;
  if ((hit && hurt) || settled || b.view().result) break;
  await F.keys(e.input, 'a');
}
const bars = (x, y) => M.pageDraw(e).filter((h) => h.kind === 'rect' && h.x === x && h.y === y && h.h === 4 && h.colour !== 0x101810);
if (hit) must(bars(10, 21).every((r) => r.w < 84), `after a hit the foe's bar is filled less than 84 px (got ${JSON.stringify(bars(10, 21).map((r) => r.w))})`);
if (hurt) { const w = Math.round(36 * e.state.hero.hp / 12), got = bars(86, 161);
  must(got.length <= 1 && (got.length ? got[0].w : 0) === w, `the hero's bar is filled round(36 * hp / max) = ${w} px (got ${JSON.stringify(got.map((r) => r.w))})`);
  if (e.state.hero.hp / 12 <= 0.3 && got[0]) must(got[0].colour === 0xc84830, 'at 30 % or less the hero bar is inks.hp_low'); }
must(hit || hurt, 'set-up: in eight rounds nobody was hit (the test needs a hit)');
const v2 = b.view(); must(v2.log.length >= v.log.length && v2.log.slice(0, v.log.length).join('|') === v.log.join('|'), 'view().log keeps every line told, in order');
} catch (e) { failed++; console.log(`FAIL step-671: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/battle.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-671: systems/battle.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-671' : 'PASS step-671'); process.exit(failed ? 1 : 0);
