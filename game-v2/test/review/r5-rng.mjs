// Review 2 fixes F1, F6 (core/rng.js). Run from the build folder: node review-tests/r5-rng.mjs
import {load, harness} from './_lib.mjs';
const T = harness('review-r5-rng'); const {makeRng} = await load('core/rng.js');
// Reference Mulberry32 (the card's four lines), state kept a 32-bit whole number.
const ref = (seed) => { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// F1: s must stay a 32-bit whole number; left as a float it drifts from Mulberry32 after 4,917,759 calls.
const r = makeRng(1), f = ref(1); let first = -1;
for (let i = 0; i < 5000000; i++) if (r.next() !== f() && first < 0) first = i;
T.must(first === -1, `5 million calls must match Mulberry32 exactly (first difference at call ${first})`);
const sd = r.seed();
T.must(Number.isInteger(sd) && sd >= -(2 ** 31) && sd < 2 ** 31, `seed() must be a 32-bit whole number for the save (got ${sd})`);
const q = makeRng(7); q.next(); q.next(); q.next();
T.must(q.seed() === (q.seed() | 0), `after three calls seed() is already a 32-bit whole number (got ${q.seed()})`);
const c = makeRng(sd); T.must(c.next() === r.next(), 'makeRng(seed()) still carries on the sequence');
// The spread of int(n): chi-square against equal counts (99.9% bounds), several n and seeds.
const CHI = {2: 10.8, 6: 20.5, 20: 43.8, 100: 149.4};
for (const n of [2, 6, 20, 100]) for (const seed of [3, 42, -5]) {
  const g = makeRng(seed), k = Array(n).fill(0), N = 100000; for (let i = 0; i < N; i++) k[g.int(n)]++;
  const e = N / n, chi = k.reduce((a, x) => a + (x - e) ** 2 / e, 0);
  T.must(chi < CHI[n] && k.every(x => x > 0), `int(${n}) seed ${seed}: every value about equally likely (chi-square ${chi.toFixed(1)} must be < ${CHI[n]})`); }
// F6: D0, a function given something it cannot use throws naming it.
T.must(T.throws(() => makeRng('abc'), /bad seed/), "makeRng('abc') throws (was silently seed 0)");
T.must(T.throws(() => makeRng(2.7), /bad seed/), 'makeRng(2.7) throws');
T.must(T.throws(() => makeRng(1).int(0), /bad int range/), 'int(0) throws (was 0)');
T.must(T.throws(() => makeRng(1).int(-3), /bad int range/), 'int(-3) throws (was -2 or so)');
T.must(T.throws(() => makeRng(1).roll(3), /bad dice: "3"/), 'roll(3) throws bad dice (was a TypeError)');
T.must(T.throws(() => makeRng(1).roll('1d0'), /bad dice/) && T.throws(() => makeRng(1).roll('0d6'), /bad dice/), "roll('1d0') and roll('0d6') throw");
T.must(makeRng(1).roll('1d1') === 1, "roll('1d1') is 1 (D10's test)");
T.end();
