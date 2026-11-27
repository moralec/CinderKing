/** Seeded random via Mulberry32 – deterministic, no browser deps. */

/**
 * Create a seeded RNG. Same seed always produces the same sequence.
 * @param {number} seed – whole number
 * @returns {{next:()=>number, int:(n:number)=>number, roll:(dice:string)=>number, chance:(p:number)=>boolean, seed:()=>number}}
 */
export function makeRng(seed) {
  // A seed that is not a whole number would silently become 0 through `| 0` (D0: name the value).
  if (!Number.isInteger(seed)) throw new Error('bad seed: ' + JSON.stringify(seed));
  let s = seed | 0;

  function rng() {
    // Keep s a 32-bit whole number: left to grow as a float it loses precision after ~5 million calls
    // and the sequence (and seed() for the save) drifts from Mulberry32.
    s = (s + 0x6D2B79F5) | 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next: rng,

    int: function(n) {
      if (!Number.isInteger(n) || n < 1) throw new Error('bad int range: ' + JSON.stringify(n));
      return Math.floor(rng() * n);
    },

    roll: function(dice) {
      var m = typeof dice === 'string' ? dice.match(/^(\d+)d(\d+)([+-]\d+)?$/) : null;
      var count = m ? +m[1] : 0, sides = m ? +m[2] : 0, mod = m && m[3] ? +m[3] : 0;
      // '0d6' or '1d0' would read but roll nothing sensible ('1d0' always 1).
      if (!m || count < 1 || sides < 1) throw new Error('bad dice: "' + dice + '"');
      var total = 0;
      for (var i = 0; i < count; i++) total += Math.floor(rng() * sides) + 1;
      return total + mod;
    },

    chance: function(p) {
      return rng() < p;
    },

    seed: function() {
      return s;
    }
  };
}
