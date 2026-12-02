// step 948 (test/data-check.mjs: a place's face and walk, the cast's wander): node plans/v2-people/tests/step-948.mjs (build folder; exit 0 = pass)
// Design docs/designs/behaviour-pieces/DESIGN.md D6, D9 (approved 1 Dec). The data checker passes on the sample game, and on a copy of
// it where the keeper wanders in a zone "nook" added to the hall and keeps her facing, with cast.json `wander`; each break fails,
// naming the place (or, for the cast, the places that wander): a face not in core/schema.json, a walk that is not {wander: <zone>}, a
// zone the map has not, a zone an encounter reads, a wanderer with no cast `wander`, a cast `wander` with a bad pause.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { SAMPLE } from './_people.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-948: ${msg}`); } };
const check = (dir) => { const r = spawnSync(process.execPath, ['test/data-check.mjs', '--content', dir], { encoding: 'utf8', timeout: 120000 }); return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') }; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'step-948-'));
try {
  must(check(SAMPLE).ok, 'the sample game passes the data checker');
  // a copy of the sample game, changed by `edit({pack, cast, hall})`
  let n = 0;
  const copy = (edit) => {
    const d = path.join(tmp, 'g' + (n++)); fs.cpSync(SAMPLE, d, { recursive: true });
    const rd = (p) => JSON.parse(fs.readFileSync(path.join(d, p), 'utf8')), wr = (p, j) => fs.writeFileSync(path.join(d, p), JSON.stringify(j, null, 1));
    const f = { pack: rd('data/story/S.json'), cast: rd('data/cast.json'), hall: rd('data/maps/sample-hall.tmj') };
    const objs = f.hall.layers.find((l) => l.type === 'objectgroup').objects;
    objs.push({ id: 90, name: 'nook', type: 'zone', x: 2 * 16, y: 5 * 16, width: 3 * 16, height: 2 * 16, rotation: 0, visible: true });
    edit(f);
    wr('data/story/S.json', f.pack); wr('data/cast.json', f.cast); wr('data/maps/sample-hall.tmj', f.hall);
    return d;
  };
  const good = (f) => { f.pack.places[0].walk = { wander: 'nook' }; f.pack.places[0].face = 'keep'; f.cast.wander = { pause_ms: [800, 2000] }; };
  const g = check(copy(good));
  must(g.ok, `the keeper wandering in "nook", face keep, with cast.json wander: passes (${g.out.split('\n').filter((l) => l.startsWith('FAIL')).join(' | ')})`);
  must(check(copy((f) => { f.pack.places[0].face = 'hero'; })).ok, 'face "hero" with no walk and no cast wander: passes');
  // since R5 the sample game has two packs, merged later-first, so the keeper's place index is not 0: any index
  const PLACE = /places\.\d+ \(keeper-wren at sample-hall#keeper\)/;
  const breaks = [
    ['a face not in the schema', (f) => { good(f); f.pack.places[0].face = 'sideways'; }, PLACE, /face "sideways"/],
    ['a walk that is not an object', (f) => { good(f); f.pack.places[0].walk = 'nook'; }, PLACE, /walk/],
    ['a walk with another key', (f) => { good(f); f.pack.places[0].walk = { wander: 'nook', speed: 2 }; }, PLACE, /walk/],
    ['a zone the map has not', (f) => { good(f); f.pack.places[0].walk = { wander: 'nowhere' }; }, PLACE, /"nowhere" is not a zone of the map sample-hall/],
    ['a zone an encounter reads', (f) => { good(f); f.pack.places[0].at = 'sample-yard#parcel'; f.pack.places[0].walk = { wander: 'tide-pools' }; }, /places\.\d+ \(keeper-wren at sample-yard#parcel\)/, /encounters/],
    ['a wanderer with no cast wander', (f) => { good(f); delete f.cast.wander; }, PLACE, /cast\.json wander/],
    ['a cast wander with min over max', (f) => { good(f); f.cast.wander = { pause_ms: [2000, 800] }; }, PLACE, /pause_ms/],
    ['a cast wander with one number', (f) => { f.cast.wander = { pause_ms: [800] }; }, /cast\.json wander/, /pause_ms/],
    ['a cast wander with another key', (f) => { good(f); f.cast.wander = { pause_ms: [800, 2000], speed: 1 }; }, PLACE, /cast\.json wander/],
  ];
  for (const [what, edit, names, says] of breaks) {
    const r = check(copy(edit));
    const lines = r.out.split('\n').filter((l) => l.startsWith('FAIL'));
    must(!r.ok, `${what}: the data checker fails`);
    must(lines.some((l) => names.test(l) && says.test(l)), `${what}: a FAIL line names the place and the fault (${lines.join(' | ').slice(0, 300)})`);
  }
  const src = fs.readFileSync(path.resolve('test/data-check.mjs'), 'utf8');
  must(/SCHEMA\.places/.test(src) && /SCHEMA\.cast/.test(src), 'the data checker reads the values from core/schema.json (places, cast)');
} catch (e) { failed++; console.log(`FAIL step-948: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `step-948: ${failed} check(s) failed` : 'step-948: all checks pass');
process.exit(failed ? 1 : 0);
