// step 906 (core/story.js gateAt; systems/walk.js: a closed gate runs its `do`): node plans/v2-gate-do/tests/step-906.mjs (build folder; exit 0 = pass)
// The author, 30 Nov: "The game still has the chapter 1 after receiving the mission, it should wait until he leaves the area to the
// graveyard area. That is the milestone." A gate may carry `do` (script commands): when Rowan steps at a closed gate (its exit, or a cell
// of its block) that has `do`, the engine runs the `do` instead of saying a line; then works the blocks and people out again (a `do` may
// set flags). A gate with no `do` answers as today (its line, said by its `who`); a closed gate with neither answers nothing.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-906: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-906: no answer in 150 s'); process.exit(1); }, 150000);
const file = (p) => { try { return fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'); } catch { return null; } };
let g = null;
try {
  // ── the lookup (core/story.js) ──────────────────────────────
  const src = file('core/story.js') || '';
  must(/export\s+function\s+gateAt\b/.test(src), 'core/story.js exports gateAt(pack, mapId, exitOrBlock, state)');
  const S = await import(pathToFileURL(path.resolve(process.cwd(), 'core/story.js')).href + '?t=' + Date.now());
  const st = (flags = []) => ({ flags, quests: {}, bag: {}, used: [], gold: 0, hero: { worn: {} }, asked: {}, chapter: 0 });
  const pack = { quests: {}, gates: [
    { map: 'm', exit: 'east', block: 'gate-b', until: 'a', line: 'First line.', who: 'rowan', mood: 'calm' },
    { map: 'm', exit: 'east', until: 'b', do: [{ say: ['Cover now.'] }, { 'set-flag': 'b' }] },
    { map: 'm', exit: 'east', until: 'c', line: 'Last line.' },
    { map: 'm', block: 'only-do', until: 'd', do: [{ 'set-flag': 'd' }] },
  ] };
  if (typeof S.gateAt === 'function') {
    must(S.gateAt(pack, 'm', 'east', st()) === pack.gates[0], 'gateAt: the first closed gate of the exit (the gate object itself)');
    must(S.gateAt(pack, 'm', 'gate-b', st()) === pack.gates[0], 'gateAt: found by its block too');
    must(S.gateAt(pack, 'm', 'east', st(['a'])) === pack.gates[1], 'gateAt: an open gate lets the next one answer (the one with do)');
    must(S.gateAt(pack, 'm', 'east', st(['a', 'b'])) === pack.gates[2], 'gateAt: then the next');
    must(S.gateAt(pack, 'm', 'east', st(['a', 'b', 'c'])) === null, 'gateAt: all open: null');
    must(S.gateAt(pack, 'x', 'east', st()) === null && S.gateAt({ quests: {} }, 'm', 'east', st()) === null, 'gateAt: another map, or no gates: null');
  }
  must(S.gateFor(pack, 'm', 'east', st()) === 'First line.' && S.gateFor(pack, 'm', 'east', st(['a', 'b'])) === 'Last line.', 'gateFor still gives the first closed gate\'s line');
  must(!S.gateFor(pack, 'm', 'east', st(['a'])), 'gateFor: a closed gate with only do has no line (null)');
  const cb = S.closedBlocks(pack, 'm', st());
  must(JSON.stringify(cb) === '["gate-b","only-do"]' && JSON.stringify(S.closedBlocks(pack, 'm', st(['a', 'd']))) === '[]', `closedBlocks still lists closed blocks, a gate with only do too (got ${JSON.stringify(cb)})`);
  const w = file('systems/walk.js') || '';
  must(!/\b(Phaser|window|document)\b/.test(w) && !/export\s+default/.test(w), 'systems/walk.js: named exports only, no Phaser, window or document');

  // ── the real game: Rowan steps at the east exit of Brindlemere, then into a gate's block ──
  const { openReal } = await import(pathToFileURL(path.resolve(process.cwd(), 'test/review/_game.mjs')).href);
  g = await openReal();
  await g.ev(`window.__T = await import('/core/tiled.js'); __main.engine.walk.encounters(false); return 1`);
  const at = async (x, y, facing) => { await g.ev(`await __main.engine.walk.enter({map: 'brindlemere', x: ${x}, y: ${y}, facing: '${facing}'}, null); return 1`); await g.wait(500); };
  const key = async (k, ms = 900) => { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(ms); };
  const talking = () => g.ev(`return !!window.__game.dialogueOpen`);
  const words = () => g.ev(`return __main.engine.text.drawn().map((t) => t.text).join(' | ')`);
  const flags = () => g.ev(`return __main.engine.state.flags.slice()`);
  const close = async () => { for (let i = 0; i < 12 && (await talking()); i++) await key('a', 300); };
  // the test's own gates in place of the pack's (the east exit, and the east-gate block)
  const setGates = (list) => g.ev(`__main.engine.content.pack.gates = ${JSON.stringify(list)}; return 1`);
  await setGates([
    { map: 'brindlemere', exit: 'east', until: 't-left', do: [{ say: ['The road east opens. (test do)'] }, { 'set-flag': 't-left' }] },
    { map: 'brindlemere', exit: 'east', until: 't-never', line: 'Not yet. (test line)' },
  ]);
  // a walkable cell just west of an east exit cell
  const spot = await g.ev(`const m = __main.engine.map.current() || {}; return 1`) && await (async () => {
    await at(5, 30, 'down');
    return g.ev(`const e = __main.engine, m = e.map.current(), T = window.__T; const ex = (m.exits || {}).east; if (!ex) return null;
      for (const c of ex.cells) { const x = c.x - 1, y = c.y; if (T.kindAt(m, x, y) === 'walk' && !T.exitAt(m, x, y) && !e.map.solid(x, y) && !e.actors.at(x, y)) return {x, y}; }
      return null;`);
  })();
  must(spot, 'set-up: Brindlemere has an east exit with a free walkable cell west of it');
  if (spot) {
    await at(spot.x, spot.y, 'right');
    const errs0 = g.errors.length;
    await key('right', 1200);
    const said = await words();
    must(await talking() && /test do/.test(said), `a closed gate with do: stepping east runs it (its line shows; got "${said.slice(0, 160)}")`);
    await close();
    must((await flags()).includes('t-left'), 'the gate\'s do ran to the end (its set-flag)');
    must(g.errors.length === errs0, `no error on the page (${g.errors.slice(errs0).join('; ').slice(0, 200)})`);
    const w0 = await g.ev(`return __main.engine.actors.where('rowan')`);
    must(await g.ev(`return __main.engine.map.current().id`) === 'brindlemere' && w0.x === spot.x, `Rowan stays on Brindlemere where he was (at ${JSON.stringify(w0)})`);
    await key('right', 1200);
    const said2 = await words();
    must(await talking() && /test line/.test(said2), `once that gate is open, the next closed gate says its line (got "${said2.slice(0, 160)}")`);
    await close();
  }
  // a block gate with only do: walking into the block runs it, then the blocks are worked out again (the block opens)
  const blk = await g.ev(`const e = __main.engine, m = e.map.current(), T = window.__T; const b = (m.blocks || {})['east-gate']; if (!b) return null;
    for (const c of b.cells) for (const [dx, dy, f] of [[0, 1, 'up'], [0, -1, 'down'], [-1, 0, 'right'], [1, 0, 'left']]) { const x = c.x + dx, y = c.y + dy;
      if (T.kindAt(m, x, y) === 'walk' && !(b.cells.some((k) => k.x === x && k.y === y)) && !T.exitAt(m, x, y) && !e.actors.at(x, y)) return {x, y, f, cx: c.x, cy: c.y}; }
    return null;`);
  must(blk, 'set-up: Brindlemere has the east-gate block with a walkable cell beside it');
  if (blk) {
    await setGates([{ map: 'brindlemere', block: 'east-gate', until: 't-block', do: [{ say: ['The gate swings open. (test block)'] }, { 'set-flag': 't-block' }] }]);
    await at(blk.x, blk.y, blk.f);
    must(await g.ev(`return __main.engine.map.solid(${blk.cx}, ${blk.cy})`), 'set-up: the block cell is solid while its gate is closed');
    await key(blk.f, 1200);
    const said = await words();
    must(/test block/.test(said), `walking into a closed block gate with do runs it (got "${said.slice(0, 160)}")`);
    await close();
    must((await flags()).includes('t-block'), 'the block gate\'s do set its flag');
    must(!(await g.ev(`return __main.engine.map.solid(${blk.cx}, ${blk.cy})`)), 'after the do, the blocks are worked out again: the gate\'s block is open');
  }
  // a gate with only a line answers as today, said by its who
  if (spot) {
    await setGates([{ map: 'brindlemere', exit: 'east', until: 't-never', line: 'Hmm, not today. (test who)', who: 'rowan', mood: 'calm' }]);
    await at(spot.x, spot.y, 'right');
    await key('right', 1200);
    must(await talking() && /test who/.test(await words()), 'a gate with only a line says it, as today');
    await close();
  }
} catch (x) { failed++; console.log(`FAIL step-906: ${x && x.stack || x}`); }
if (g) await g.close();
clearTimeout(dog);
if (failed) process.exit(1);
console.log('PASS step-906');
