// step 866 (input.js, systems/walk.js: the HUD comes back whenever the walk is on top again): node plans/v2-hud-back/tests/step-866.mjs
// The author's playthrough, 28 Nov: "HUD is disappearing". Every page hides the HUD and, as it closes, shows it only if the walk is the
// top mode at that moment; a page closed under something else (a script's talk, a scripted fight) leaves it hidden for good.
// The fix: input.pop(mode), after removing the top mode, calls the new top mode's `resumed()` when it has one; the walk mode has
// `resumed()` that calls engine.hud.show(true). (A mode with no `resumed` is not affected.)
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-866: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-866: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
// the HUD's own items: the hint arrow (V2HA/V2AR) also draws on the 'hud' layer, as 1-pixel-high rows; it is not the HUD (29 Nov)
const hud = () => g.ev(`return __main.engine.draw.drawn().filter((x) => x.layer === 'hud' && !(x.kind === 'rect' && x.h === 1)).length`);
try {
  await g.ev(`__main.engine.walk.encounters(false); return 1`);
  const n0 = await hud();
  must(n0 > 0 && await g.ev(`return __main.engine.input.top().name`) === 'walk', `set-up: walking with the HUD drawn (${n0} items)`);
  // 1. a page closes while another mode is on top: the HUD is hidden; when that mode goes too, the walk is back and so is the HUD
  await g.ev(`const e = __main.engine; window.__m = {name: 'test-866', press() {}}; e.input.push(window.__m); e.hud.show(false); return 1`);
  await g.wait(300);
  must(await hud() === 0, 'set-up: hidden under the other mode');
  await g.ev(`__main.engine.input.pop(window.__m); return 1`);
  await g.wait(500);
  must(await hud() === n0, `the walk on top again: the HUD is back (${n0} items, got ${await hud()})`);
  // 2. a mode with resumed() is told when it is on top again; one without is not affected
  const r = await g.ev(`const e = __main.engine; let told = 0; const a = {name: 'a-866', press() {}, resumed() { told++; }}, b = {name: 'b-866', press() {}};
    e.input.push(a); e.input.push(b); e.input.pop(b); const once = told; e.input.push(b); e.input.pop(b); e.input.pop(a); return [once, told]`);
  must(r[0] === 1 && r[1] === 2, `resumed() is called each time its mode is on top again (got ${JSON.stringify(r)})`);
  await g.wait(400);
  must(await hud() === n0, `nothing doubled: still ${n0} HUD items (got ${await hud()})`);
  // 3. the real path: a fight started from a talk-like mode, won; the HUD is back once that mode goes
  await g.ev(`const e = __main.engine; window.__m = {name: 'script-866', press() {}}; e.input.push(window.__m); e.battle.fight('rat', {}); return 1`);
  await g.wait(1500);
  must(await hud() === 0, 'in the fight the HUD is hidden');
  await g.ev(`__main.engine.battle.win && __main.engine.battle.win(); return 1`);
  for (let k = 0; k < 40 && (await g.ev(`return __main.engine.input.top().name`)) !== 'script-866'; k++) { await g.press('Space'); await g.wait(300); }
  must(await g.ev(`return __main.engine.input.top().name`) === 'script-866', 'set-up: the fight ended back on the script mode');
  await g.ev(`__main.engine.input.pop(window.__m); return 1`); await g.wait(500);
  must(await hud() > 0, `after the fight and the script, walking: the HUD is drawn (got ${await hud()})`);
} catch (x) { failed++; console.log(`FAIL step-866: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-866' : 'PASS step-866'); process.exit(failed ? 1 : 0);
