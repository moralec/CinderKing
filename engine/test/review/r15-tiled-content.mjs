// Review 4 (walk), r15: core/tiled.js and core/content.js against D12/D13, cards 520-523, and the four real maps in data/.
// Run from the build folder: node test/review/r15-tiled-content.mjs
import fs from 'node:fs';
import {load, harness} from './_lib.mjs';
const T = harness('r15-tiled-content');
const tiled = await load('core/tiled.js');
const C = await load('core/content.js');
const real = (id) => JSON.parse(fs.readFileSync(`data/maps/${id}.tmj`, 'utf8'));
const getJson = (p) => { try { return Promise.resolve(JSON.parse(fs.readFileSync(p, 'utf8'))); } catch (e) { return Promise.reject(e); } };
const msg = (f) => { try { f(); } catch (e) { return e.message; } return ''; };
const amsg = async (p) => { try { await p; } catch (e) { return e; } return null; };

// --- parseMap: every error names the map (card 520: "each an Error whose message names the map's id and what is wrong") ---
const bad = (edit) => { const m = real('rowan-house'); edit(m); return msg(() => tiled.parseMap(m)); };
const cases = [
  ['no ground layer', (m) => { m.layers = m.layers.filter((l) => l.name !== 'ground'); }, /ground/],
  ['walk too short', (m) => { m.layers.find((l) => l.name === 'walk').data.pop(); }, /walk/],
  ['walk number 7', (m) => { m.layers.find((l) => l.name === 'walk').data[3] = 7; }, /walk/],
  ['door without out', (m) => { const d = m.layers.find((l) => l.type === 'objectgroup').objects[0]; d.properties = d.properties.filter((p) => p.name !== 'out'); }, /door/],
  ['unknown object type', (m) => { m.layers.find((l) => l.type === 'objectgroup').objects.push({name: 'odd', type: 'lamp', x: 0, y: 0}); }, /odd/],
  ['two spots called bed', (m) => { const g = m.layers.find((l) => l.type === 'objectgroup'); g.objects.push({...g.objects.find((o) => o.name === 'bed')}); }, /bed/],
];
for (const [what, edit, re] of cases) {
  const m = bad(edit);
  T.must(re.test(m) && /rowan-house/.test(m), `${what}: the error names the map and the part (got "${m}")`);
}
T.must(/rowan-house/.test(bad((m) => { m.type = 'tileset'; })), 'not a map: the error names the map');
// card 520: "a dir that is not one of the four" throws
const sideways = bad((m) => { m.layers.find((l) => l.type === 'objectgroup').objects[0].properties.push({name: 'dir', type: 'string', value: 'sideways'}); });
T.must(/sideways/.test(sideways) && /rowan-house/.test(sideways), `a door dir that is not up/down/left/right throws naming it (got "${sideways}")`);
// an `out` that is not "x,y" would give NaN cells and a door that leads into nowhere; D0: nothing returns a guess
const badOut = bad((m) => { m.layers.find((l) => l.type === 'objectgroup').objects[0].properties.find((p) => p.name === 'out').value = '7'; });
T.must(/out/.test(badOut) && /door/.test(badOut), `a door whose out is "7" throws naming the door and "out" (got "${badOut}")`);

// --- the four real maps: walk grid, doors, exits, spots ---
const expect = {
  brindlemere: {w: 64, h: 44, doors: 10, exits: 4, spots: 43, blocks: 1},   // 18 Dec: + ten spots for Orwyn's lost things (four a thing, one picked each game; r139); 10 Dec (45bb11a): the barn and the watermill lose their doors for locked lines, Hollis's hut and the beekeeper's cottage get rooms; the waystation ruin's spots (9 Dec); 2 Dec: + orwyn-shore, kettle-door (npc-approach); 30 Nov: + crates-fenn-wall, sacks-mill (CONTAINERS.md), pella-well, kettle-step (three stages); 29 Nov: - four keepsakes (KEEPSAKES-V2); V2SG: + crossroads-sign, notice-sign; V2PP: + hollis-bench; 28 Nov: + the twelve village things (SCENERY.md), the eight keepsakes (KEEPSAKES.md)
  'rowan-house': {w: 14, h: 11, doors: 1, exits: 0, spots: 7, blocks: 0},   // 30 Nov: + barrel (CONTAINERS.md), + window (the storm's flash)
  'brass-kettle': {w: 18, h: 14, doors: 4, exits: 0, spots: 4, blocks: 0},   // 30 Nov: + barrels-wall, crates-door (CONTAINERS.md; the bar barrels have none, out of reach); the painted room p04 (27 Nov): two doorway cells, two stairs
  'fenn-store': {w: 16, h: 12, doors: 2, exits: 0, spots: 6, blocks: 0},   // 30 Nov: + sacks, veg-crates, barrels-east (CONTAINERS.md)
};
const away = {'0,1': 'down', '0,-1': 'up', '1,0': 'right', '-1,0': 'left'};
for (const [id, x] of Object.entries(expect)) {
  const m = tiled.parseMap(real(id));
  const n = (o) => Object.keys(o).length;
  T.must(m.id === id && m.w === x.w && m.h === x.h && m.walk.length === x.w * x.h, `${id}: ${x.w} x ${x.h} (got ${m.w} x ${m.h})`);
  T.must(n(m.doors) === x.doors && n(m.exits) === x.exits && n(m.spots) === x.spots && n(m.blocks) === x.blocks,
    `${id}: ${x.doors} doors, ${x.exits} exits, ${x.spots} spots, ${x.blocks} blocks (got ${n(m.doors)}, ${n(m.exits)}, ${n(m.spots)}, ${n(m.blocks)})`);
  let doorCells = 0; for (let i = 0; i < m.walk.length; i++) if (m.walk[i] === 4) doorCells++;
  T.must(doorCells === x.doors, `${id}: every door cell of the walk grid is a door object (${doorCells} cells, ${x.doors} doors)`);
  for (const [name, d] of Object.entries(m.doors)) {
    const p = tiled.placeOf(m, name);
    T.must(tiled.kindAt(m, d.x, d.y) === 'door' && tiled.doorAt(m, d.x, d.y) === name, `${id}#${name}: its cell is a door cell`);
    T.must(tiled.kindAt(m, p.x, p.y) === 'walk', `${id}#${name}: Rowan arrives on a walk cell (${p.x},${p.y} is ${tiled.kindAt(m, p.x, p.y)})`);
    T.must(p.facing === away[`${d.out.x - d.x},${d.out.y - d.y}`], `${id}#${name}: he arrives next to the door, facing away from it (got ${p.facing})`);
  }
  for (const e of Object.values(m.exits)) for (const c of e.cells) T.must(c.x === 0 || c.y === 0 || c.x === m.w - 1 || c.y === m.h - 1, `${id}: exit cell ${c.x},${c.y} is on the edge`);
}

// --- content.js ---
// ContentError: an Error with file and field, recognisable by instanceof as well as by name
const ce = C.ContentError('x', 'data/a.json', 'f');
T.must(ce instanceof Error && ce instanceof C.ContentError && ce.name === 'ContentError', 'ContentError(...) is an Error and instanceof ContentError');
T.must(new C.ContentError('x', 'f.json') instanceof C.ContentError, 'new ContentError(...) is instanceof ContentError');

// A2 and DESIGN 4.3 write the picture next to the map file ("image": "rowan-house.png"): relative to data/maps/
const files = {
  'data/game.json': {game: 1, save: 3, save_key: 'room.save', start: {at: 'room#door'}, maps: ['room'], packs: [{file: 'data/story/P.json'}],
    files: {cast: 'c.json', items: 'i.json', shops: 's.json', texts: 't.json', layouts: 'l.json', audio: 'a.json', overlays: 'o.json',
      covers: 'cv.json', backdrops: 'b.json', battle: 'bt.json', defeat: 'd.json', srd: {rules: 'r.json', items: 'si.json', monsters: 'm.json'}}},
  'c.json': {cast: 1}, 'i.json': {items: 1, list: []}, 's.json': {shops: 1}, 't.json': {texts: 1}, 'l.json': {layouts: 1},
  'a.json': {audio: 1}, 'o.json': {overlays: 1}, 'cv.json': {}, 'b.json': {}, 'bt.json': {}, 'd.json': {}, 'r.json': {},
  'si.json': {items: []}, 'm.json': {}, 'data/story/P.json': {pack: 1},
};
const room = real('rowan-house');
room.properties.find((p) => p.name === 'id').value = 'room';
room.layers.find((l) => l.name === 'ground').image = 'room.png';
// the painted room has no over layer (27 Nov): the test gives its copy one
if (!room.layers.some((l) => l.name === 'over')) room.layers.push({id: 3, type: 'imagelayer', name: 'over', image: '', x: 0, y: 0, opacity: 1, visible: true});
room.layers.find((l) => l.name === 'over').image = '../pics/room-over.png';
files['data/maps/room.tmj'] = room;
const fake = (over = {}) => (p) => { const all = {...files, ...over}; return p in all ? Promise.resolve(structuredClone(all[p])) : Promise.reject(new Error('no ' + p)); };
const content = await C.loadContent(fake());
const rm = await C.loadMap(content, 'room', fake());
T.must(rm.ground === 'data/maps/room.png', `a picture beside the map file is data/maps/room.png (got ${rm.ground})`);
T.must(rm.over === 'data/pics/room-over.png', `"../pics/room-over.png" from data/maps/ is data/pics/room-over.png (got ${rm.over})`);

// errors name the file and the field in their message too (what the author reads), not only in .file and .field
const e1 = await amsg(C.loadContent(fake({'l.json': {layouts: 2}})));
T.must(e1 && e1.file === 'l.json' && e1.field === 'layouts' && /l\.json/.test(e1.message) && /layouts/.test(e1.message) && /2/.test(e1.message),
  `a wrong version: the message names the file, the field and the value (got "${e1 && e1.message}")`);
const g2 = structuredClone(files['data/game.json']); delete g2.files.shops;
const e2 = await amsg(C.loadContent(fake({'data/game.json': g2})));
T.must(e2 && e2.name === 'ContentError' && e2.file === 'data/game.json' && e2.field === 'files.shops' && /files\.shops/.test(e2.message),
  `game.json without files.shops: ContentError naming data/game.json and files.shops (got ${e2 && e2.name}: "${e2 && e2.message}", field ${e2 && e2.field})`);
const g3 = structuredClone(files['data/game.json']); delete g3.packs;
const e3 = await amsg(C.loadContent(fake({'data/game.json': g3})));
T.must(e3 && e3.name === 'ContentError' && e3.field === 'packs', `game.json without packs: ContentError, field packs (got ${e3 && e3.name}: "${e3 && e3.message}")`);
const g4 = structuredClone(files['data/game.json']); g4.start.at = 'nowhere#door';
const e4 = await amsg(C.loadContent(fake({'data/game.json': g4})));
T.must(e4 && e4.field === 'start.at' && /nowhere/.test(e4.message), `an unknown start map is named in the message (got "${e4 && e4.message}")`);
const e5 = await amsg(C.loadContent(fake({'si.json': {}})));
T.must(e5 && e5.name === 'ContentError' && e5.file === 'si.json' && e5.field === 'items', `an SRD items file with no items list: ContentError naming it (got ${e5 && e5.name}: "${e5 && e5.message}")`);
const e6 = await amsg(C.loadContent(fake({'i.json': {items: 1, list: [{id: 'a'}, {name: 'no id'}]}})));
T.must(e6 && e6.name === 'ContentError' && e6.file === 'i.json' && /list/.test(e6.field || ''), `a story item without an id: ContentError naming the file and list (got ${e6 && e6.name}: "${e6 && e6.message}")`);
const e7 = await amsg(C.loadMap(content, 'cellar', fake()));
T.must(e7 && /cellar/.test(e7.message), `an unknown map id is named in the message (got "${e7 && e7.message}")`);
const broken = structuredClone(room); broken.layers = broken.layers.filter((l) => l.name !== 'walk');
const e8 = await amsg(C.loadMap({...content, maps: {}}, 'room', fake({'data/maps/room.tmj': broken})));
T.must(e8 && e8.file === 'data/maps/room.tmj' && /room\.tmj/.test(e8.message) && /walk/.test(e8.message), `a broken map: the message names the file and the layer (got "${e8 && e8.message}")`);

// the real content loads whole, items as one table by id (A5), and each map resolves its pictures to files that exist
if (fs.existsSync('data/game.json')) {
  const c = await C.loadContent(getJson);
  T.must(c.items['rapier'] && c.items['brass-key'] && c.items['club'], 'the real items: SRD and story items in one table by id');
  for (const id of c.game.maps) {
    const m = await C.loadMap(c, id, getJson);
    T.must(fs.existsSync(m.ground) && (m.over === null || fs.existsSync(m.over)), `${id}: ground and over resolve to files that exist (${m.ground}, ${m.over})`);
  }
  const r = C.resolve(c, c.game.start.at);
  T.must(r.map === 'brindlemere' && r.x === 43 && r.y === 33 && r.facing === 'down', `the start place resolves to 43,33 facing down (got ${JSON.stringify(r)})`);
}
T.end();
