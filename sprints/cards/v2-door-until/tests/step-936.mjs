// step 936 (core/tiled.js: a way's until, shut and an exit's to): node plans/v2-door-until/tests/step-936.mjs (build folder; exit 0 = pass)
// Design docs/designs/door-conditions/DESIGN.md D1, D5 (approved 1 Dec). A door, an exit or a block in a Tiled map may carry `until`
// (open while true; conditions joined by commas must all hold) and `shut` (a line id of data/texts.json `shut`); an exit may carry
// `to`. parseMap gives them back (until as a list, shut a string, an exit's to), each only when the map gives it, so a map without
// them parses exactly as before (card V2WA's step 520 compares a door's object whole); it stops on a condition cond.js does not
// know, naming the map and the object. In Node, on a map made here (tests/_ways.mjs) and the sample game's maps.
import fs from 'node:fs'; import path from 'node:path';
import { waysTmj, SAMPLE, use } from './_ways.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-936: ${msg}`); } };
const J = (x) => JSON.stringify(x);
const throws = (f, re) => { try { f(); return 'no error'; } catch (e) { return re.test(e && e.message) ? '' : String(e && e.message); } };
const setProp = (objects, name, key, value) => { const o = objects.find((q) => q.name === name); o.properties = (o.properties || []).filter((p) => p.name !== key);
  if (value !== undefined) o.properties.push({ name: key, type: 'string', value }); };
try {
  const { parseMap } = await use('core/tiled.js');
  const m = parseMap(waysTmj());
  // ---- the properties come back
  must(J(m.doors.hut.until) === '["flag-hut"]' && m.doors.hut.shut === 'hut-shut', `door hut: until ["flag-hut"], shut "hut-shut" (got ${J(m.doors.hut)})`);
  must(J(m.doors.shed.until) === '["flag-shed"]' && !('shut' in m.doors.shed), `door shed: until ["flag-shed"], no shut key (got ${J(m.doors.shed)})`);
  must(m.doors.hut.to === 'sample-hall#door' && J(m.doors.hut.out) === '{"x":2,"y":1}' && m.doors.hut.dir === null, 'door hut: out, to and dir as before');
  must(m.exits.east.to === 'sample-yard#door' && J(m.exits.east.until) === '["flag-east"]' && m.exits.east.shut === 'east-shut', `exit east: to, until, shut (got ${J({ ...m.exits.east, cells: undefined })})`);
  must(m.exits.west.to === 'sample-yard#door' && !('until' in m.exits.west) && !('shut' in m.exits.west), 'exit west: its to; no until or shut key');
  must(m.exits.east.cells.length === 3 && m.exits.east.cells.every((c) => c.x === 7), 'exit east: its cells as before (column 7, three cells)');
  must(J(m.blocks.fence.until) === '["flag-fence"]' && m.blocks.fence.shut === 'fence-shut' && J(m.blocks.fence.cells) === '[{"x":4,"y":3}]', `block fence: cells, until, shut (got ${J(m.blocks.fence)})`);
  // ---- a list with commas, trimmed; the forms of cond.js
  const l = parseMap(waysTmj((o) => setProp(o, 'hut', 'until', ' flag-hut ,  not:stage:q:0, has:key ')));
  must(J(l.doors.hut.until) === '["flag-hut","not:stage:q:0","has:key"]', `until with commas: a list, each trimmed (got ${J(l.doors.hut.until)})`);
  // ---- errors name the map and the object
  let r = throws(() => parseMap(waysTmj((o) => setProp(o, 'hut', 'until', 'flag-hut, Not A Flag'))), /map "ways".*door "hut".*until/);
  must(!r, `a door's unknown condition throws, naming map "ways" and door "hut" (${r})`);
  r = throws(() => parseMap(waysTmj((o) => setProp(o, 'east', 'until', 'stage:'))), /map "ways".*exit "east"/);
  must(!r, `an exit's unknown condition throws, naming the exit (${r})`);
  r = throws(() => parseMap(waysTmj((o) => setProp(o, 'fence', 'until', 'done:'))), /map "ways".*block "fence"/);
  must(!r, `a block's unknown condition throws, naming the block (${r})`);
  r = throws(() => parseMap(waysTmj((o) => setProp(o, 'fence', 'until', ' , '))), /map "ways".*block "fence".*until/);
  must(!r, `an until with no condition in it throws (${r})`);
  r = throws(() => parseMap(waysTmj((o) => setProp(o, 'hut', 'shut', '  '))), /map "ways".*door "hut".*shut/);
  must(!r, `an empty shut throws (${r})`);
  // ---- no property: as before, plus the new keys at null
  const bare = parseMap(waysTmj((o) => { for (const n of ['hut', 'east', 'fence']) { setProp(o, n, 'until'); setProp(o, n, 'shut'); } setProp(o, 'east', 'to'); }));
  must(J(bare.doors.hut) === J({ x: 2, y: 0, out: { x: 2, y: 1 }, to: 'sample-hall#door', dir: null }) && J(bare.exits.east) === J({ cells: m.exits.east.cells })
    && J(bare.blocks.fence) === J({ cells: [{ x: 4, y: 3 }] }), `with none of the properties: the objects of before, no new key (got ${J([bare.doors.hut, bare.exits.east, bare.blocks.fence])})`);
  // ---- every map of the sample game: the keys of before, plus until and shut (and to on exits) only where the map file gives them
  // (the sample game may use them itself, after this card)
  const game = JSON.parse(fs.readFileSync(path.join(SAMPLE, 'data/game.json'), 'utf8'));
  const raw = (tmj, name, key) => { for (const l of tmj.layers) for (const o of l.objects || []) if (o.name === name) { const q = (o.properties || []).find((p) => p.name === key); if (q) return q.value; } return undefined; };
  const fits = (got, rawValue) => (rawValue === undefined ? got === undefined : got !== undefined);
  const keysOk = (o, base) => Object.keys(o).every((k) => base.includes(k) || (['until', 'shut', 'to'].includes(k) && o[k] !== undefined)) && base.every((k) => k in o);
  for (const id of game.maps) {
    const tmj = JSON.parse(fs.readFileSync(path.join(SAMPLE, 'data/maps', id + '.tmj'), 'utf8'));
    const sm = parseMap(tmj);
    for (const [n, d] of Object.entries(sm.doors)) must(keysOk(d, ['x', 'y', 'out', 'to', 'dir']) && 'to' in d && fits(d.until, raw(tmj, n, 'until')) && fits(d.shut, raw(tmj, n, 'shut')), `${id}: door ${n} has the keys of before, plus until and shut only where the map gives them (got ${J(d)})`);
    for (const [n, x] of Object.entries(sm.exits)) must(keysOk(x, ['cells']) && fits(x.until, raw(tmj, n, 'until')) && fits(x.shut, raw(tmj, n, 'shut')) && fits(x.to, raw(tmj, n, 'to')), `${id}: exit ${n}: cells, and to, until, shut only where given`);
    for (const [n, b] of Object.entries(sm.blocks)) must(keysOk(b, ['cells']) && fits(b.until, raw(tmj, n, 'until')) && fits(b.shut, raw(tmj, n, 'shut')), `${id}: block ${n}: cells, and until, shut only where given`);
  }
  const src = fs.readFileSync(path.resolve('core/tiled.js'), 'utf8');
  must(/from\s+'\.\/cond\.js'/.test(src), "core/tiled.js checks each condition with cond.js's parse (import from './cond.js')");
} catch (e) { failed++; console.log(`FAIL step-936: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
console.log(failed ? `step-936: ${failed} check(s) failed` : 'step-936: all checks pass');
process.exit(failed ? 1 : 0);
