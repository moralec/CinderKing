// step 698 (main.js): node plans/v2-m4-a/tests/step-698.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-698: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-698: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const MF = await import(pathToFileURL(asset('../tests/mainfix.mjs')).href);
const Ef = await load('core/effects.js'), St = await load('core/state.js');
const M = await load('main.js');
must(typeof M.start === 'function', 'main.js keeps start (part 1)');
must(typeof M.buildHandlers === 'function', 'main.js must export buildHandlers');
const e = await MF.mainEngine();
const h = M.buildHandlers(e);
for (const w of ['set-flag', 'quest', 'note', 'give', 'take', 'heal', 'say', 'choice', 'hint', 'fade', 'overlay', 'wait', 'scene'])
  must(h && typeof h[w] === 'function', `the handler table has "${w}"`);
// the state commands: core/effects.js applyEffect, then its lines said as narration
const twin = St.newState(e.content.game, e.content.srd.rules);
const want = Ef.applyEffect({give: ['dagger'], gold: 5}, twin, e.content).lines;
await h.give({give: ['dagger'], gold: 5});
must(e.state.bag.dagger === 1 && e.state.gold === 20, `give changes the state through applyEffect (bag ${JSON.stringify(e.state.bag)}, gold ${e.state.gold})`);
must(e.talk.said.length === 1 && same(e.talk.said[0].pages, want.map((t) => ({text: t}))) && e.talk.said[0].who === null, `its lines are said as narration pages {text} with no speaker (said ${JSON.stringify(e.talk.said)}, wanted ${JSON.stringify(want)})`);
must(e.hud.calls.includes('refresh'), 'after a state command the HUD is refreshed (gold, HP, XP may have changed)');
e.talk.said.length = 0;
await h['set-flag']({'set-flag': 'test-flag'});
must(e.state.flags.includes('test-flag') && e.talk.said.length === 0, 'set-flag sets the flag and says nothing');
await h.quest({quest: 'lost-things', to: 'on'});
must(e.talk.said.length === 0, 'switching a quest on says nothing');
await h.quest({quest: 'lost-things', to: 'advance'});
must(e.talk.said.length === 1 && same(e.talk.said[0].pages, [{text: 'Quest added: Lost Things'}]), `the first advance says texts.quest_added with the quest's name (said ${JSON.stringify(e.talk.said)})`);
must(await rejects(Promise.resolve().then(() => h.quest({quest: 'nope', to: 'on'})), /nope/), 'an effect error is passed on');
// say, choice, hint
e.talk.said.length = 0;
await h.say({say: ['Hello.'], who: 'orwyn', mood: 'happy'});
await h.say({say: [{text: 'Rain.'}]});
must(same(e.talk.said, [{pages: ['Hello.'], who: 'orwyn', mood: 'happy'}, {pages: [{text: 'Rain.'}], who: null, mood: null}]), `say: engine.talk.say(step.say, who or null, mood or null) (said ${JSON.stringify(e.talk.said)})`);
e.talk.answers.push(1);
const shown = [{say: 'Yes'}, {say: 'No'}];
const i = await h.choice({choice: shown, ask: 'Go to sleep?'}, shown);
must(i === 1 && same(e.talk.asked, [{ask: 'Go to sleep?', replies: ['Yes', 'No']}]), `choice(step, shown): engine.talk.choose(step.ask or null, the shown replies' texts), returning the index (got ${i}, asked ${JSON.stringify(e.talk.asked)})`);
await h.choice({choice: shown}, shown);
must(e.talk.asked[1] && e.talk.asked[1].ask === null, 'no ask: null');
let hintArgs = null; e.talk.hint = async (t, ms) => { hintArgs = [t, ms]; };
await h.hint({hint: 'It fits. Almost.'}); must(same(hintArgs, ['It fits. Almost.', 2500]), `hint: engine.talk.hint(text, step.ms or config.HINT_MS) (got ${JSON.stringify(hintArgs)})`);
await h.hint({hint: 'Hm.', ms: 900}); must(same(hintArgs, ['Hm.', 900]), 'hint with ms');
// fade, overlay, wait
await h.fade({fade: 'out', ms: 600}); await h.fade({fade: 'in'});
must(e.log.includes('fade out 600') && e.log.includes('fade in undefined'), `fade: engine.fx.fade(step.fade, step.ms) (log: ${JSON.stringify(e.log)})`);
await h.overlay({overlay: 'night'}); await h.overlay({overlay: null});
must(e.log.includes('overlay #101a40') && e.log.includes('overlay null'), 'overlay: engine.fx.overlay(content.overlays[id]), or null');
must(await rejects(Promise.resolve().then(() => h.overlay({overlay: 'fog'})), /fog/), 'an unknown overlay id throws naming it');
let waited = false; const pw = h.wait({wait: 1000}).then(() => { waited = true; });
await e.hc.advance(990); must(!waited, 'wait is by the clock: not before its time');
await e.hc.advance(10); must(waited, 'wait resolves after step.wait ms (engine.clock.after)');
// scene
must(same(await h.scene('p-test'), [{'set-flag': 'test-flag'}]), 'scene(id) gives content.pack.scenes[id]');
must(await rejects(Promise.resolve().then(() => h.scene('nope')), /nope/), 'an unknown scene throws naming it');
} catch (e) { failed++; console.log(`FAIL step-698: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
if (/\bPhaser\b|window\.__game|export default/.test(src)) { failed++; console.log('FAIL step-698: main.js must not use Phaser, window.__game or a default export'); }
console.log(failed ? 'FAIL step-698' : 'PASS step-698'); process.exit(failed ? 1 : 0);
