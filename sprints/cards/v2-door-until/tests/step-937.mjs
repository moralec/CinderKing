// step 937 (core/passage.js: one answer from the story pack and the map): node plans/v2-door-until/tests/step-937.mjs (build folder; exit 0 = pass)
// Design docs/designs/door-conditions/DESIGN.md D3, D4, D12 (approved 1 Dec). shutBy(map, kind, name, state, content) gives null
// (open) or {steps, refresh}: the pack first (a door's lock line, lockFor; an exit's or a block's first closed gate with a line or a
// do, gateAt), then the map object's own `until`, with its `shut` line from data/texts.json `shut` ([] when it has none: shut and
// silent). A closed gate with neither line nor do lets the hero through. closedOn gives the closed blocks of both; exitTo the pack
// gate's `to`, else the exit's own. In Node, on stand-ins made here (the map from tests/_ways.mjs, a pack and texts).
import fs from 'node:fs'; import path from 'node:path';
import { waysTmj, LINES, use } from './_ways.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-937: ${msg}`); } };
const J = (x) => JSON.stringify(x);
const throws = (f, re) => { try { f(); return 'no error'; } catch (e) { return re.test(e && e.message) ? '' : String(e && e.message); } };
try {
  must(fs.existsSync(path.resolve('core/passage.js')), 'core/passage.js exists');
  const P = await use('core/passage.js');
  const { parseMap } = await use('core/tiled.js');
  for (const f of ['shutBy', 'closedOn', 'exitTo']) must(typeof P[f] === 'function', `core/passage.js exports ${f}`);
  const map = parseMap(waysTmj());
  const st = (flags = []) => ({ flags, quests: {}, bag: {}, used: [], gold: 0, hero: { worn: {} }, asked: {} });
  const say = (line) => J([{ say: [line] }]);
  const content = (pack = {}) => ({ pack: { quests: {}, ...pack }, texts: { shut: { ...LINES } } });
  const C0 = content();

  // ---- doors
  let r = P.shutBy(map, 'door', 'hut', st(), C0);
  must(r && J(r.steps) === say(LINES['hut-shut']) && r.refresh === false, `door: map shut with a line: says its shut line (got ${J(r)})`);
  must(P.shutBy(map, 'door', 'hut', st(['flag-hut']), C0) === null, 'door: map until true and no lock: open (null)');
  r = P.shutBy(map, 'door', 'shed', st(), C0);
  must(r && J(r.steps) === '[]', `door: map shut with no shut line: shut and silent, steps [] (got ${J(r)})`);
  const Clock = content({ locks: [{ door: 'ways#hut', when: 'storm', line: 'Lock line.' }] });
  must(J((P.shutBy(map, 'door', 'hut', st(['storm']), Clock) || {}).steps) === say('Lock line.'), 'door: pack lock and map both shut: the lock line (the pack first)');
  must(J((P.shutBy(map, 'door', 'hut', st(['storm', 'flag-hut']), Clock) || {}).steps) === say('Lock line.'), 'door: pack lock shut, map open: the lock line');
  must(J((P.shutBy(map, 'door', 'hut', st([]), Clock) || {}).steps) === say(LINES['hut-shut']), 'door: lock not on, map shut: the map\'s line');
  const noRoom = parseMap(waysTmj((o) => { const d = o.find((q) => q.name === 'shed'); d.properties = d.properties.filter((p) => p.name !== 'to'); }));
  must(J((P.shutBy(noRoom, 'door', 'shed', st(), content({ doors: { '*': { line: { new: 'Nobody in.' } } } })) || {}).steps) === say('Nobody in.'), 'door with no to: the pack\'s doors line first (lockFor with no room)');

  // ---- exits
  must(J((P.shutBy(map, 'exit', 'east', st(), C0) || {}).steps) === say(LINES['east-shut']), 'exit: map shut: its shut line');
  must(P.shutBy(map, 'exit', 'east', st(['flag-east']), C0) === null, 'exit: map open, no gate: null');
  must(P.shutBy(map, 'exit', 'west', st(), C0) === null, 'exit with no until: open');
  const gLine = { map: 'ways', exit: 'east', until: 'g-open', line: 'Gate line.', who: 'hero-x', mood: 'calm' };
  r = P.shutBy(map, 'exit', 'east', st(['flag-east']), content({ gates: [gLine] }));
  must(r && J(r.steps) === J([{ say: ['Gate line.'], who: 'hero-x', mood: 'calm' }]) && r.refresh === false, `exit: closed gate with a line, map open: the gate's line by its who (got ${J(r)})`);
  r = P.shutBy(map, 'exit', 'east', st(), content({ gates: [gLine] }));
  must(r && r.steps[0].say[0] === 'Gate line.', 'exit: gate and map both shut: the gate\'s line (the pack first)');
  must(J((P.shutBy(map, 'exit', 'east', st(['g-open']), content({ gates: [gLine] })) || {}).steps) === say(LINES['east-shut']), 'exit: gate open, map shut: the map\'s line');
  const gDo = { map: 'ways', exit: 'east', until: 'g-done', do: [{ 'set-flag': 'g-done' }] };
  r = P.shutBy(map, 'exit', 'east', st(['flag-east']), content({ gates: [gDo] }));
  must(r && J(r.steps) === J(gDo.do) && r.refresh === true, `exit: closed gate with a do: its do, refresh true (got ${J(r)})`);
  const gNone = { map: 'ways', exit: 'east', until: 'g-never' };
  must(P.shutBy(map, 'exit', 'east', st(['flag-east']), content({ gates: [gNone] })) === null, 'exit: closed gate with neither line nor do, map open: lets the hero through (D12)');
  must(J((P.shutBy(map, 'exit', 'east', st(), content({ gates: [gNone] })) || {}).steps) === say(LINES['east-shut']), 'exit: closed gate with neither, map shut: the map\'s line');

  // ---- blocks
  must(J((P.shutBy(map, 'block', 'fence', st(), C0) || {}).steps) === say(LINES['fence-shut']), 'block: map shut: its shut line');
  must(P.shutBy(map, 'block', 'fence', st(['flag-fence']), C0) === null, 'block: map open: null');
  const gBlock = { map: 'ways', block: 'fence', until: 'b-open', line: 'Block gate.' };
  must(J((P.shutBy(map, 'block', 'fence', st(['flag-fence']), content({ gates: [gBlock] })) || {}).steps) === say('Block gate.'), 'block: closed gate, map open: the gate\'s line');
  must(J((P.shutBy(map, 'block', 'fence', st(), content({ gates: [gBlock] })) || {}).steps) === say('Block gate.'), 'block: both shut: the gate\'s line');

  // ---- closedOn: the pack's closed blocks first, then the map's, each once
  must(J(P.closedOn(map, st(), C0)) === '["fence"]' && J(P.closedOn(map, st(['flag-fence']), C0)) === '[]', 'closedOn: a map block whose until is false, and not once it is true');
  const two = parseMap(waysTmj((o) => o.push({ id: 9, name: 'wall2', type: 'block', x: 16, y: 48, width: 16, height: 16 })));
  must(J(P.closedOn(two, st(['flag-fence']), content({ gates: [{ map: 'ways', block: 'wall2', until: 'w' }] }))) === '["wall2"]', 'closedOn: a pack gate\'s block (no until on the map object)');
  must(J(P.closedOn(two, st(), content({ gates: [{ map: 'ways', block: 'wall2', until: 'w' }, { map: 'ways', block: 'fence', until: 'w' }] }))) === '["wall2","fence"]', 'closedOn: pack order first, each name once');

  // ---- exitTo
  must(P.exitTo(map, 'west', C0) === 'sample-yard#door', 'exitTo: no gate: the exit\'s own to');
  must(P.exitTo(map, 'east', content({ gates: [{ map: 'ways', exit: 'east', to: 'sample-hall#door', until: 'x' }] })) === 'sample-hall#door', 'exitTo: the pack gate\'s to first');
  const noTo = parseMap(waysTmj((o) => { const x = o.find((q) => q.name === 'west'); delete x.properties; }));
  r = throws(() => P.exitTo(noTo, 'west', C0), /exit leads nowhere: "ways#west"/);
  must(!r, `exitTo: neither gives a to: "exit leads nowhere" (${r})`);

  // ---- a missing line id names it
  r = throws(() => P.shutBy(map, 'door', 'hut', st(), { pack: { quests: {} }, texts: { shut: {} } }), /hut-shut/);
  must(!r, `a shut id with no line in data/texts.json shut throws, naming the id (${r})`);

  const src = fs.readFileSync(path.resolve('core/passage.js'), 'utf8');
  must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'core/passage.js: named exports only, no Phaser, window or document');
} catch (e) { failed++; console.log(`FAIL step-937: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
console.log(failed ? `step-937: ${failed} check(s) failed` : 'step-937: all checks pass');
process.exit(failed ? 1 : 0);
