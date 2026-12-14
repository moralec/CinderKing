/** core/story.js – pick what is true now from a chapter pack. */

import { cond } from './cond.js';
import { isUsed, questStatus, wasAsked } from './state.js';

/**
 * Return the first talk for *who* whose `when` is true, or null.
 * A talk with no `when` is always true.
 */
export function talkFor(pack, who, state) {
  const list = pack.talks && pack.talks[who];
  if (!list) return null;
  for (const t of list) {
    if (cond(t.when, state, pack.quests)) return t;
  }
  return null;
}

/**
 * Return the plain-line page at turn *n* for a talk with `turn: true`.
 * Returns `{page, mood, next}`: page is `talk.greet[n % talk.greet.length]`
 * (as-is: string or object), mood is `talk.mood` or `null`,
 * next is `(n + 1) % talk.greet.length`.
 * Throws when *talk* does not have `turn: true`.
 */
export function lineFor(talk, n) {
  if (!talk.turn) {
    throw new Error('not a plain-lines talk: ' + JSON.stringify(talk));
  }
  const greet = talk.greet;
  const page = greet[n % greet.length];
  return {page: page, mood: talk.mood ?? null, next: (n + 1) % greet.length};
}

/**
 * Return the talk's `replies` whose `when` is true, in their order.
 * A reply with no `when` is always true.
 * Returns the same reply objects (not copies).
 * A talk with no `replies` gives `[]`.
 * `quests` is the pack's quests; needed only when a reply uses `chapter-N`.
 */
export function repliesFor(talk, state, quests) {
  if (!talk || !talk.replies) return [];
  // quests passes straight to cond: a chapter-N condition without it throws there rather than reading as false.
  const out = [];
  for (const r of talk.replies) {
    if (!cond(r.when, state, quests)) continue;
    // An exit is never hidden: a reply with leave: true is always shown as-is.
    if (r.leave) { out.push(r); continue; }
    // A reply with an id that has been asked: apply once / then rules.
    if (r.id && wasAsked(state, r.id)) {
      if (r.once) continue; // asked once: gone
      if (r.then) { out.push(r.then); continue; } // replace with follow-up
      // id with neither once nor then: keep the reply as today
    }
    out.push(r);
  }
  return out;
}

/**
 * Return true when a thing's `show` expression is true for *state*.
 * `show` is a string (single cond), an array (all must be true),
 * a boolean, or missing (true).
 */
function showIsTrue(show, state, quests) {
  if (show === undefined || show === true) return true;
  if (show === false) return false;
  if (typeof show === 'string') return cond(show, state, quests);
  if (Array.isArray(show)) return show.every(s => cond(s, state, quests));
  return false;
}

/**
 * For every thing of *pack.things* whose `at` is on map *mapId*,
 * return `{id, spot, sprite, solid}` in pack order.
 * `spot` is the part after `#` in `at`.
 * `sprite` is the thing's `sprite` (or `sprite_used` when the thing's id
 * is in `state.used`) when it has one and show is true, else `null`.
 * `solid` is the thing's `solid`, default `true`; `false` while its show is false.
 */
export function thingsOn(pack, mapId, state) {
  const things = pack.things;
  if (!things) return [];
  const quests = pack.quests;
  const out = [];
  for (const t of things) {
    const at = t.at;
    if (!at || !at.startsWith(mapId + '#')) continue;
    const spot = at.slice(mapId.length + 1);
    const shown = showIsTrue(t.show, state, quests);
    const sprite = (shown && t.sprite) ? (isUsed(state, t.id) && t.sprite_used ? t.sprite_used : t.sprite) : null;
    // A thing whose show is false is not there (a find already picked up): it must not stand in Rowan's way as an invisible wall.
    // It stays in the list so A on its spot can still answer ("Just mud now.").
    const solid = shown ? (t.solid !== undefined ? t.solid : true) : false;
    out.push({id: t.id, spot: spot, sprite: sprite, solid: solid});
  }
  return out;
}

/**
 * Return where each person stands on *mapId* for *pack.places*.
 * For each person (in first-appearance order), take their first
 * entry whose `when` is true; if its `at` is not `null` and its
 * map (before `#`) is *mapId*, include `{who, spot, facing, pose}`.
 * `spot` is the part after `#` in `at`.
 * `facing` defaults to `'down'`, `pose` defaults to `null`.
 * A person whose first true entry has `at: null` is on no map.
 * The entry's `face` (`'hero'` or `'keep'`: whether they turn to the hero when spoken to) and `walk` (`{wander: <zone>}`) are
 * passed on as written, each only when the entry gives it (step 941, design behaviour-pieces D5, D6; systems/converse.js and
 * systems/people.js read them, and take `'hero'` and no walk when they are not there).
 */
export function placesOn(pack, mapId, state) {
  const list = pack.places;
  if (!list) return [];
  const seen = new Set();
  const out = [];
  for (const p of list) {
    if (seen.has(p.who)) continue;
    if (!cond(p.when, state, pack.quests)) continue;
    seen.add(p.who);
    const at = p.at;
    if (!at) continue;
    const hash = at.indexOf('#');
    if (hash < 0) continue;
    const map = at.slice(0, hash);
    if (map !== mapId) continue;
    out.push({
      who: p.who,
      spot: at.slice(hash + 1),
      facing: p.facing ?? 'down',
      pose: p.pose ?? null,
      ...(p.face !== undefined ? { face: p.face } : {}),
      ...(p.walk !== undefined ? { walk: p.walk } : {})
    });
  }
  return out;
}

/**
 * Return the first entry of *thing.says* whose `when` is true
 * and that is not used up, or `null`.
 * An entry with `once: true` is used up when `isUsed(state, thing.id)`.
 * `quests` is the pack's quests; needed only when an entry uses `chapter-N`.
 */
export function entryFor(thing, state, quests) {
  const says = thing.says;
  if (!says) return null;
  for (const e of says) {
    if (!cond(e.when, state, quests)) continue;
    if (e.once && isUsed(state, thing.id)) continue;
    return e;
  }
  return null;
}

/**
 * Return the first gate on *mapId* matching *exitOrBlock* (by `exit` or
 * `block`) that is closed now, or `null`. A gate is closed while its
 * `until` condition is false; an open gate lets the next gate of the same
 * exit answer. A closed gate answers with its `do` (a list of script
 * commands, e.g. a chapter's cover) when it has one, else with its `line`.
 */
export function gateAt(pack, mapId, exitOrBlock, state) {
  const gates = pack.gates;
  if (!gates) return null;
  for (const g of gates) {
    if (g.map !== mapId) continue;
    if (g.exit !== exitOrBlock && g.block !== exitOrBlock) continue;
    if (!cond(g.until, state, pack.quests)) return g;
  }
  return null;
}

/**
 * Return the line of the first gate on *mapId* matching *exitOrBlock*
 * (by `exit` or `block`) that is closed now.
 * A gate is closed while its `until` condition is false.
 * Returns `null` when there is no such gate, when it is open, or when it
 * has no line (a gate with only `do`).
 */
export function gateFor(pack, mapId, exitOrBlock, state) {
  const g = gateAt(pack, mapId, exitOrBlock, state);
  return g ? (g.line ?? null) : null;
}

/**
 * Return the block names of this map's gates that are closed now,
 * in pack order, each once. Gates with no `block` add nothing.
 */
export function closedBlocks(pack, mapId, state) {
  const gates = pack.gates;
  if (!gates) return [];
  const seen = new Set();
  const out = [];
  for (const g of gates) {
    if (g.map !== mapId) continue;
    if (!g.block) continue;
    if (cond(g.until, state, pack.quests)) continue; // open
    if (seen.has(g.block)) continue; // deduplicate
    seen.add(g.block);
    out.push(g.block);
  }
  return out;
}

/**
 * Return the line text for *doorRef* ("map#door").
 * The first lock of `pack.locks` with `door === doorRef` whose `when`
 * is true wins: return its `line`.
 * Otherwise, when `noRoom` is true (the door's map object has no `to`:
 * a house with no room yet), return the line of `pack.doors[doorRef]`,
 * else of `pack.doors['*']` — extracting text from `{new: "<text>"}`
 * or returning a plain string. Otherwise `null`.
 * Returns `null` when `pack.doors` is missing.
 * `noRoom` defaults to `false`.
 */
export function lockFor(pack, doorRef, state, noRoom) {
  const locks = pack.locks;
  if (locks) {
    for (const lk of locks) {
      if (lk.door === doorRef && cond(lk.when, state, pack.quests)) {
        return lk.line;
      }
    }
  }
  if (!pack.doors) return null;
  if (noRoom) {
    const door = pack.doors[doorRef];
    if (door) {
      const line = door.line;
      return typeof line === 'object' && line !== null && line.new
        ? line.new
        : line;
    }
    const star = pack.doors['*'];
    if (!star) return null;
    const line = star.line;
    return typeof line === 'object' && line !== null && line.new
      ? line.new
      : line;
  }
  return null;
}

/**
 * Return the `overlay` of the first entry of `pack.lights` with
 * `map === mapId` whose `when` is true, or `null`.
 */
export function lightFor(pack, mapId, state) {
  const lights = pack.lights;
  if (!lights) return null;
  for (const l of lights) {
    if (l.map === mapId && cond(l.when, state, pack.quests)) {
      return l.overlay;
    }
  }
  return null;
}

/**
 * The tune and the loop of *mapId* now (docs/designs/music/DESIGN.md, approved 2 Dec): from `pack.sounds`, shaped like `lights`
 * ({map, when, music, loop}). Each is read on its own: the tune is the `music` of the first entry on the map whose `when` holds and
 * which has a `music` ("none": no tune), the loop the `loop` of the first such entry which has a `loop`. A map with no tune entry
 * returns music `undefined` (the tune that plays carries on); with no loop entry, loop `null` (none).
 * @returns {{music: string|null|undefined, loop: string|null}}
 */
export function soundsFor(pack, mapId, state) {
  let music, loop = null, gotLoop = false;
  for (const e of pack.sounds || []) {
    if (e.map !== mapId || !cond(e.when, state, pack.quests)) continue;
    if (music === undefined && 'music' in e) music = e.music === 'none' ? null : e.music;
    if (!gotLoop && 'loop' in e) { loop = e.loop; gotLoop = true; }
  }
  return { music, loop };
}

/**
 * The map patches showing now on *mapId* (step 913; the open east gate, approved 30 Nov): each patch of `pack.patches` on that map
 * whose `when` is true, as {id, image, at}, in the pack's order. A patch is a small picture drawn over the map's ground at map pixel
 * `at` ([x, y]): the gate gone once the road is open. `id` is the patch's own id, or its image when it has none.
 */
export function patchesOn(pack, mapId, state) {
  const patches = pack.patches;
  if (!patches) return [];
  const out = [];
  for (const p of patches) {
    if (p.map === mapId && cond(p.when, state, pack.quests)) out.push({ id: p.id || p.image, image: p.image, at: p.at });
  }
  return out;
}

/**
 * Return {now, quests} for the current state.
 * now: the text of the first journal entry whose when is true
 *   (entries with or without quest), or null.
 * quests: one item per quest of pack.quests (key order) whose
 *   questStatus is not 'off': {id, name, status, text, notes}.
 *   status is 'on' or 'done'; text is the first true journal entry
 *   whose quest is this id, or null; notes is a copy of
 *   state.notes[id], or [].
 */
export function journal(pack, state) {
  const j = pack.journal;
  let now = null;
  // Find the first true journal entry for now
  if (j) {
    for (const entry of j) {
      if (cond(entry.when, state, pack.quests)) {
        now = entry.text;
        break;
      }
    }
  }
  // Build quest list
  const quests = [];
  const questsDef = pack.quests;
  if (questsDef) {
    for (const id of Object.keys(questsDef)) {
      const status = questStatus(state, id);
      if (status === 'off') continue;
      // A quest switched on but not yet given (stage 0, not done) is not in the journal: it appears with its first advance, when
      // "Quest added" is said (DESIGN 5.1; author, 27 Nov: "Quest lost things is appearing before you get any quests").
      const q = state.quests && state.quests[id];
      if (q && !q.done && q.stage === 0) continue;
      let text = null;
      if (j) {
        for (const entry of j) {
          if (entry.quest === id && cond(entry.when, state, pack.quests)) {
            text = entry.text;
            break;
          }
        }
      }
      quests.push({
        id: id,
        name: questsDef[id].name,
        status: status,
        text: text,
        notes: state.notes[id] ? [...state.notes[id]] : []
      });
    }
  }
  return {now: now, quests: quests};
}

/**
 * Return the first encounter whose `map === mapId`, a `zone` in
 * `zoneNames`, and a true `when`, or `null`.
 */
export function encounterFor(pack, mapId, zoneNames, state) {
  const encs = pack.encounters;
  if (!encs) return null;
  for (const e of encs) {
    if (e.map !== mapId) continue;
    if (!e.zone || !zoneNames.includes(e.zone)) continue;
    if (!cond(e.when, state, pack.quests)) continue;
    return e;
  }
  return null;
}

/**
 * Return the triggers of `pack.triggers` that match, in pack order.
 * `kind` is one of `'enter'`, `'wear'`, `'win'`, `'level'`, `'hurt'`, or `'reach'`
 * (any other throws).
 * `detail` shape depends on kind:
 *   `'enter'`: `{map, from}`
 *   `'wear'`: `{item}`
 *   `'reach'`: `{map, x, y, cellOf}`: the hero stepped onto (x, y); a trigger matches when it is on that map and the cell is at
 *     most `within` steps (|dx| + |dy|, default 1) from its `near` spot (`cellOf(name)` gives that spot's {x, y}, or null). Pokémon's
 *     map coord events and Solarus's sensor (a place on the map that runs a script when the hero walks onto it, by condition).
 *   `'win'`, `'level'`, `'hurt'`: no detail fields needed.
 * A trigger is included when its `when` is true and it is not
 * (`once` and `isUsed(state, trigger.id)`).
 */
// A pack's triggers by kind, in their order, made once per list (engine audit F4, 14 Dec: every step asked of all of them), and
// again when the list's length changes (a trigger added while the game runs: r69 adds its own).
const triggerIndex = new WeakMap();
function byKind(trigs) {
  let ix = triggerIndex.get(trigs);
  if (!ix || ix.n !== trigs.length) {
    ix = new Map();
    ix.n = trigs.length;
    for (const t of trigs) { if (!ix.has(t.on)) ix.set(t.on, []); ix.get(t.on).push(t); }
    triggerIndex.set(trigs, ix);
  }
  return ix;
}

export function triggersFor(pack, kind, detail, state) {
  if (!['enter', 'wear', 'win', 'level', 'hurt', 'reach'].includes(kind)) {
    throw new Error('unknown trigger kind: "' + kind + '"');
  }
  const trigs = pack.triggers;
  if (!trigs) return [];
  const out = [];
  for (const t of byKind(trigs).get(kind) || []) {
    // Match on map/from (enter) or items (wear)
    if (kind === 'enter') {
      if (t.map !== detail.map) continue;
      if (t.from && t.from !== detail.from) continue;
    } else if (kind === 'wear') {
      if (!t.items || !t.items.includes(detail.item)) continue;
    } else if (kind === 'reach') {
      if (t.map !== detail.map) continue;
      const c = detail.cellOf ? detail.cellOf(t.near) : null;
      if (!c || Math.abs(c.x - detail.x) + Math.abs(c.y - detail.y) > (t.within ?? 1)) continue;
    }
    // Check when
    if (!cond(t.when, state, pack.quests)) continue;
    // Skip used once triggers
    if (t.once && isUsed(state, t.id)) continue;
    out.push(t);
  }
  return out;
}
