/** Seeded random via Mulberry32 – deterministic, no browser deps. */

/**
 * Create a seeded RNG. Same seed always produces the same sequence.
 * @param {number} seed – whole number
 * @returns {{next:()=>number, int:(n:number)=>number, roll:(dice:string)=>number, chance:(p:number)=>boolean, seed:()=>number}}
 */
export function makeRng(seed) {
  let s = seed | 0;

  function rng() {
    var t = s += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next: rng,

    int: function(n) {
      return Math.floor(rng() * n);
    },

    roll: function(dice) {
      var m = dice.match(/^(\d+)d(\d+)([+-]\d+)?$/);
      if (!m) throw new Error('bad dice: "' + dice + '"');
      var count = +m[1], sides = +m[2], mod = m[3] ? +m[3] : 0;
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
