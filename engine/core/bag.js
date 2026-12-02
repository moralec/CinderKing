/** core/bag.js – the bag, gold and what Rowan wears (part 1 of 2) */

/** How many of id are in the bag (0 if none; worn things don't count). */
export function count(state, id) {
  return state.bag[id] || 0;
}

/** True when id is in the bag or currently worn. */
export function has(state, id) {
  return (state.bag[id] || 0) > 0 || Object.values(state.hero.worn).includes(id);
}

// Counts must never go negative or NaN, so n is checked before anything changes.
function checkN(n) {
  if (!Number.isInteger(n) || n < 1) throw new Error('bad count: ' + JSON.stringify(n));
}

/** Add n of id to the bag (default 1). */
export function add(state, id, n = 1) {
  checkN(n);
  state.bag[id] = (state.bag[id] || 0) + n;
}

/** Remove n of id from the bag (default 1). Returns false if fewer than n; deletes key at 0. */
export function remove(state, id, n = 1) {
  checkN(n);
  const cur = state.bag[id] || 0;
  if (cur < n) return false;
  state.bag[id] -= n;
  if (state.bag[id] === 0) delete state.bag[id];
  return true;
}

/** Add n gold (may be negative). Returns false if gold would go below 0. */
export function addGold(state, n) {
  const newGold = Math.round((state.gold + n) * 100) / 100;
  if (newGold < 0) return false;
  state.gold = newGold;
  return true;
}

/** Wear item: moves one `id` from bag to state.hero.worn[item.slot].
  Returns {slot, was} where `was` is the id previously in that slot (or null). */
export function wear(state, id, item) {
  // The SRD's plain weapons, armour and shields carry no `slot`, only `kind`; the same rule as hero.js whatIf.
  const slot = item.slot || (['weapon', 'armor', 'shield'].includes(item.kind) ? item.kind : null);
  if (!slot) throw new Error('cannot wear: "' + id + '"');
  const was = state.hero.worn[slot] || null;
  if (was) {
    state.bag[was] = (state.bag[was] || 0) + 1;
    delete state.hero.worn[slot];
  }
  remove(state, id, 1);
  state.hero.worn[slot] = id;
  return {slot, was};
}

/** Move the worn thing back to the bag. Returns its id, or null if empty. */
export function takeOff(state, slot) {
  const id = state.hero.worn[slot];
  if (id === undefined) return null;
  delete state.hero.worn[slot];
  add(state, id, 1);
  return id;
}

/** True when a weapon is worn. */
export function armed(state) {
  return !!state.hero.worn.weapon;
}

/** Return [{id, name, count, worn, kind}] for all worn (worn=true, count=1) then bag items, sorted by name. */
export function rows(state, items) {
  const worn = [];
  const bag = [];
  for (const slot of Object.keys(state.hero.worn)) {
    const id = state.hero.worn[slot];
    const data = items[id];
    if (!data) throw new Error('unknown item: "' + id + '"');
    worn.push({id, name: data.name, count: 1, worn: true, kind: data.kind});
  }
  for (const id of Object.keys(state.bag)) {
    const data = items[id];
    if (!data) throw new Error('unknown item: "' + id + '"');
    bag.push({id, name: data.name, count: state.bag[id], worn: false, kind: data.kind});
  }
  worn.sort((a, b) => a.name.localeCompare(b.name));
  const other = bag.filter((r) => r.kind !== 'keepsake');
  const keep = bag.filter((r) => r.kind === 'keepsake');
  other.sort((a, b) => a.name.localeCompare(b.name));
  keep.sort((a, b) => a.name.localeCompare(b.name));
  return [...worn, ...other, ...keep];
}
