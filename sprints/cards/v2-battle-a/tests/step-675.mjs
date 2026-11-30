// step 675 (systems/battle.js): node plans/v2-battle-a/tests/step-675.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-675: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-675: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-battle-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const M = await import(pathToFileURL(asset('../tests/mk.mjs')).href);
const Bw = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const D = await load('systems/defeat.js');
const DD = JSON.parse(fs.readFileSync(asset('game/data/defeat.json'), 'utf8'));
const run = async (outcome, gold, bag) => { const e = await M.mkEngine({seed: 9}); e.state.gold = gold; e.state.bag = bag || {}; e.state.hero.hp = 0;
  const d = D.createDefeat(e); d.force(outcome); await d.fall(); return e; };
let e = await run('hand', 40);
must(JSON.stringify(e.log) === JSON.stringify(['say', 'enter', 'say']), `the fall line is told, then Rowan is taken home (engine.walk.enter), then the outcome is told (order: ${JSON.stringify(e.log)})`);
must(JSON.stringify(e.walk.entered) === JSON.stringify([['rowan-house#bedside', null]]), `he is put at game.start.home with walk.enter(home, null) (got ${JSON.stringify(e.walk.entered)})`);
const said = (x) => x.talk.said[1] && x.talk.said[1].pages;
must(JSON.stringify(said(e)) === JSON.stringify([{text: 'A passing tinker finds you and carries you to Your house.'}, {text: 'You wake rested and whole. The broth and the bed cost 4 gp.'}]),
  `hand: the pages of defeat.hand as narration, {who} = defeat.stranger, {place} = the name of the map he wakes on (engine.map.current().name), {fee} (got ${JSON.stringify(said(e))})`);
must(e.talk.said[1].who === null && e.talk.said[1].mood === null, 'told as narration (who and mood null)');
e = await run('town', 15.5);
must(said(e) && said(e)[1].text === 'You wake sore, at half strength. Your 15 gp are gone.', `town: {gold} is the gold lost, shown rounded down (got ${JSON.stringify(said(e))})`);
e = await run('robbed', 15.5, {torch: 1});
must(said(e) && said(e)[0].text === 'You wake in the dirt. Thieves took 7 gp. Things gone from your bag: 1.', `robbed: {gold} rounded down, {n} the number of things taken (got ${JSON.stringify(said(e))})`);
e = await run('robbed', 4, {});
must(said(e) && /Things gone from your bag: 0\./.test(said(e)[0].text), 'robbed with an empty bag: {n} is 0');
must(said(e) && !said(e).some((p) => /\{\w+\}/.test(p.text)), 'no {name} is left in a page');
// in headless Chromium, with the real core files and dice (the walk and the map are stand-ins of the stage)
let st = null;
try {
  st = await Bw.openStage();
  const r = await st.ev(`const e = __stage.engine; e.walk = {enter: async (ref, from) => { window.__entered = [ref, from]; }}; e.map = {current: () => ({name: 'Your house'})};
    e.state.gold = 20; const d = (await __stage.use('systems/defeat.js')).createDefeat(e); d.force('hand'); const o = await d.fall();
    return {o, gold: e.state.gold, hp: e.state.hero.hp, entered: window.__entered, said: __stage.said.map((s) => s.pages.map((p) => p.text))};`);
  must(r.o === 'hand' && r.gold === 18 && r.hp === 12 && JSON.stringify(r.entered) === JSON.stringify(['rowan-house#bedside', null]), `in the browser a forced "hand" fall takes the fee, heals and goes home (got ${JSON.stringify(r)})`);
  must(r.said.length === 2 && r.said[0][0] === DD.fall && /Your house/.test(r.said[1][0]), `and tells the fall and the outcome (got ${JSON.stringify(r.said)})`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (x) { must(false, 'browser: ' + (x && x.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-675: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/defeat.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-675: systems/defeat.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-675' : 'PASS step-675'); process.exit(failed ? 1 : 0);
