// core/blow.js — what a roll looks like (fight redesign step 1; the author, 15 Dec: "go with your recommendations and go ahead and
// generate all visuals"; mock-up https://claude.ai/artifact/1Ho6v1vtpeCuQgmeKrDvFJ, "How the roll shapes the move"). Pure: it reads a
// roll the rules have made (core/battle-rules.js strike) and names its look; it decides nothing. After Capcom's D&D arcade games
// (Tower of Doom, Shadow over Mystara), where a heavier blow looks heavier: here the d20 shapes the swing and the damage dice its
// weight, inside the SRD's numbers.

/**
 * The look of a roll: {kind, heavy}.
 * kind: 'nat1' (a natural 1: always a miss, SRD; looks only, the SRD has no fumble), 'crit' (a natural 20), 'wild' (a miss by more
 * than bands.near), 'near' (a miss by 1 to bands.near), 'graze' (a hit on the need or up to bands.graze over it), 'solid' (any other hit).
 * heavy: the damage is in the top bands.heavy part of what its dice can make (default the top third), so the impact looks heavier;
 * a fixed damage (no dice) is never heavy. Answer 5 (15 Dec): a graze keeps its thin trail (the d20) and takes a heavy impact when
 * its damage is heavy.
 * @param {{d20: number, hit: boolean, crit: boolean, dmg: number, faces?: Array<{sides: number, value: number}>, plus?: number}} roll
 * @param {number} need the d20 that hits: the AC less the bonus, 2 to 20 (the tray's "needs N+")
 * @param {{near: number, graze: number, heavy?: number}} bands layouts.json arena.blows
 */
export function blowOf(roll, need, bands) {
  const B = bands || {};
  const near = Number.isFinite(B.near) ? B.near : 3, graze = Number.isFinite(B.graze) ? B.graze : 1;
  const top = Number.isFinite(B.heavy) ? B.heavy : 1 / 3;
  let kind;
  if (roll.d20 === 1 && !roll.hit) kind = 'nat1';
  else if (roll.crit) kind = 'crit';
  else if (!roll.hit) kind = need - roll.d20 > near ? 'wild' : 'near';
  else kind = roll.d20 - need <= graze ? 'graze' : 'solid';
  const faces = roll.hit && Array.isArray(roll.faces) ? roll.faces : [];
  let heavy = false;
  if (faces.length) {
    const sum = faces.reduce((s, f) => s + f.value, 0), lo = faces.length, hi = faces.reduce((s, f) => s + f.sides, 0);
    heavy = sum >= hi - (hi - lo) * top - 1e-9;
  }
  return { kind, heavy };
}

/** The d20 that hits: the AC less the attack bonus, kept from 2 to 20 (a 1 always misses, a 20 always hits; SRD). */
export function needOf(ac, bonus) { return Math.max(2, Math.min(20, ac - bonus)); }
