# Step 424: core/rng.js: every number equally likely (fix)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/rng.js` only. Change nothing else.

**Do.**

Fix `core/rng.js` (about 40 lines). Its exports and what they return stay exactly as they are: `makeRng(seed)` returns `{next(),
int(n), roll(dice), chance(p), seed()}`; the same seed gives the same sequence; `makeRng(r.seed())` carries on the same sequence;
`roll` throws `Error('bad dice: "<dice>"')` on a string it cannot read. **The fault:** `next()` today leaves out one mixing step of
Mulberry32, so its numbers bunch near 0 (`int(20)` gives 0 almost nine times in ten) and every fight is lopsided. Make `next()` the
whole Mulberry32 step, on the 32-bit whole number `s` kept inside the rng (start: `seed | 0`):

1. `s = (s + 0x6D2B79F5) | 0`; let `t = s`.
2. `t = Math.imul(t ^ (t >>> 15), t | 1)`.
3. `t ^= t + Math.imul(t ^ (t >>> 7), t | 61)` (this is the step that is missing).
4. return `((t ^ (t >>> 14)) >>> 0) / 4294967296`.

`int(n)` stays `Math.floor(next() * n)`, `chance(p)` stays `next() < p`, `seed()` returns `s`, and `roll` uses `int` / `next`
for each die as now.

**Acceptance test.** `node plans/v2-core-c/tests/step-424.mjs` (seconds). Syntax first: `node --check core/rng.js`.
