// step 811 (data: the two signs in the story pack; A on a sign shows its words, no speaker): node plans/v2-signs/tests/step-811.mjs
// (in the build folder; exit 0 = pass). Node: the real walk, story rules and map file, with a small stand-in engine.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import {execFileSync} from 'node:child_process';
const load = async (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-811: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
const want = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-signs/assets/signs-811.json'), 'utf8')).things;
let pack = null;
try { pack = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/story/P.json'), 'utf8')); } catch (e) { must(false, `data/story/P.json is not valid JSON: ${e.message}`); }
if (pack) {
  const th = pack.things || [];
  must(same(th.slice(-2), want), `the last two things of P.json are the asset's two signs, exactly and in order (got ${JSON.stringify(th.slice(-2).map((t) => t.id))})`);
  must(th.filter((t) => t.id === 'crossroads-sign' || t.id === 'notice-sign').length === 2, 'each sign is in the pack once');
  for (const id of ['oak-shield', 'moonpetal-bottle', 'brass-key-nest', 'ham-thief', 'fathers-chest', 'hearth', 'bookshelf', 'bed']) must(th.some((t) => t.id === id), `the thing "${id}" is kept`);
  must(pack.pack && pack.chapter === 'P' && pack.talks && pack.scenes && pack.quests && pack.journal && pack.texts, 'the other keys of the pack are kept');
  // A on each sign: the walk runs its pages as narration (a say with no `who`)
  const tiled = await load('core/tiled.js'); const W = await load('systems/walk.js'); const {newState} = await load('core/state.js');
  const rd = (p) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'));
  const game = rd('data/game.json'); const rules = rd('data/srd/rules.json');
  const map = tiled.parseMap(rd('data/maps/brindlemere.tmj'));
  async function readSign(x, y, facing) {
    const rowan = {x, y, facing}; let things = []; const ran = [];
    const e = {config: {WALK_MS: 180, TILE: 16},
      map: {current: () => map, setBlocks() {}, solid: (cx, cy) => tiled.kindAt(map, cx, cy) !== 'walk' && tiled.kindAt(map, cx, cy) !== 'door'},
      actors: {where: (id) => (id === 'rowan' ? {...rowan} : null), face(id, d) { if (id === 'rowan') rowan.facing = d; },
        at: (cx, cy) => { const t = things.find((q) => q.x === cx && q.y === cy); return t ? {kind: 'thing', id: t.id, solid: t.solid} : null; },
        async setPlaces() {}, async setThings(list) { things = list; }, async put() {}, async step() {}},
      fx: {overlay() {}, isBlack: () => false, async fade() {}},
      content: {maps: {brindlemere: map}, overlays: rd('data/overlays.json'), pack},
      state: newState(game, rules), runner: {running: () => false, async run(s) { ran.push(s); }},
      talk: {async say() {}, async choose() { return 0; }}, input: {down: () => false}};
    e.walk = W.createWalk(e); await e.walk.refresh(); await e.walk.mode.press('a');
    return {ran, things};
  }
  // since 29 Nov a sign is read by Rowan (the words kept exactly; the narrator is gone): its entry's do is the say, with who rowan
const pagesOf = (id) => want.find((t) => t.id === id).says[0].do;
  let r = await readSign(36, 32, 'up');
  must(r.things.some((t) => t.id === 'crossroads-sign' && t.x === 36 && t.y === 31), `the crossroads sign stands on 36,31 (things ${JSON.stringify(r.things.map((t) => [t.id, t.x, t.y]))})`);
  must(r.ran.length === 1 && same(r.ran[0], pagesOf('crossroads-sign')), `A facing the crossroads sign (from 36,32, up) Rowan reads it (got ${JSON.stringify(r.ran)})`);
  must(r.ran[0] && (r.ran[0][0].say[1].text || r.ran[0][0].say[1]).startsWith('North: Larkspur Fields.'), 'its directions name the real neighbours (north Larkspur Fields)');
  r = await readSign(55, 20, 'up');
  must(r.ran.length === 1 && same(r.ran[0], pagesOf('notice-sign')), `A facing the notice board (from 55,20, up) Rowan reads the notices (got ${JSON.stringify(r.ran)})`);
  r = await readSign(36, 32, 'left');
  // since V2AR (28 Nov, the author: found from any adjacent square): facing away, the sign beside him is read all the same
  must(r.ran.length === 1 && same(r.ran[0], pagesOf('crossroads-sign')), `facing away from the sign beside him, A reads it (V2AR) (got ${JSON.stringify(r.ran)})`);
  r = await readSign(36, 32, 'up'); const r2 = await readSign(36, 32, 'up');
  must(r2.ran.length === 1, 'a sign is read again and again (not once)');
}
try { execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), stdio: 'pipe'}); } catch (e) { must(false, `test/data-check.mjs fails: ${String(e.stdout || '').split('\n').filter((l) => /FAIL|fail|Error/.test(l)).slice(0, 3).join(' | ')}`); }
} catch (e) { failed++; console.log(`FAIL step-811: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-811' : 'PASS step-811'); process.exit(failed ? 1 : 0);
