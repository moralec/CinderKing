// step 959 (systems/battle.js: the end of a fight, shared): node plans/v2-battle-split/tests/step-959.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, piece 6 and card C4: the end of a fight is two exported functions both battles use. settle(engine,
// {foe, result, hp, dice, seen}) writes Rowan's HP back, marks the fight seen and, on a win, gives the spoils from the fight's dice,
// returning {gains, levels}. finish(engine, result, gains) shows the HUD and the gains and hands a lost fight to the defeat,
// resolving with the result. The menu battle goes through both and plays its 240 recorded fights exactly as before.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-959: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-959: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
const here = path.dirname(new URL(import.meta.url).pathname);
const flush = () => new Promise((r) => setImmediate(r));
try {
  const B = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/battle.js')).href);
  const M = await import(pathToFileURL(path.join(here, 'mk.mjs')).href);
  const parts = await import(pathToFileURL(path.resolve(process.cwd(), 'pages/parts.js')).href);
  const R = await import(pathToFileURL(path.resolve(process.cwd(), 'core/battle-rules.js')).href);
  const { makeRng } = await import(pathToFileURL(path.resolve(process.cwd(), 'core/rng.js')).href);
  must(typeof B.settle === 'function', 'systems/battle.js exports settle(engine, {foe, result, hp, dice, seen})');
  must(typeof B.finish === 'function', 'systems/battle.js exports finish(engine, result, gains)');
  if (typeof B.settle === 'function' && typeof B.finish === 'function') {
    const e = await M.mkEngine({ seed: 3, parts }), foe = e.content.srd.monsters.monsters.find((m) => m.id === 'giant-rat');
    // settle, won: the spoils are what core/battle-rules.js spoils() gives on the same dice; XP, gold and things added
    const w = await M.mkEngine({ seed: 3, parts }); B.settle(w, { foe, result: 'won', hp: 5, dice: makeRng(42), seen: 'fight:x' });
    must(w.state.hero.hp === 5 && w.state.hero.level === 1, `settle writes Rowan's HP back (hp ${w.state.hero.hp}, wanted 5; no level-up)`);
    // then the XP: a level-up may change the HP after it is written back, as the menu battle always did
    const h = e.state.hero; h.xp = 299; const gold0 = e.state.gold, sp = R.spoils(foe, makeRng(42));
    const s = B.settle(e, { foe, result: 'won', hp: 5, dice: makeRng(42), seen: 'fight:cellar-rat' });
    must((e.state.seen.ids || []).filter((x) => x === 'fight:cellar-rat').length === 1, 'settle marks the fight seen, once');
    must(h.xp === 299 + sp.xp && e.state.gold === gold0 + sp.gold, `a win gives spoils() of the fight's dice: XP ${299 + sp.xp} (got ${h.xp}), gold ${gold0 + sp.gold} (got ${e.state.gold})`);
    must(s.levels === 1 && h.level === 2, `299 XP and a win: one level (levels ${s.levels}, level ${h.level})`);
    must(JSON.stringify(s.gains) === JSON.stringify([{ kind: 'xp', n: sp.xp }, { kind: 'gold', n: Math.floor(sp.gold) }, ...sp.items.map((id) => ({ kind: 'item', id }))]), `a win returns the gains: XP, whole gold, then each thing (got ${JSON.stringify(s.gains)})`);
    B.settle(e, { foe, result: 'won', hp: 5, dice: makeRng(43), seen: 'fight:cellar-rat' });
    must(e.state.seen.ids.filter((x) => x === 'fight:cellar-rat').length === 1, 'a fight seen twice is in seen.ids once');
    // settle, fled and lost: HP and seen, no spoils
    for (const result of ['fled', 'lost']) {
      const x = await M.mkEngine({ seed: 3, parts }), xp0 = x.state.hero.xp, g0 = x.state.gold, d = makeRng(7), d1 = makeRng(7);
      const r = B.settle(x, { foe, result, hp: result === 'lost' ? 0 : 9, dice: d, seen: 'fight:giant-rat' });
      must(r.gains === null && r.levels === 0, `${result}: no gains, no levels (got ${JSON.stringify(r)})`);
      must(x.state.hero.xp === xp0 && x.state.gold === g0, `${result}: no XP and no gold given`);
      must(x.state.hero.hp === (result === 'lost' ? 0 : 9) && x.state.seen.ids.includes('fight:giant-rat'), `${result}: HP written back and the fight marked seen`);
      must(d.next() === d1.next(), `${result}: the fight's dice are not drawn`); }
    // finish: HUD when the map is on top, gains shown, the defeat for a loss, resolves with the result
    for (const result of ['won', 'fled', 'lost']) {
      const x = await M.mkEngine({ seed: 3, parts }), shown = []; x.gains = { show: (l) => shown.push(l) };
      const gains = result === 'won' ? [{ kind: 'xp', n: 25 }] : null; let got = null;
      B.finish(x, result, gains).then((v) => { got = v; });
      for (let i = 0; i < 5; i++) await flush();
      must(x.hud.calls.includes('show'), `${result}: finish shows the HUD (the map is on top)`);
      must(JSON.stringify(shown) === JSON.stringify(gains ? [gains] : []), `${result}: finish shows the gains it is given (got ${JSON.stringify(shown)})`);
      if (result === 'lost') {
        must(x.defeat.falls === 1 && got === null, `lost: finish hands the fight to defeat.fall() and waits for it (falls ${x.defeat.falls}, resolved ${JSON.stringify(got)})`);
        if (x.defeat.release) x.defeat.release(); for (let i = 0; i < 5; i++) await flush(); }
      else must(x.defeat.falls === 0, `${result}: no defeat`);
      must(got === result, `${result}: finish resolves with the result (got ${JSON.stringify(got)})`); }
    const y = await M.mkEngine({ seed: 3, parts }); y.input.push({ name: 'talk', press() {} }); let done = null;
    B.finish(y, 'won', null).then((v) => { done = v; }); for (let i = 0; i < 5; i++) await flush();
    must(!y.hud.calls.includes('show') && done === 'won', 'finish leaves the HUD hidden when the map is not on top (a talk is)');
  }
  // the menu battle goes through them: spoils, grantXp, addGold and markSeen are called only inside settle
  const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/battle.js'), 'utf8');
  const body = (name) => { const i = src.indexOf('export function ' + name); if (i < 0) return ''; let d = 0, j = src.indexOf(') {', i) + 2; /* the body's brace, after the parameters */ for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } return ''; };
  const outside = src.replace(body('settle'), '').replace(/^function markSeen[\s\S]*?\n}\n/m, '');
  for (const f of ['spoils(', 'grantXp(', 'addGold(', 'markSeen(']) must(!outside.includes(f), `systems/battle.js calls ${f}...) only inside settle()`);
  must(/settle\(\s*engine\s*,/.test(outside) && /finish\(\s*engine\s*,/.test(outside), 'the menu battle calls settle(engine, ...) and finish(engine, ...)');
  const { sameFights } = await import(pathToFileURL(path.join(here, '_golden.mjs')).href);
  await sameFights(must);
} catch (x) { failed++; console.log(`FAIL step-959: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-959' : 'PASS step-959'); process.exit(failed ? 1 : 0);
