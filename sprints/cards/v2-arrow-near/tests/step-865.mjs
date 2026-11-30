// step 865 (systems/walk.js: A uses what is beside Rowan): node plans/v2-arrow-near/tests/step-865.mjs (build folder; exit 0 = pass)
// With the arrow shown for anything beside Rowan (step 864), A must use it: when the faced cell holds no person, no thing and no counter,
// A turns Rowan (engine.actors.face) to the first of the cells up, right, down, left holding a person (not Rowan) or a thing with
// something to say now (core/story.js entryFor), then uses it exactly as if he had faced it.
import { setUp, FIND } from './_near.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-865: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-865: no answer in 120 s'); process.exit(1); }, 120000);
const g = await setUp();
try {
  await g.ev(`__main.engine.walk.encounters(false); return 1`);
  const c = await g.ev(`await __main.engine.walk.enter({map: 'brindlemere', x: 6, y: 18, facing: 'down'}, null); ${FIND}`);
  const k = c.find((x) => true);
  must(k, 'set-up: a thing on Brindlemere with a free cell beside it');
  if (k) {
    const first = await g.ev(`const e = __main.engine, t = e.content.pack.things.find((x) => x.id === '${k.thing}'); const en = window.__S.entryFor(t, e.state, e.content.pack.quests);
      const p = en.pages && en.pages[0]; return p ? (p.text || p) : null`);
    await g.ev(`await __main.engine.walk.enter({map: 'brindlemere', x: ${k.nx}, y: ${k.ny}, facing: '${k.away}'}, null); return 1`);
    await g.wait(400); await g.press('Space'); await g.wait(900);
    const r = await g.ev(`return __main.engine.actors.where('rowan')`);
    must(r.facing === k.toward, `A facing ${k.away}: Rowan turns ${k.toward} to ${k.thing} (facing ${r.facing})`);
    const box = (await g.texts()).join(' ').replace(/\s+/g, ' ');
    if (first) must(box.includes(first.split(' ').slice(0, 3).join(' ')), `and its words are shown ("${first.slice(0, 40)}", box "${box.slice(0, 80)}")`);
    must(await g.ev(`return !!window.__game.dialogueOpen`), 'a box is open');
    for (let i = 0; i < 8 && (await g.ev('return !!window.__game.dialogueOpen')); i++) { await g.press('Space'); await g.wait(400); }
    // nothing beside him: A does nothing and he keeps facing
    const empty = await g.ev(`const e = __main.engine, m = e.map.current(), T = window.__T;
      const step = {up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0]};
      for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { if (T.kindAt(m, x, y) !== 'walk' || e.actors.at(x, y)) continue;
        if (Object.values(step).every(([a, b]) => !e.actors.at(x + a, y + b) && !T.counterAt(m, x + a, y + b))) return {x, y}; } return null`);
    if (empty) {
      await g.ev(`await __main.engine.walk.enter({map: 'brindlemere', x: ${empty.x}, y: ${empty.y}, facing: 'left'}, null); return 1`);
      await g.wait(400); await g.press('Space'); await g.wait(600);
      must(!(await g.ev('return !!window.__game.dialogueOpen')) && (await g.ev(`return __main.engine.actors.where('rowan').facing`)) === 'left', 'with nothing beside him, A does nothing');
    }
  }
} catch (x) { failed++; console.log(`FAIL step-865: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-865' : 'PASS step-865'); process.exit(failed ? 1 : 0);
