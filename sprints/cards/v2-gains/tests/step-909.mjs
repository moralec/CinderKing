// step 909 (core/effects.js, systems/battle.js: gains as pop-ups, not lines): node plans/v2-gains/tests/step-909.mjs (build folder)
// The author, 30 Nov: "we have way too many text"; "Experience after every fight, interaction, healing after eating" shown as the
// pop-ups (systems/gains.js, step 908). So: `give` no longer says "Rowan received [...]": its result carries `gains` (each thing, the
// gold, the XP; a step's own `line` and the level-up lines are still said). `heal` carries the HP it gave ({kind: 'hp', n}), and
// {kind: 'magic'} first when the step says `magic: true`. Every other word: `gains: []`. A won fight no longer says "You gain {xp} XP
// and {gold} gp." nor "You find ...": it shows the spoils through engine.gains.show once its screen is closed.
import fs from 'node:fs'; import path from 'node:path';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-909: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-909: no answer in 150 s'); process.exit(1); }, 150000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
try {
  await g.ev(`window.__E = await import('/core/effects.js'); window.__H = await import('/core/hero.js'); __main.engine.walk.encounters(false); return 1`);
  const run = (step) => g.ev(`const e = __main.engine; const r = window.__E.applyEffect(${J(step)}, e.state, e.content); return r`);
  // 1. give: no received line; the gains
  const g0 = await g.ev(`return __main.engine.state.gold`);
  let r = await run({give: ['candle-stub'], gold: 4, xp: 30});
  must(r && Array.isArray(r.lines) && !r.lines.some((l) => /received/i.test(l)), `give says no received line (got ${J(r && r.lines)})`);
  must(J(r && r.gains) === J([{kind: 'item', id: 'candle-stub'}, {kind: 'gold', n: 4}, {kind: 'xp', n: 30}]), `give's gains: the thing, the gold, the XP in that order (got ${J(r && r.gains)})`);
  must(await g.ev(`return __main.engine.state.gold`) === g0 + 4, 'and still gives the gold');
  r = await run({give: [], xp: 5, line: 'A line of its own.'});
  must(J(r.lines) === J(['A line of its own.']) && J(r.gains) === J([{kind: 'xp', n: 5}]), `a give with its own line still says it (got ${J(r.lines)}, ${J(r.gains)})`);
  const lvl = await g.ev(`return __main.engine.state.hero.level`);
  r = await run({give: [], xp: 1000});
  must(r.lines.some((l) => l === __lv(lvl + 1)) || r.lines.some((l) => /level/i.test(l)), `a give that levels Rowan up still says so (got ${J(r.lines)})`);
  // 2. heal: the HP given
  const max = await g.ev(`const e = __main.engine; return window.__H.derive(e.state.hero, e.content.items, e.content.srd.rules).maxHp`);
  await g.ev(`__main.engine.state.hero.hp = ${max} - 5; return 1`);
  r = await run({heal: 'full'});
  must(J(r.gains) === J([{kind: 'hp', n: 5}]) && J(r.lines) === J([]), `heal full from 5 below: gains [{hp, 5}], no line (got ${J(r.gains)}, ${J(r.lines)})`);
  await g.ev(`__main.engine.state.hero.hp = ${max} - 3; return 1`);
  r = await run({heal: 'full', magic: true});
  must(J(r.gains) === J([{kind: 'magic'}, {kind: 'hp', n: 3}]), `a magic heal: the magic first, then the HP (got ${J(r.gains)})`);
  r = await run({heal: 'full'});
  must(J(r.gains) === J([]), `a heal at full HP gains nothing (got ${J(r.gains)})`);
  // 3. other words
  r = await run({'set-flag': 'step-909-flag'});
  must(r && J(r.gains) === J([]), `set-flag: gains [] (got ${J(r && r.gains)})`);
  // 4. a won fight: no spoils line; engine.gains.show gets the XP and the gold after the screen closes
  await g.ev(`window.__shown = []; window.__lines = new Set(); __main.engine.gains = {show(list) { window.__shown.push({list, mode: __main.engine.input.top() && __main.engine.input.top().name}); }, update() {}, clear() {}};
    window.__spy = setInterval(() => { for (const t of __main.engine.text.drawn()) window.__lines.add(t.text); }, 20); return 1`);
  // set-up (9 Dec): the arena's (i) help, shown on the first arena fight, is not what this test is about: marked seen, as the review
  // helper marks Rowan's tips said (while it is open the hook's win cannot end the fight)
  await g.ev(`const s = __main.engine.state.seen; s.ids = s.ids || []; if (!s.ids.includes('help:arena')) s.ids.push('help:arena'); return 1`);
  must(await g.ev(`return window.__game.actions.startBattle('rat')`), 'set-up: a fight with a rat starts');
  await g.wait(1500);   // the arena's opening (the warning's flashes and bars) is over before the hook's win (9 Dec)
  await g.wait(800);
  await g.ev(`return window.__game.actions.winBattle()`);
  for (let i = 0; i < 12 && (await g.ev(`return __main.engine.battle.active()`)); i++) { await g.press('Space'); await g.wait(250); }
  await g.wait(400);
  const seen = await g.ev(`clearInterval(window.__spy); return [...window.__lines]`);
  must(!seen.some((t) => /You gain|XP and|You find/.test(t)), `the fight says no spoils line (seen ${J(seen.filter((t) => /gain|find|XP/.test(t)))})`);
  const shown = await g.ev(`return window.__shown`);
  must(shown.length === 1, `engine.gains.show is called once for the fight (got ${shown.length})`);
  if (shown.length) {
    const L = shown[0].list;
    must(L.some((x) => x.kind === 'xp' && x.n > 0) && L.some((x) => x.kind === 'gold' && x.n > 0), `with the XP and the gold (got ${J(L)})`);
    must(shown[0].mode !== 'battle', `after the fight's screen has closed (mode then ${shown[0].mode})`);
  }
} catch (x) { failed++; console.log(`FAIL step-909: ${x && x.stack}`); }
function __lv(n) { return `Rowan is now level ${n}.`; }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-909' : 'PASS step-909'); process.exit(failed ? 1 : 0);
