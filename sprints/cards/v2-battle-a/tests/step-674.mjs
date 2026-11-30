// step 674 (systems/battle.js): node plans/v2-battle-a/tests/step-674.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-674: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-674: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-battle-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const M = await import(pathToFileURL(asset('../tests/mk.mjs')).href);
const D = await load('systems/defeat.js');
const DD = JSON.parse(fs.readFileSync(asset('game/data/defeat.json'), 'utf8'));
must(typeof D.createDefeat === 'function', 'systems/defeat.js must export createDefeat');
const mk = async (seed, gold, bag) => { const e = await M.mkEngine({seed}); e.state.gold = gold; e.state.bag = bag || {}; e.state.hero.hp = 0; return e; };
let e = await mk(1, 40); let d = D.createDefeat(e);
must(d && typeof d.fall === 'function' && typeof d.force === 'function', 'createDefeat returns {fall, force}');
let threw = ''; try { d.force('eaten'); } catch (x) { threw = x.message; }
must(/eaten/.test(threw), 'force() of an outcome not in defeat.outcomes throws naming it');
d.force('hand'); let out = await d.fall();
must(out === 'hand', `fall() resolves with the outcome's name (got ${out})`);
must(e.talk.said.length >= 1 && JSON.stringify(e.talk.said[0]) === JSON.stringify({pages: [{text: DD.fall}], who: null, mood: null}), `first the fall line is told as narration: engine.talk.say([{text: defeat.fall}], null, null) (got ${JSON.stringify(e.talk.said[0])})`);
must(e.state.gold === 36, `hand: the fee is defeat.fee of the gold, kept to the hundredth (40 -> 36) (got ${e.state.gold})`);
must(e.state.hero.hp === 12, `hand: Rowan wakes whole (HP = derive's maxHp 12) (got ${e.state.hero.hp})`);
e = await mk(1, 25); d = D.createDefeat(e); d.force('hand'); await d.fall();
must(e.state.gold === 22.5, `hand: the fee is not rounded to whole gold (25 -> 22.5) (got ${e.state.gold})`);
e = await mk(2, 15.5, {torch: 1}); d = D.createDefeat(e); d.force('robbed'); await d.fall();
must(Math.abs(e.state.gold - 7.75) < 1e-9, `robbed: thieves take half the gold, to the hundredth (15.5 -> 7.75) (got ${e.state.gold})`);
must(!e.state.bag.torch, 'robbed: one thing is taken from the bag (the only one here)');
must(e.state.hero.hp === 12, 'robbed: whole again (maxHp)');
e = await mk(3, 15.5, {torch: 1}); d = D.createDefeat(e); d.force('town'); await d.fall();
must(e.state.gold === 0 && e.state.bag.torch === 1, `town: all the gold is gone, the bag kept (gold ${e.state.gold})`);
must(e.state.hero.hp === 6, `town: half strength (floor of maxHp / 2 = 6) (got ${e.state.hero.hp})`);
const counts = {}; for (let s = 1; s <= 30; s++) { const g = await mk(s, 10, {torch: 1}); const o = await D.createDefeat(g).fall(); counts[o] = (counts[o] || 0) + 1; }
must(DD.outcomes.every((o) => counts[o] > 0), `without force the outcome is drawn with engine.rng from defeat.outcomes: over 30 falls each comes up (got ${JSON.stringify(counts)})`);
e = await mk(5, 10); d = D.createDefeat(e); d.force('town');
const outs = []; for (let i = 0; i < 6; i++) { e.state.gold = 10; outs.push(await d.fall()); }
must(outs[0] === 'town' && outs.slice(1).some((o) => o !== 'town'), `force() fixes only the next fall (got ${outs.join(', ')})`);
} catch (e) { failed++; console.log(`FAIL step-674: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/defeat.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-674: systems/defeat.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-674' : 'PASS step-674'); process.exit(failed ? 1 : 0);
