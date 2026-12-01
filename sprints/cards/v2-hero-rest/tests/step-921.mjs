// step 921 (systems/animals.js, hook.js: the hero by the cast's id): node plans/v2-hero-rest/tests/step-921.mjs (build folder)
// Engine rework, Phase 1.1, row 1.1.3 (docs/designs/engine-rework/design.md; approved 30 Nov): CinderKing's names leave the engine.
// The animals and the hook find the hero by content.cast.hero.id, never 'rowan'; the hook's party[0].name is the state's hero name, with
// no 'Rowan' to fall back on (start.hero.name is a required field). On the sample game (test/sample-game/: hero `tamsin`, "Tamsin"),
// from New game: party[0].name is "Tamsin"; blocked() is false on his own cell and true on the keeper's.
import { openSample, rowanIn } from './_sample.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-921: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-921: no answer in 120 s'); process.exit(1); }, 120000);
const J = (x) => JSON.stringify(x);
for (const f of ['systems/animals.js', 'hook.js']) { const left = rowanIn(f); must(left.length === 0, `${f} still names rowan outside its comments: ${J(left.slice(0, 3))}`); }
let g = null;
try {
  g = await openSample();
  // 1. the party's name is the hero's own; with no name in the state the hook makes none up
  must((await g.ev('return window.__game.party[0].name')) === 'Tamsin', `the hook's party[0].name is "Tamsin" (got ${J(await g.ev('return window.__game.party[0].name'))})`);
  const none = await g.ev(`const h = __main.engine.state.hero, n = h.name; h.name = ''; const r = window.__game.party[0].name; h.name = n; return r`);
  must(none === '', `with the state's hero name empty, party[0].name is empty, not a game's name (got ${J(none)})`);
  // 2. blocked(): false on his own cell, true on the keeper's (sample-hall 4,5) and on a wall-less cell nobody stands on false
  const p = await g.ev(`return __main.engine.actors.where('tamsin')`);
  must(p, 'set-up: tamsin is on the map');
  if (p) {
    must((await g.ev(`return window.__game.blocked(${p.x}, ${p.y})`)) === false, `blocked() is false on his own cell ${p.x},${p.y}`);
    must((await g.ev(`return window.__game.blocked(4, 5)`)) === true, 'blocked() is true on the keeper\'s cell 4,5');
    must((await g.ev(`return window.__game.blocked(${p.x + 1}, ${p.y})`)) === false, 'blocked() is false on the free cell beside him');
  }
  // 3. the animals ask the actors for the hero by his id (a fresh animals system with no herds; its second update, on the same map,
  // looks for the hero, as the real one does every frame)
  const asked = await g.ev(`const e = __main.engine, M = await import('/systems/animals.js'), where = e.actors.where, asked = [];
    let inside = false; e.actors.where = (who) => { if (inside) asked.push(who); return where(who); };
    const upd = (A) => { inside = true; try { A.update(); } finally { inside = false; } };
    try { const A = M.createAnimals(e, {kinds: {}, herds: []}); upd(A); await new Promise((r) => setTimeout(r, 50)); upd(A); }
    finally { e.actors.where = where; }
    return asked`);
  must(asked.length > 0 && asked.every((w) => w === 'tamsin'), `the animals ask for the hero as tamsin (asked ${J(asked)})`);
  must(g.errors.length === 0, `no errors on the page (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-921: ${x && x.message}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-921' : 'PASS step-921'); process.exit(failed ? 1 : 0);
