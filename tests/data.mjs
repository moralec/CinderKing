// data.mjs - is the game's own data placed? The truth is the game folder's data/ (the pack's places and things, the map files).
//   placed (in the game): every person stands where the pack places them; every thing of the pack resolves
//   reachable (in the game): a player can walk to every person, thing, door and exit
// The static checks of the old v0.7 build's world.json (data.zones, data.people, data.quests*, data.orphans, data.sprites*,
// data.rest, data.notes, data.defeat) were retired with game/ on 15 Dec 2026; engine/test/data-check.mjs asks those questions.
import { WALK, kindAt, resolve } from './lib/v2data.mjs';
import { cond } from './lib/v2play.mjs';

/** a zone is a settlement when it says so, or (unsaid) when its biome is town (README, "What the suite expects of the data") */
export const isSettlement = (z) => z.settlement === true || (z.settlement == null && z.biome === 'town');

const list = (a, n = 6) => a.slice(0, n).join('; ') + (a.length > n ? `; and ${a.length - n} more` : '');

export default function (suite, { data: D }) {
  suite.test('data.placed', 'in the game: every person of the data stands in their zone on a tile of their own; every quest step has a place', async (t) => {
    await t.play();
    return placedV2(t, D);
  });

  suite.test('data.reachable', 'in the game: a player can walk to every person and every quest step from where a zone is entered, and to every exit', async (t) => {
    await t.play();
    return reachableV2(t, D);
  }, { timeout: 150000 });
}

// ---- engine v2 (re-pointed, tests/v2-status.json): the pack's places and things on the map files, against the hook's `places`
const S_OF = (t) => t.ev('({ flags: window.__game.flags, quests: window.__game.quests })');

/** every map of game.json entered (a set-up): whoever the pack places there now (first true entry per person) stands at that spot,
 *  on a walkable cell of the map file, not on a door, no two on one cell; and every thing of the pack (things[].at) resolves */
async function placedV2(t, D) {
  const bad = [], places = (D.pack && D.pack.places) || [];
  for (const th of (D.pack && D.pack.things) || []) if (th.at && !resolve(D, th.at)) bad.push(`thing ${th.id}: ${th.at} does not resolve on the map files`);
  for (const p of places) if (p.at && !resolve(D, p.at)) bad.push(`${p.who}: ${p.at} does not resolve on the map files`);
  await t.ev('window.__game.actions.setEncounters(false)');
  let people = 0;
  for (const map of Object.keys(D.maps)) {
    await t.ev(`T.go(${JSON.stringify(map)})`);
    const S = await S_OF(t), got = await t.ev('window.__game.places'), m = D.maps[map], seen = new Map();
    const want = [...new Set(places.map((p) => p.who))].map((who) => { const p = places.find((q) => q.who === who && cond(q.when, S)); return p && p.at ? { who, ...resolve(D, p.at) } : null; })
      .filter((p) => p && p.map === map);
    for (const w of want) { const g = got.find((x) => x.who === w.who);
      if (!g) bad.push(`${w.who} should stand on ${map} at ${w.x},${w.y} and is not there`);
      else if (g.x !== w.x || g.y !== w.y) bad.push(`${w.who} stands on ${map} at ${g.x},${g.y}, the pack says ${w.x},${w.y}`); }
    for (const g of got) { people++;
      if (!want.some((w) => w.who === g.who)) bad.push(`${g.who} stands on ${map}, but the pack places them elsewhere now`);
      // a keeper behind a counter stands on a closed square beside it (the back-of-counter rows were closed on 9 Dec, cacbd57)
      const keeper = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => m.counters.some(([x, y]) => x === g.x + dx && y === g.y + dy));
      const k = kindAt(m, g.x, g.y); if (k !== WALK.walk && !(keeper && k === WALK.solid)) bad.push(`${g.who} stands on ${map} ${g.x},${g.y}, a ${Object.keys(WALK).find((n) => WALK[n] === k) || 'off-map'} cell`);
      if (m.doors.some((d) => d.x === g.x && d.y === g.y)) bad.push(`${g.who} stands on the door at ${map} ${g.x},${g.y}`);
      const key = g.x + ',' + g.y; if (seen.has(key)) bad.push(`${g.who} and ${seen.get(key)} share ${map} ${key}`); seen.set(key, g.who); }
  }
  t.must(!bad.length, list(bad));
  return `${people} people placed on ${Object.keys(D.maps).length} maps, ${((D.pack && D.pack.things) || []).length} things resolve`;
}

/** every map entered by its first door (a set-up): from there, on the hook's blocked(x, y), a cell beside every person standing there,
 *  every thing of the pack on it, the out cell of every door and a cell of every exit can be walked to */
async function reachableV2(t, D) {
  const bad = [];
  await t.ev('window.__game.actions.setEncounters(false)');
  for (const map of Object.keys(D.maps)) {
    await t.ev(`T.go(${JSON.stringify(map)})`);
    const m = D.maps[map], p = await t.ev('window.__game.player'), got = await t.ev('window.__game.places');
    const ok = new Set(await t.ev(`[...T.reach(${p.x}, ${p.y})]`)), beside = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ok.has((x + dx) + ',' + (y + dy)));
    // a block with its own `until` (a map way, core/passage.js: Chapter 1's iron gate) opens in play: what lies past it counts once it is reached
    for (const b of m.blocks.filter((q) => q.until)) if (b.cells.some(([x, y]) => ok.has(x + ',' + y) || beside(x, y)))
      for (const [x, y] of b.cells) for (const k of await t.ev(`[...T.reach(${x}, ${y})]`)) ok.add(k);
    // the things of every pack (a later chapter's too), not the first pack's alone
    const things = Object.values(D.packs || {}).flatMap((pk) => pk.things || []).map((th) => ({ th, at: th.at && resolve(D, th.at) })).filter((x) => x.at && x.at.map === map);
    // a person behind a counter (one or two counter cells, A2 amendment of 27 Nov) is reached across it
    const counter = new Set(m.counters.map(([x, y]) => x + ',' + y)), across = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) =>
      counter.has((x + dx) + ',' + (y + dy)) && (ok.has((x + 2 * dx) + ',' + (y + 2 * dy)) || (counter.has((x + 2 * dx) + ',' + (y + 2 * dy)) && ok.has((x + 3 * dx) + ',' + (y + 3 * dy)))));
    for (const g of got) if (!beside(g.x, g.y) && !across(g.x, g.y)) bad.push(`${g.who} at ${map} ${g.x},${g.y} cannot be walked to`);
    // an exit closed by a gate with a block (the pack's gates; until its `until` holds) is walked to as far as the block
    const S = await S_OF(t), shut = Object.fromEntries(((D.pack && D.pack.gates) || []).filter((q) => q.map === map && q.block && !cond(q.until, S))
      .map((q) => [q.exit, m.blocks.find((b) => b.name === q.block)]).filter(([, b]) => b));
    // a thing with nothing to say is a picture only (Orwyn's shield back on its hook): it is looked at, not walked to
    for (const { th, at } of things) if ((th.says || []).length && !ok.has(at.x + ',' + at.y) && !beside(at.x, at.y)) bad.push(`thing ${th.id} at ${map} ${at.x},${at.y} cannot be walked to`);
    for (const d of m.doors) { const c = d.out || d; if (!ok.has(c.x + ',' + c.y) && !beside(d.x, d.y)) bad.push(`door ${d.name} at ${map} ${d.x},${d.y} cannot be walked to`); }
    for (const e of m.exits) { const b = shut[e.name], cells = b ? b.cells : e.cells;
      if (!cells.some(([x, y]) => ok.has(x + ',' + y) || beside(x, y))) bad.push(b ? `the gate ${b.name} before exit ${e.name} of ${map} cannot be walked to` : `exit ${e.name} of ${map} cannot be walked to`); }
  }
  t.must(!bad.length, list(bad));
  return `${Object.keys(D.maps).length} maps`;
}
