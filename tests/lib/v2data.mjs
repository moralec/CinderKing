// v2data.mjs - the game's data read from disk for an engine-v2 build (data/game.json and the files it lists), in the one shape the
// suite uses for both builds (DESIGN 8.1, job T-01). Node built-ins only. Nothing here reads the game in the browser.
//
//   loadV2(dir)        -> the v2 data: { v2: true, game, maps, packs, pack, cast, items, monsters, rules, texts, layouts, shops, ... ,
//                         shape, world (a stand-in of the old world.json, so the old part files still register), missing: [...] }
//   shapeOld(D)        -> the same `shape` made from an old build's data/world.json
//   parseTmj(json, id) -> a map: { id, name, w, h, walk: [kind per cell], doors, exits, blocks, zones, spots }
//   resolve(D, 'map#name') -> { map, x, y, facing } (a spot, or a door's out cell facing away from the door), or null
//
// The walk grid of a map file (APPENDIX-A A2): 1 walk, 2 solid, 3 water (solid), 4 door.
import fs from 'node:fs';
import path from 'node:path';

export const WALK = { walk: 1, solid: 2, water: 3, door: 4 };
const TILE = 16;
const prop = (o, name) => { const p = (o.properties || []).find((q) => q.name === name); return p ? p.value : undefined; };

/** a Tiled map file as the suite needs it (cells, not pixels) */
export function parseTmj(m, id) {
  const tw = m.tilewidth || TILE, th = m.tileheight || TILE;
  const out = { id: prop(m, 'id') || id, name: prop(m, 'name') || id, made: prop(m, 'made') || null, w: m.width, h: m.height,
    walk: null, ground: null, over: null, doors: [], exits: [], blocks: [], zones: [], counters: [], spots: {} };
  const cells = (o) => { const x0 = Math.floor(o.x / tw), y0 = Math.floor(o.y / th), cw = Math.max(1, Math.round((o.width || tw) / tw)), ch = Math.max(1, Math.round((o.height || th) / th)), c = [];
    for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) c.push([x, y]); return c; };
  for (const L of m.layers || []) {
    if (L.type === 'tilelayer' && L.name === 'walk') out.walk = L.data.slice();
    else if (L.type === 'imagelayer' && L.name === 'ground') out.ground = L.image;
    else if (L.type === 'imagelayer' && L.name === 'over') out.over = L.image;
    else if (L.type === 'objectgroup') for (const o of L.objects || []) {
      const x = Math.floor(o.x / tw), y = Math.floor(o.y / th);
      if (o.type === 'door') { const os = String(prop(o, 'out') || '').split(',').map(Number);
        out.doors.push({ name: o.name, x, y, out: os.length === 2 && os.every(Number.isFinite) ? { x: os[0], y: os[1] } : null, to: prop(o, 'to') || null, dir: prop(o, 'dir') || null }); }
      else if (o.type === 'exit') out.exits.push({ name: o.name, cells: cells(o) });
      else if (o.type === 'block') out.blocks.push({ name: o.name, cells: cells(o), until: prop(o, 'until') || null });   // until: a map way's own condition (core/passage.js)
      else if (o.type === 'zone') out.zones.push({ name: o.name, cells: cells(o) });
      else if (o.type === 'spot') out.spots[o.name] = { x, y };
      else if (o.type === 'counter') out.counters.push(...cells(o));   // A2 amendment, 27 Nov: talked across
    }
  }
  return out;
}

/** the kind of a cell (WALK), 2 (solid) off the map */
export const kindAt = (map, x, y) => (x < 0 || y < 0 || x >= map.w || y >= map.h || !map.walk ? WALK.solid : map.walk[y * map.w + x]);

/** 'map#name' -> { map, x, y, facing } on the loaded maps: a spot, or a door's out cell facing away from the door */
export function resolve(D, ref) {
  if (typeof ref !== 'string' || !ref.includes('#')) return null;
  const [mid, name] = ref.split('#'), m = D.maps[mid];
  if (!m) return null;
  if (m.spots[name]) return { map: mid, x: m.spots[name].x, y: m.spots[name].y, facing: null };
  const d = m.doors.find((q) => q.name === name);
  if (d && d.out) { const dx = d.out.x - d.x, dy = d.out.y - d.y;
    return { map: mid, x: d.out.x, y: d.out.y, facing: dy > 0 ? 'down' : dy < 0 ? 'up' : dx > 0 ? 'right' : 'left' }; }
  return null;
}

const readJson = (dir, rel) => JSON.parse(fs.readFileSync(path.join(dir, rel), 'utf8'));
const exists = (dir, rel) => !!rel && fs.existsSync(path.join(dir, rel));

/** an engine-v2 build's data. A file the manifest lists but the folder lacks is named in `missing`; nothing throws for it. */
export function loadV2(dir) {
  const D = { dir, v2: true, missing: [], game: null, maps: {}, packs: {}, pack: null, cast: null, items: [], monsters: [], rules: null,
    texts: null, layouts: null, shops: null, covers: null, overlays: null, defeat: null, portraits: null, sprites: null, attribution: '' };
  const opt = (rel) => { if (!rel) return null; if (!exists(dir, rel)) { D.missing.push(rel); return null; } try { return readJson(dir, rel); } catch (e) { D.missing.push(rel + ' (' + e.message + ')'); return null; } };
  if (!exists(dir, 'data/game.json')) D.missing.push('data/game.json');
  else D.game = readJson(dir, 'data/game.json');
  const G = D.game || { files: {}, maps: [], packs: [] }, F = G.files || {};
  for (const id of G.maps || []) { const m = opt(`data/maps/${id}.tmj`); if (m) D.maps[id] = parseTmj(m, id); }
  for (const p of G.packs || []) { const pk = opt(p.file); if (pk) D.packs[p.chapter] = pk; }
  D.pack = D.packs.P || Object.values(D.packs)[0] || null;
  D.cast = opt(F.cast); D.texts = opt(F.texts); D.layouts = opt(F.layouts); D.shops = opt(F.shops); D.covers = opt(F.covers);
  D.overlays = opt(F.overlays); D.defeat = opt(F.defeat); D.battle = opt(F.battle); D.backdrops = opt(F.backdrops);
  D.portraits = (D.battle && D.battle.portraits) || null;   // v2 keeps the foe portraits in data/battle.json (PROVENANCE 27 Nov)
  const srd = F.srd || {};
  D.rules = opt(srd.rules);
  const srdItems = (opt(srd.items) || {}).items || [], storyItems = (opt(F.items) || {}).list || [];
  D.items = [...srdItems, ...storyItems]; D.monsters = (opt(srd.monsters) || {}).monsters || [];
  const att = srd.rules ? path.join(path.dirname(srd.rules), 'ATTRIBUTION.md') : 'data/srd/ATTRIBUTION.md';
  if (exists(dir, att)) D.attribution = fs.readFileSync(path.join(dir, att), 'utf8');
  D.item = Object.fromEntries(D.items.map((i) => [i.id, i])); D.mon = Object.fromEntries(D.monsters.map((m) => [m.id, m]));
  D.thing = D.item; D.nameOf = (id) => (D.item[id] ? D.item[id].name : id);
  D.shape = shapeV2(D);
  D.world = worldStandIn(D);
  D.quests = [];   // the old quest list (world.quests main/side with steps): a v2 pack has quests without steps; story.play reads the pack
  return D;
}

/** the one shape: { start, maps, people, shops, items, monsters, quests } */
function shapeV2(D) {
  const G = D.game || {}, pack = D.pack || {}, cast = (D.cast && D.cast.people) || {};
  const start = G.start ? { ...G.start, ...(resolve(D, G.start.at) || {}), facing: G.start.facing || (resolve(D, G.start.at) || {}).facing || null } : null;
  const people = Object.keys({ ...cast, ...(pack.talks || {}) }).map((id) => ({ id, name: (cast[id] && cast[id].name) || id, short: cast[id] && cast[id].short,
    places: (pack.places || []).filter((p) => p.who === id).map((p) => ({ when: p.when || null, at: p.at, ...(p.at ? resolve(D, p.at) || { map: p.at.split('#')[0], unresolved: true } : { map: null }) })),
    talks: (pack.talks || {})[id] || [] }));
  const shops = D.shops ? Object.entries(D.shops).filter(([k]) => k !== 'shops').map(([id, s]) => ({ id, keeper: s.keeper, wares: s.wares || [] })) : [];
  const quests = Object.entries(pack.quests || {}).map(([id, q]) => ({ id, ...q }));
  return { start, maps: D.maps, people, shops, items: D.items, monsters: D.monsters, quests };
}

/** a stand-in of the old data/world.json made from the v2 data, so the old part files register (re-pointed, DESIGN 8.1) */
function worldStandIn(D) {
  const S = D.shape, startMap = S.start ? S.start.map : null;
  const zones = Object.values(D.maps).map((m) => ({ id: m.id, map: m.id, name: m.name, settlement: true, biome: 'town', x: 0, y: 0, neighbours: null }));
  const keeper = Object.fromEntries(S.shops.map((s) => [s.keeper, s]));
  const npcs = S.people.map((p) => { const at = p.places.find((q) => q.map && !q.unresolved) || {};
    return { id: p.id, name: p.name, zone: at.map || null, x: at.x, y: at.y, role: keeper[p.id] ? 'merchant' : 'villager', stock: keeper[p.id] ? keeper[p.id].wares : [], lines: [] }; });
  return { meta: { start: { zone: startMap, x: S.start && S.start.x, y: S.start && S.start.y, tutorial: startGear(D) }, story: startChronicle(D) }, zones, npcs, sites: [], quests: { main: [], side: [] }, quest_items: [] };
}

/** the old meta.story: the chronicle of the cover the start pack's `start` script opens (data/covers.json) */
function startChronicle(D) {
  const step = ((D.pack && D.pack.start) || []).find((x) => x && x.cover), covers = (D.covers && D.covers.covers) || [];
  const c = step && covers.find((k) => k.id === step.cover);
  return c && Array.isArray(c.chronicle) ? c.chronicle.slice() : [];
}

/** the old meta.start.tutorial: the first gear the start pack gives (the first `give` with a weapon in it: the chest's rapier,
 *  leather armour and shield), only the things that are worn */
function startGear(D) {
  const gives = [], walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (Array.isArray(o.give)) gives.push(o.give); Object.values(o).forEach(walk); } };
  walk(D.pack || {});
  const wears = (id) => D.item[id] && ['weapon', 'armor', 'shield'].includes(D.item[id].kind);
  const g = gives.find((ids) => ids.some((id) => D.item[id] && D.item[id].kind === 'weapon'));
  return g ? g.filter(wears) : [];
}

/** the shape made from an old build's data (world.json): the start, the zones as maps, the people, the merchants, the quests */
export function shapeOld(D) {
  try {
    const W = D.world, z0 = W.zones.find((z) => z.id === W.meta.start.zone) || {};
    return { start: { map: z0.map || z0.id, x: W.meta.start.x, y: W.meta.start.y, facing: null },
      maps: Object.fromEntries(W.zones.map((z) => [z.map || z.id, { id: z.map || z.id, name: z.name }])),
      people: W.npcs.map((n) => ({ id: n.id, name: n.name, places: [{ map: n.zone, x: n.x, y: n.y }], talks: n.lines || [] })),
      shops: W.npcs.filter((n) => n.role === 'merchant').map((n) => ({ id: n.id, keeper: n.id, wares: n.stock || [] })),
      items: D.items, monsters: D.monsters, quests: D.quests };
  } catch { return null; }
}
