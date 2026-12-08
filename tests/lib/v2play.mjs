// v2play.mjs - playing an engine-v2 build with real keys: walking by a path found on the walk grid, talking, reading what is drawn.
// Used by v2.mjs and play.mjs (story.play.P). Every move here is a key press (t.arrow, t.A, t.B, t.START); the hook is only read.
//
//   pos(t)                       where Rowan is: { map, x, y, facing } (window.__game.player), or null before hook part 2
//   grid(t, D, map)              the cells Rowan may not step on: window.__game.blocked(x, y) when the hook has it, else the map
//                                file's walk grid (solid, water) with doors, exits and gate blocks kept for when they are the goal
//   walkTo(t, D, x, y, opts)     walk there with the arrow keys; re-plans around a cell that did not let him in (a person stands there)
//   faceTo(t, D, x, y)           walk beside a cell and turn to it with the arrow key: { ok, dir, why }; a person behind a counter
//                                is faced across it (one or two counter cells, A2 amendment of 27 Nov) when no cell beside them is reachable
//   box(t) / boxRows(t)          the words on the conversation box (layer 'box'), as drawn
//   readTalk(t, opts)            A through the box until it closes (or replies show): the pages read, as drawn
//   cond(when, S)                a story condition (DESIGN 5.1), worked out by the suite itself against a state S
import { WALK, kindAt, resolve } from './v2data.mjs';
import { sleep } from './harness.mjs';

export const squash = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
export const pageText = (p) => (typeof p === 'string' ? p : p && p.text ? p.text : '');
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const dirTo = (from, to) => { const dx = to.x - from.x, dy = to.y - from.y; return dx === 1 && !dy ? 'right' : dx === -1 && !dy ? 'left' : dy === 1 && !dx ? 'down' : dy === -1 && !dx ? 'up' : null; };

/** a box that is the hero's own thought starts with his name (the speaker's name on the box): the name read from the game's data */
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const heroName = (D) => (D && D.game && D.game.start && D.game.start.hero && D.game.start.hero.name) || null;
const heroSays = (D, text) => { const n = heroName(D); return !!n && new RegExp('^' + escapeRe(n) + '\\b').test(text); };

export const pos = (t) => t.ev('window.__game.player ? { ...window.__game.player } : null');
export async function idle(t, ms = 4000) { return t.ev(`T.idle(${ms})`); }

/** the walk grid of a map as the suite sees it: { w, h, kind(x, y) -> 'free' | 'solid' | 'door' | 'exit' | 'block', from } */
export async function grid(t, D, mapId) {
  const m = D.maps[mapId];
  const hasBlocked = await t.ev('typeof window.__game.blocked === "function"');
  if (hasBlocked && m) {   // the game's own answer, cell by cell (doors and exits are told apart from the file)
    const solid = await t.ev(`(() => { const out = []; for (let y = 0; y < ${m.h}; y++) for (let x = 0; x < ${m.w}; x++) out.push(window.__game.blocked(x, y) ? 1 : 0); return out; })()`);
    // a drawn gate (a block) the game reports open is a free cell: the east gate after Maren's mission (card V2GT)
    const kind = (x, y) => { const sp = special(m, x, y), s = solid[y * m.w + x]; return sp === 'block' && !s ? 'free' : sp || (s ? 'solid' : 'free'); };
    return { w: m.w, h: m.h, from: 'hook', kind: (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? 'solid' : kind(x, y)) };
  }
  if (!m) return null;
  return { w: m.w, h: m.h, from: 'file', kind: (x, y) => { const k = kindAt(m, x, y); if (k === WALK.solid || k === WALK.water) return 'solid'; return special(m, x, y) || (k === WALK.door ? 'door' : 'free'); } };
}
function special(m, x, y) {
  if (m.doors.some((d) => d.x === x && d.y === y)) return 'door';
  if (m.blocks.some((b) => b.cells.some(([cx, cy]) => cx === x && cy === y))) return 'block';
  if (m.exits.some((e) => e.cells.some(([cx, cy]) => cx === x && cy === y))) return 'exit';
  return null;
}

/** breadth-first path over free cells (the goal may be any kind but solid); avoid: Set of 'x,y' */
export function findPath(G, from, to, avoid = new Set()) {
  const key = (x, y) => x + ',' + y, goal = key(to.x, to.y), prev = new Map([[key(from.x, from.y), null]]), todo = [[from.x, from.y]];
  while (todo.length) { const [cx, cy] = todo.shift(); if (key(cx, cy) === goal) break;
    for (const [d, [dx, dy]] of Object.entries(DIRS)) { const nx = cx + dx, ny = cy + dy, k = key(nx, ny); if (prev.has(k)) continue;
      const kind = G.kind(nx, ny), ok = k === goal ? kind !== 'solid' : kind === 'free' && !avoid.has(k);
      if (!ok) continue; prev.set(k, [key(cx, cy), d]); todo.push([nx, ny]); } }
  if (!prev.has(goal)) return null;
  const path = []; for (let k = goal; prev.get(k); k = prev.get(k)[0]) path.unshift(prev.get(k)[1]);
  return path;
}

// a person who comes to the hero (an `approach` trigger, docs/designs/npc-approach/DESIGN.md) opens their talk while he walks: the run
// sets onBox(fn) to play that talk as a player would; fn() answers true when it did, and the walk goes on
let interrupt = null;
export function onBox(fn) { interrupt = fn; }
// a random fight (an encounter zone) that starts while the hero walks: a run sets onFight(t, fn) to fight it out as a player would;
// fn() answers true when the fight ended, and the walk goes on (the fight's own dice, card V2FD, move when encounters fall). Kept per
// session t: the suite runs several sessions in one process, and one run's fn must never act on another's page (it hung lift.sample.play).
const fightOuts = new WeakMap();
export function onFight(t, fn) { if (fn) fightOuts.set(t, fn); else fightOuts.delete(t); }

/** walk to x, y on the current map with the arrow keys. opts.avoid: cells to keep off (people). { ok, why, steps } */
export async function walkTo(t, D, x, y, { avoid = [], bumps = 10 } = {}) {
  const p0 = await pos(t); if (!p0) return { ok: false, why: 'the hook has no player (hook.js part 2)' };
  const G = await grid(t, D, p0.map); if (!G) return { ok: false, why: `no map file for ${p0.map} in the game's data` };
  const block = new Set(avoid.map((c) => c.x + ',' + c.y)); let steps = 0, bumped = 0;
  for (let guard = 0; guard < 400; guard++) {
    const p = await pos(t); if (p.map !== p0.map) return { ok: false, why: `walking on ${p0.map}, the hero went to ${p.map} at ${p.x},${p.y}`, steps };
    // the hero's tips (story/drafts/TIPS.md, 28 Nov) open a thought of his own as he walks into a place: read it as a player would
    // (A until the box closes) and walk on; any other box in the way stays an error below
    for (let i = 0; i < 6 && (await t.ev('!!window.__game.dialogueOpen')) && heroSays(D, await box(t)); i++) { await t.A(150); await idle(t, 3000); }
    if (interrupt && (await t.ev('!!window.__game.dialogueOpen')) && (await interrupt())) { await idle(t, 4000); continue; }
    const fightOut = fightOuts.get(t);
    if (fightOut && (await t.ev('window.__game.mode === "battle"'))) { if (!(await fightOut())) return { ok: false, why: `a fight that began at ${p.x},${p.y} on ${p.map} did not end`, steps };
      for (let i = 0; i < 8 && (await t.ev('!!window.__game.dialogueOpen')); i++) await t.A(150); await idle(t, 4000); continue; }
    if (p.x === x && p.y === y) return { ok: true, steps };
    const path = findPath(G, p, { x, y }, block);
    if (!path) return { ok: false, why: `no way on the ${G.from === 'hook' ? 'hook\'s blocked()' : 'map file\'s walk grid'} from ${p.x},${p.y} to ${x},${y} on ${p.map}`, steps };
    const d = path[0], [dx, dy] = DIRS[d];
    await t.arrow(d, 40); await idle(t, 3000);
    const q = await pos(t);
    // a tip that opened on this press (its trigger is drained by the walk's next press): read it at the top of the loop
    if (q.x === p.x && q.y === p.y && q.map === p.map && (await t.ev('!!window.__game.dialogueOpen')) && heroSays(D, await box(t))) continue;
    if (q.x === p.x && q.y === p.y && q.map === p.map && (await t.ev('!!window.__game.dialogueOpen'))) return { ok: false, why: `the arrow ${d} at ${p.x},${p.y} did nothing: a box is open (${JSON.stringify((await box(t)).slice(0, 80))}, mode ${await t.ev('window.__game.mode')})`, steps };
    if (q.x === p.x && q.y === p.y && q.map === p.map) { block.add((p.x + dx) + ',' + (p.y + dy)); if (++bumped > bumps) return { ok: false, why: `the arrow ${d} at ${p.x},${p.y} on ${p.map} did not move the hero ${bumped} times`, steps }; }
    else steps++;
  }
  return { ok: false, why: 'gave up after 400 key presses', steps };
}

/** stand beside x, y and turn to it with the arrow key */
export async function faceTo(t, D, x, y) {
  const p = await pos(t); if (!p) return { ok: false, why: 'the hook has no player (hook.js part 2)' };
  const G = await grid(t, D, p.map); if (!G) return { ok: false, why: `no map file for ${p.map}` };
  const standable = (c) => G.kind(c.x, c.y) === 'free' || (c.x === p.x && c.y === p.y);
  let near = Object.entries(DIRS).map(([d, [dx, dy]]) => ({ x: x - dx, y: y - dy, dir: d })).filter(standable);
  near.sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
  // across a counter: the cell in front of one or two counter cells, when none of the cells beside it can be reached
  const ctr = (D.maps[p.map] && D.maps[p.map].counters) || [], isCtr = (cx, cy) => ctr.some(([a, b]) => a === cx && b === cy);
  const reach = (c) => (c.x === p.x && c.y === p.y) || !!findPath(G, p, c, new Set([x + ',' + y]));
  if (ctr.length && !near.some(reach)) {
    const over = [];
    for (const [d, [dx, dy]] of Object.entries(DIRS)) {
      if (!isCtr(x - dx, y - dy)) continue;
      const k = isCtr(x - 2 * dx, y - 2 * dy) ? 3 : 2, c = { x: x - k * dx, y: y - k * dy, dir: d, across: true };
      if (standable(c) && reach(c)) over.push(c); }
    if (over.length) near = over; }
  let last = 'no free cell beside it';
  for (const c of near) { const r = await walkTo(t, D, c.x, c.y, { avoid: [{ x, y }] }); if (!r.ok) { last = r.why; continue; }
    await t.arrow(c.dir, 60); await idle(t, 2000);
    const q = await pos(t); if (q.facing !== c.dir) return { ok: false, why: `beside ${x},${y} the arrow ${c.dir} did not turn the hero (facing ${q.facing})` };
    if (q.x !== c.x || q.y !== c.y) return { ok: false, why: `the arrow ${c.dir} towards ${x},${y} moved the hero to ${q.x},${q.y}: the cell is not solid (is anyone there?)` };
    return { ok: true, dir: c.dir, across: !!c.across }; }
  return { ok: false, why: `cannot stand beside ${x},${y}: ${last}` };
}

export const box = (t) => t.ev(`T.layerText('box')`);
export const allText = (t) => t.ev(`T.texts().map(x => x.text).join('\\n')`);
/** wait until the words on the box change from `was` (or appear) */
export async function boxChange(t, was, ms = 1500) { const t0 = Date.now(); let now = await box(t);
  while (now === was && Date.now() - t0 < ms) { await sleep(40); now = await box(t); } return now; }

/** press A through the box: the pages read (as drawn), until it closes or `stop(text)` says so (replies up) */
export async function readTalk(t, { max = 30, stop = null } = {}) {
  const pages = []; let now = await boxChange(t, '', 1500);
  for (let i = 0; i < max && now; i++) { pages.push(now); if (readTalk.onPage) await readTalk.onPage(t, now); if (stop && stop(now)) break; await t.A(80); now = await boxChange(t, now, 1500); if (!now) break; }
  await idle(t, 3000); return pages;
}

/** a story condition worked out by the suite (DESIGN 5.1), against S = { flags: [], quests: { id: {stage, done} }, has: Set, used: Set, armed, hurt } */
export function cond(when, S) {
  if (when == null) return true;
  if (Array.isArray(when)) return when.every((w) => cond(w, S));
  const w = String(when);
  if (w.startsWith('not:')) return !cond(w.slice(4), S);
  const q = (id) => (S.quests || {})[id];
  let m;
  if ((m = /^done:(.+)$/.exec(w))) return !!(q(m[1]) && q(m[1]).done);
  if ((m = /^active:(.+)$/.exec(w))) return !!(q(m[1]) && !q(m[1]).done);
  if ((m = /^stage:([^:]+):(\d+)(?:-(\d+))?$/.exec(w))) { const v = q(m[1]); if (!v || v.done) return false; const a = +m[2], b = m[3] == null ? a : +m[3]; return v.stage >= a && v.stage <= b; }
  if ((m = /^has:(.+)$/.exec(w))) return !!(S.has && S.has.has(m[1]));
  if ((m = /^used:(.+)$/.exec(w))) return !!(S.used && S.used.has(m[1]));
  if ((m = /^gold:(\d+)$/.exec(w))) return (S.gold || 0) >= +m[1];
  if (w === 'armed') return !!S.armed;
  if (w === 'hurt') return !!S.hurt;     // core/cond.js: HP below the hero's maximum
  if ((m = /^chapter-(\d+)$/.exec(w))) return (S.chapters || []).includes(+m[1]);
  return (S.flags || []).includes(w);
}

/** where a person stands now by the pack's places (first true entry): { map, x, y, facing } or null */
export function placeOf(D, who, S) {
  for (const p of (D.pack && D.pack.places) || []) if (p.who === who && cond(p.when, S)) return p.at ? resolve(D, p.at) : null;
  return null;
}
/** the replies a talk shows now (core/story.js repliesFor): its `when` true; one asked before (its id in `asked`) is gone when `once`,
 *  shown as its follow-up `then` when it has one (card V2RA); a leave reply is never hidden */
export function repliesNow(talk, S, asked = new Set()) {
  const out = [];
  for (const r of (talk && talk.replies) || []) {
    if (!cond(r.when, S)) continue;
    if (!r.leave && r.id && asked.has(r.id)) { if (r.once) continue; if (r.then) { out.push(r.then); continue; } }
    out.push(r);
  }
  return out;
}
/** remember a picked reply as asked (the reply, or the follow-up shown in its place); one with neither once nor then is not kept */
export function markAsked(talk, r, asked) {
  const o = r.id ? r : ((talk && talk.replies) || []).find((x) => x.then === r);
  if (o && o.id && (o.once || o.then)) asked.add(o.id);
}
/** the talk a person gives now (first true entry) */
export const talkOf = (D, who, S) => (((D.pack && D.pack.talks) || {})[who] || []).find((x) => cond(x.when, S)) || null;

/** do the drawn words carry every page (letters and digits compared)? the pages not found */
export const missing = (drawn, pages) => { const all = squash(Array.isArray(drawn) ? drawn.join(' ') : drawn); return pages.map(pageText).filter((p) => p && !all.includes(squash(p))); };
