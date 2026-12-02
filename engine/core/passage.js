/** core/passage.js – whether a door, an exit or a block lets the hero through, and what is said when it does not (step 937). */

// Design door-conditions D3, D4, D12. Two sources answer for one way: the story pack first (its locks and gates, core/story.js,
// unchanged), then the map object's own `until` and `shut` (core/tiled.js, step 936; after Solarus's door `opening_condition` and
// `cannot_open_dialog`, and Tuxemon's map-object conditions, checked again every time). The way opens only when both let it.
// Pure: it reads only what it is given, and the walk (systems/walk.js) runs the steps it gives back.

import { cond } from './cond.js';
import { lockFor, gateAt, closedBlocks } from './story.js';

// A closed gate answers with its `do` when it has some, else its line, said by its `who` when it names one (card V2GD). A closed
// gate with neither answers nothing, and the hero goes through, as before (design door-conditions D12).
const gateDoes = (g) => !!g && ((Array.isArray(g.do) && g.do.length > 0) || !!g.line);
const gateSteps = (g) => (Array.isArray(g.do) && g.do.length > 0)
  ? g.do
  : [g.who ? { say: [g.line], who: g.who, mood: g.mood ?? null } : { say: [g.line] }];

const KINDS = { door: 'doors', exit: 'exits', block: 'blocks' };

/** The map object of that kind and name; throws naming both when the map has none. */
function wayOf(map, kind, name) {
  const key = KINDS[kind];
  if (!key) throw new Error('unknown way kind "' + kind + '" (door, exit or block)');
  const obj = (map[key] || {})[name];
  if (!obj) throw new Error('map "' + map.id + '" has no ' + kind + ' "' + name + '"');
  return obj;
}

/**
 * The steps that say a map way's `shut` line: [] when it has none (shut and silent, as Solarus's door with no
 * `cannot_open_dialog`). The line comes from data/texts.json `shut`; a missing id throws, naming it.
 */
function shutSteps(content, id) {
  if (!id) return [];
  const lines = (content.texts && content.texts.shut) || {};
  const line = lines[id];
  if (typeof line !== 'string') throw new Error('data/texts.json: shut has no line "' + id + '"');
  return [{ say: [line] }];
}

/**
 * Whether the way `name` of `kind` ('door', 'exit' or 'block') on `map` is shut now.
 * Returns null when it lets the hero through, else {steps, refresh}: the script steps to run (possibly []) and whether the blocks
 * and people must be worked out again afterwards (a gate's `do` may set flags).
 * The pack answers first: a door's lock line (core/story.js lockFor, with "no room" when the door has no `to`); an exit's or a
 * block's first closed gate that has a line or a `do` (gateAt). Then the map object's `until`: false means shut, with its `shut`
 * line when it has one.
 */
export function shutBy(map, kind, name, state, content) {
  const obj = wayOf(map, kind, name);
  const pack = content.pack || {};
  if (kind === 'door') {
    const line = lockFor(pack, map.id + '#' + name, state, !obj.to);
    if (line) return { steps: [{ say: [line] }], refresh: false };
  } else {
    const g = gateAt(pack, map.id, name, state);
    if (gateDoes(g)) {
      const hasDo = Array.isArray(g.do) && g.do.length > 0;
      return { steps: gateSteps(g), refresh: hasDo };
    }
  }
  if (obj.until && !cond(obj.until, state, pack.quests)) return { steps: shutSteps(content, obj.shut), refresh: false };
  return null;
}

/**
 * The names of the map's blocks that are closed now, each once: the pack's closed gates' blocks first (closedBlocks, in pack
 * order), then the map's blocks whose `until` is false, in map order.
 */
export function closedOn(map, state, content) {
  const pack = content.pack || {};
  const out = closedBlocks(pack, map.id, state);
  for (const [name, b] of Object.entries(map.blocks || {})) {
    if (out.includes(name)) continue;
    if (b.until && !cond(b.until, state, pack.quests)) out.push(name);
  }
  return out;
}

/**
 * Where the exit `name` leads: the `to` of the pack's first gate of that exit when it has one, else the exit's own `to`.
 * Throws "exit leads nowhere" when neither gives one.
 */
export function exitTo(map, name, content) {
  const exit = wayOf(map, 'exit', name);
  const gate = ((content.pack || {}).gates || []).find((g) => g.map === map.id && g.exit === name);
  const to = (gate && gate.to) || exit.to;
  if (!to) throw new Error('exit leads nowhere: "' + map.id + '#' + name + '"');
  return to;
}
