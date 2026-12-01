// step 938 (core/content.js: loadMap checks the map's ways): node plans/v2-door-until/tests/step-938.mjs (build folder; exit 0 = pass)
// Design docs/designs/door-conditions/DESIGN.md D5 (approved 1 Dec). When a map is added, loadMap stops with a ContentError on a
// `shut` id that is not a line of data/texts.json `shut`, and on an exit whose own `to` differs from the `to` of the pack's first
// gate of that exit; so a broken way fails before the first walk into it. In Node, on the sample game (test/sample-game) with the
// map "ways" of tests/_ways.mjs added.
import { waysTmj, sampleFiles, LINES, use } from './_ways.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-938: ${msg}`); } };
const rejects = async (p, re) => { try { await p; return 'no error'; } catch (e) { return re.test(e && e.message) && e.name === 'ContentError' ? '' : `${e && e.name}: ${e && e.message}`; } };
const setProp = (objects, name, key, value) => { const o = objects.find((q) => q.name === name); o.properties = (o.properties || []).filter((p) => p.name !== key);
  if (value !== undefined) o.properties.push({ name: key, type: 'string', value }); };
try {
  const C = await use('core/content.js');
  const load = async (tmj, lines = LINES, gates = null) => {
    const getJson = sampleFiles({ 'data/maps/ways.tmj': tmj }, lines);
    const content = await C.loadContent(getJson);
    if (gates) content.pack.gates = gates;
    return { content, map: () => C.loadMap(content, 'ways', getJson) };
  };
  // ---- the good map loads, and so does every map of the sample game
  let L = await load(waysTmj());
  const m = await L.map();
  must(m && m.doors.hut.shut === 'hut-shut' && m.exits.east.to === 'sample-yard#door', 'the map "ways" with its shut lines in data/texts.json loads');
  for (const id of L.content.game.maps.filter((x) => x !== 'ways')) {
    try { await C.loadMap(L.content, id, sampleFiles()); } catch (e) { must(false, `the sample game's map ${id} still loads (${e.message})`); }
  }
  // ---- a shut id with no line
  for (const [kind, name] of [['door', 'hut'], ['exit', 'east'], ['block', 'fence']]) {
    L = await load(waysTmj((o) => setProp(o, name, 'shut', 'no-such-line')));
    const r = await rejects(L.map(), new RegExp(`data/maps/ways\\.tmj.*${kind} "${name}".*no-such-line`));
    must(!r, `a ${kind}'s shut id with no line in data/texts.json shut: a ContentError naming the map file, the ${kind} and the id (${r})`);
  }
  L = await load(waysTmj(), null);
  must(!(await rejects(L.map(), /hut-shut/)), 'with no `shut` in data/texts.json at all, the first shut id is named');
  // ---- an exit's to against the pack's gate
  L = await load(waysTmj(), LINES, [{ map: 'ways', exit: 'east', to: 'sample-hall#door', until: 'x', line: 'Gate.' }]);
  let r = await rejects(L.map(), /data\/maps\/ways\.tmj.*exit "east".*sample-yard#door.*sample-hall#door/);
  must(!r, `an exit whose to differs from its gate's to: a ContentError naming the exit and both places (${r})`);
  L = await load(waysTmj(), LINES, [{ map: 'ways', exit: 'east', to: 'sample-yard#door', until: 'x' }]);
  let ok = true; try { await L.map(); } catch (e) { ok = false; } must(ok, 'an exit whose to equals its gate\'s to loads');
  L = await load(waysTmj(), LINES, [{ map: 'ways', exit: 'east', until: 'x', line: 'Gate.' }, { map: 'other', exit: 'east', to: 'sample-hall#door', until: 'x' }]);
  ok = true; try { await L.map(); } catch (e) { ok = false; } must(ok, 'a gate with no to, or a gate on another map, is no clash');
} catch (e) { failed++; console.log(`FAIL step-938: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
console.log(failed ? `step-938: ${failed} check(s) failed` : 'step-938: all checks pass');
process.exit(failed ? 1 : 0);
