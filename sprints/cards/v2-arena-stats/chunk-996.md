# Step 996: the arena's numbers from the D&D stats

Create `core/arena-stats.js`; change `core/content.js`, `systems/arena.js` and `test/data-check.mjs` only. Card V2RD is in.

**The test's set-up (not to change):** node only. Part 3 copies CinderKing's `data/` to a temp folder (everything else linked), takes
out every arena number and runs `node test/data-check.mjs --content <temp>`. A failure is in the four files. Do not create `data/`.

**Why:** addendum G (approved 9 Dec): every fight number from the stats the game already holds, by fixed rules; the knobs in data.

**What to do** (the reference diff is the whole answer):
* `core/arena-stats.js` (new, pure): `KNOBS` (frozen: px_ft 6.8, speed_px 3, tell 0.6, tell_dex 0.05, tell_cr 0.05, tell_min 0.3,
  lunge 0.1, bold 4, bold_wis 0.5, bold_min 2, recover 0.6, enter 0.6, roll_ft 5, roll_dex_ft 0.5, roll_time 0.3, roll_wait 0.8,
  roll_wait_dex 0.1); `mod(score)`; `knobs(own)` (own over KNOBS, `note` ignored; an unknown key or a value not a number 0 or more
  throws); `fastest(speed)`; `foeMoves(m, K)`; `dexFor(hero, items)`; `heroMoves(hero, items, feet, K)`, as in the diff.
* `systems/arena.js`: `arenaInput(content, spec, hero)`: moves = `foeMoves(spec.foe)` under the written `moves.default` and
  `moves.<foe>` (`moves` may be absent); the hero's speed and reach from `heroMoves` under `arena.hero`; the input's dodge is
  `arena.dodge` when written, else `heroMoves`' roll. open() passes `engine.state.hero`. The variable is `mine` (`own` is taken).
* `core/content.js`: `arena.from_stats` through `knobs()` (an error becomes a ContentError naming `arena.from_stats`); `arena.hero`
  speed and reach checked only when written; `moves.default` and every moves number optional; the hero's reach for the `space` and
  start-spot checks is `round(5 x px_ft)` when not written; the arena sound moments add `dodge`.
* `test/data-check.mjs`: the start-spot rule (rule 11) with each foe met worked out from its stats, the written numbers over them.

**Test:** `node plans/v2-arena-stats/tests/step-996.mjs`

## Reference diff

```diff
--- i/core/arena-stats.js
+++ w/core/arena-stats.js
@@ -0,0 +1,104 @@
+/** core/arena-stats.js – the arena's numbers from the D&D stats (design action-battle, addendum G, approved 9 Dec). Pure. */
+
+// After Tuxemon (behaviour only): a monster's battle numbers are worked out from its stat block by fixed formulas, so a new monster
+// needs no numbers invented for it. The formulas' knobs are data (battle.json arena.from_stats); left out, these defaults (CinderKing's).
+// mod(score) is the SRD's ability modifier. Distances are room pixels (px_ft a foot); speeds pixels a second (speed_px a foot of speed).
+
+/** The knobs and their defaults: px_ft, pixels a foot (5 ft = 34 px); speed_px, pixels a second a foot of speed (30 ft = 90 px/s);
+ *  tell, tell_dex, tell_cr, tell_min: the warning in seconds, less per DEX point and per CR, never under tell_min; lunge, the
+ *  seconds of a lunge (overreach = speed x lunge); bold, bold_wis, bold_min: the seconds before a foe turns bold, more per WIS point;
+ *  recover, enter: seconds; roll_ft, roll_dex_ft: the roll's feet, plus feet per DEX point; roll_time; roll_wait, roll_wait_dex: the
+ *  seconds before the next roll, less per DEX point. */
+export const KNOBS = Object.freeze({
+  px_ft: 6.8, speed_px: 3,
+  tell: 0.6, tell_dex: 0.05, tell_cr: 0.05, tell_min: 0.3,
+  lunge: 0.1,
+  bold: 4, bold_wis: 0.5, bold_min: 2,
+  recover: 0.6, enter: 0.6,
+  roll_ft: 5, roll_dex_ft: 0.5, roll_time: 0.3, roll_wait: 0.8, roll_wait_dex: 0.1,
+});
+
+/** The SRD's ability modifier. */
+export const mod = (score) => Math.floor((score - 10) / 2);
+
+const r3 = (x) => Math.round(x * 1000) / 1000;
+
+/** The knobs with a game's own over the defaults; an unknown knob or one not a number 0 or more throws. */
+export function knobs(own) {
+  if (own === undefined || own === null) return { ...KNOBS };
+  if (typeof own !== 'object' || Array.isArray(own)) throw new Error('bad from_stats: ' + JSON.stringify(own));
+  for (const [k, v] of Object.entries(own)) {
+    if (k === 'note') continue;
+    if (!(k in KNOBS)) throw new Error('unknown from_stats knob: ' + k);
+    if (!Number.isFinite(v) || v < 0) throw new Error('bad from_stats ' + k + ': ' + JSON.stringify(v));
+  }
+  const { note, ...rest } = own;
+  return { ...KNOBS, ...rest };
+}
+
+/** The fastest of a stat block's speeds in feet (walk, fly, climb, swim, burrow), 0 when it has none. */
+export function fastest(speed) {
+  const v = Object.values(speed || {}).filter((x) => Number.isFinite(x));
+  return v.length ? Math.max(0, ...v) : 0;
+}
+
+/**
+ * A foe's arena moves from its SRD stat block.
+ * @param {{speed: object, abilities: {dex: number, wis: number}, cr?: number, attacks?: Array<{reach?: number}>}} m
+ * @param {object} [K] knobs (from knobs())
+ * @returns {{speed: number, reach: number, tell: number, recover: number, enter: number, bold: number, chase: boolean, overreach: number}}
+ */
+export function foeMoves(m, K = KNOBS) {
+  if (!m || !m.abilities) throw new Error('no stat block for the arena: ' + JSON.stringify(m && m.id));
+  const ft = fastest(m.speed);
+  const reachFt = Math.max(5, ...(m.attacks || []).map((a) => {
+    if (a.reach === undefined) return 5;
+    if (!Number.isFinite(a.reach) || a.reach < 5) throw new Error('bad attack reach: ' + JSON.stringify(a.reach));
+    return a.reach;
+  }));
+  const dex = mod(m.abilities.dex), wis = mod(m.abilities.wis), cr = m.cr || 0;
+  const speed = ft * K.speed_px;
+  return {
+    speed,
+    reach: Math.round(reachFt * K.px_ft),
+    tell: r3(Math.max(K.tell_min, K.tell - K.tell_dex * dex - K.tell_cr * cr)),
+    recover: K.recover,
+    enter: K.enter,
+    bold: r3(Math.max(K.bold_min, K.bold + K.bold_wis * wis)),
+    chase: ft > 0,
+    overreach: Math.round(speed * K.lunge),
+  };
+}
+
+/** The DEX modifier the hero's armour lets him use, as for AC (core/hero.js derive): heavy armour none, max_dex its cap. */
+export function dexFor(hero, items) {
+  const dex = mod(hero.stats.dex);
+  const id = hero.worn && hero.worn.armor;
+  if (!id) return dex;
+  const a = items[id] && items[id].base ? { ...items[items[id].base], ...items[id] } : items[id];
+  if (!a) return dex;
+  if (a.category === 'heavy' || (a.ac && a.ac.dex_bonus === false)) return 0;
+  return a.ac && a.ac.max_dex !== undefined ? Math.min(dex, a.ac.max_dex) : dex;
+}
+
+/**
+ * The hero's arena moves from his stats and gear.
+ * @param {{stats: {dex: number}, worn?: {weapon?: string, armor?: string}}} hero
+ * @param {object} items the game's items by id
+ * @param {number} feet his speed in feet (game.json start.hero.speed)
+ * @param {object} [K] knobs
+ * @returns {{speed: number, reach: number, dodge: {px: number, time: number, wait: number}}}
+ */
+export function heroMoves(hero, items, feet, K = KNOBS) {
+  if (!hero || !hero.stats) throw new Error('no hero stats for the arena');
+  if (!Number.isFinite(feet) || feet <= 0) throw new Error('bad hero speed: ' + JSON.stringify(feet));
+  const wid = hero.worn && hero.worn.weapon;
+  const w = wid && items[wid] ? (items[wid].base ? { ...items[items[wid].base], ...items[wid] } : items[wid]) : null;
+  const reachFt = w && (w.properties || []).includes('reach') ? 10 : 5;
+  const dex = dexFor(hero, items);
+  return {
+    speed: feet * K.speed_px,
+    reach: Math.round(reachFt * K.px_ft),
+    dodge: { px: Math.round((K.roll_ft + K.roll_dex_ft * dex) * K.px_ft), time: K.roll_time, wait: r3(Math.max(0, K.roll_wait - K.roll_wait_dex * dex)) },
+  };
+}
--- i/core/content.js
+++ w/core/content.js
@@ -270,7 +270,7 @@
   }
   if (L.sounds !== undefined) {
     object(L.sounds, 'arena.sounds');
-    const moments = ['alert', 'swing', 'foe', 'dice', 'hit', 'miss', 'crit', 'drink', 'win', 'reward', 'lose', 'cursor'];
+    const moments = ['alert', 'swing', 'foe', 'dice', 'hit', 'miss', 'crit', 'drink', 'win', 'reward', 'lose', 'cursor', 'dodge'];   // dodge: the roll (addendum F)
     const have = (audio && audio.sounds) || {};
     for (const [k, v] of Object.entries(L.sounds)) {
       if (k === 'note') continue;
@@ -433,8 +433,12 @@
       if (p[0] < R.wall || p[0] > R.w - R.wall || p[1] < R.wall || p[1] > R.h - R.wall) throw bad(battlePath, field, p, 'is inside a wall');
     }
     const H = obj(A.hero, battlePath, 'arena.hero');
-    num(H.speed, battlePath, 'arena.hero.speed', Number.MIN_VALUE, Infinity, 'must be a number of pixels a second, more than 0');
-    num(H.reach, battlePath, 'arena.hero.reach', ARENA_MIN_REACH, Infinity, `must be a number of pixels, at least ${ARENA_MIN_REACH}`);
+    // addendum G: the knobs of the numbers from the D&D stats; speed and reach, when written, win over them
+    let K;
+    try { K = statKnobs(A.from_stats); } catch (e) { throw ContentError(`${battlePath}: arena.from_stats: ${e.message}`, battlePath, 'arena.from_stats'); }
+    if (H.speed !== undefined) num(H.speed, battlePath, 'arena.hero.speed', Number.MIN_VALUE, Infinity, 'must be a number of pixels a second, more than 0');
+    if (H.reach !== undefined) num(H.reach, battlePath, 'arena.hero.reach', ARENA_MIN_REACH, Infinity, `must be a number of pixels, at least ${ARENA_MIN_REACH}`);
+    const heroReach = H.reach !== undefined ? H.reach : Math.round(5 * K.px_ft);
     num(H.swing, battlePath, 'arena.hero.swing', Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
     // addendum B: Rowan's speed rating (feet), which sets each foe's pace; the least distance between the two bodies
     if (H.feet !== undefined) num(H.feet, battlePath, 'arena.hero.feet', Number.MIN_VALUE, Infinity, 'must be a speed in feet, more than 0');
@@ -449,8 +453,8 @@
     }
     // the roll's hold (addendum D): seconds, at least HOLD's 0.32 and at most 3
     if (A.hold !== undefined) num(A.hold, battlePath, 'arena.hold', 0.32, 3, 'must be a number of seconds from 0.32 to 3');
-    if (A.space !== undefined && (num(A.space, battlePath, 'arena.space', 12, Infinity, 'must be a number of pixels, at least 12') >= H.reach)) {
-      throw bad(battlePath, 'arena.space', A.space, `must be less than arena.hero.reach (${H.reach}), so the hero can reach a foe that has come up to him`);
+    if (A.space !== undefined && (num(A.space, battlePath, 'arena.space', 12, Infinity, 'must be a number of pixels, at least 12') >= heroReach)) {
+      throw bad(battlePath, 'arena.space', A.space, `must be less than the hero's reach (${heroReach}), so the hero can reach a foe that has come up to him`);
     }
   }
 
@@ -459,14 +463,13 @@
     if (need) throw ContentError(`${battlePath}: moves is missing (game.json says "battle": "arena")`, battlePath, 'moves');
   } else {
     const M = obj(B.moves, battlePath, 'moves');
-    if (M.default === undefined && need) throw ContentError(`${battlePath}: moves.default is missing (game.json says "battle": "arena")`, battlePath, 'moves.default');
     for (const [id, m] of Object.entries(M)) {
       if (id === 'note') continue;
       const at = 'moves.' + id;
       obj(m, battlePath, at);
-      const all = id === 'default';
+      // addendum G: every number may be left out (it comes from the foe's stats); one written wins
       const field = (k, lo, what) => {
-        if (m[k] === undefined) { if (all) throw ContentError(`${battlePath}: ${at}.${k} is missing`, battlePath, `${at}.${k}`); return; }
+        if (m[k] === undefined) return;
         num(m[k], battlePath, `${at}.${k}`, lo, Infinity, what);
       };
       field('speed', 0, 'must be a number of pixels a second, 0 or more');
@@ -490,7 +493,7 @@
 
   // the start spots: farther apart than twice the longest reach (the data check adds the enter time, rule 11)
   if (B.arena !== undefined && B.moves !== undefined) {
-    const reaches = [B.arena.hero.reach, ...Object.entries(B.moves).filter(([id]) => id !== 'note').map(([, m]) => m.reach).filter((r) => r !== undefined)];
+    const reaches = [B.arena.hero.reach !== undefined ? B.arena.hero.reach : Math.round(5 * statKnobs(B.arena.from_stats).px_ft), ...Object.entries(B.moves).filter(([id]) => id !== 'note').map(([, m]) => m.reach).filter((r) => r !== undefined)];
     const longest = Math.max(...reaches), [hx, hy] = B.arena.room.hero, [fx, fy] = B.arena.room.foe;
     if (Math.sqrt((fx - hx) * (fx - hx) + (fy - hy) * (fy - hy)) <= 2 * longest) {
       throw ContentError(`${battlePath}: arena.room's start spots are ${Math.round(Math.sqrt((fx - hx) ** 2 + (fy - hy) ** 2))} px apart, not more than twice the longest reach (${2 * longest} px)`, battlePath, 'arena.room');
@@ -654,6 +657,7 @@
 
 import { parseMap, placeOf } from './tiled.js';
 import { checkPack } from './schema-check.js';
+import { knobs as statKnobs } from './arena-stats.js';
 
 /**
  * Resolve a path relative to the map file's folder (data/maps/).
--- i/systems/arena.js
+++ w/systems/arena.js
@@ -5,6 +5,7 @@
 // What it copies: Solarus's hero and enemy states (free, sword swinging; walk to the hero, attack, recover) as core/arena.js
 // already does; nothing of Solarus's or Tuxemon's code (both GPLv3; the engine is MIT).
 import { newArena, step, canPause, BODY, HOLD } from '../core/arena.js';
+import { knobs, foeMoves, heroMoves } from '../core/arena-stats.js';
 import { outfit } from '../core/hero.js';
 import { remove } from '../core/bag.js';
 import { potionList } from './battle.js';
@@ -33,21 +34,26 @@
  * arena.hold (addendum D, seconds) as steps, never fewer than HOLD.
  * @returns {{input: object, picture: string, frames: object|null, lunge: {arc: number, lift: number}, heroFrames: object|null}}
  */
-export function arenaInput(content, spec) {
-  const A = content.battle.arena, M = content.battle.moves, AR = content.backdrops.arenas;
-  if (!A || !M || !M.default || !AR || !AR.default) {
-    throw new Error('no arena data: battle.json arena and moves.default, backdrops.json arenas.default');
+export function arenaInput(content, spec, hero) {
+  const A = content.battle.arena, M = content.battle.moves || {}, AR = content.backdrops.arenas;
+  if (!A || !AR || !AR.default) {
+    throw new Error('no arena data: battle.json arena, backdrops.json arenas.default');
   }
-  const { frames, lunge, ...moves } = { ...M.default, ...(M[spec.foeId] || {}) };
-  const { frames: heroFrames, ...heroMoves } = A.hero;
-  const feet = (spec.hero && spec.hero.feet) || A.hero.feet;
+  // addendum G: the numbers from the D&D stats (core/arena-stats.js, knobs battle.json arena.from_stats); a number written in
+  // battle.json (moves.default, moves.<foe>, arena.hero, arena.dodge) wins over the rule
+  const K = knobs(A.from_stats);
+  const { frames, lunge, ...set } = { ...(M.default || {}), ...(M[spec.foeId] || {}) };
+  const moves = { ...(spec.foe && spec.foe.abilities ? foeMoves(spec.foe, K) : {}), ...set };
+  const { frames: heroFrames, ...heroSet } = A.hero;
+  const feet = (spec.hero && spec.hero.feet) || A.hero.feet || (content.game && content.game.start && content.game.start.hero && content.game.start.hero.speed);
+  const mine = hero && hero.stats && feet ? heroMoves(hero, content.items || {}, feet, K) : null;
   const sp = spec.foe && spec.foe.speed ? Math.max(0, ...Object.values(spec.foe.speed).filter((v) => Number.isFinite(v))) : 0;
   const round = moves.round !== undefined ? moves.round : feet && sp > 0 ? A.round * feet / sp : A.round;
   const own = (k) => k && k !== 'bosses' && k !== 'note' && AR[k] ? AR[k] : null;
   const picture = (AR.bosses && AR.bosses[spec.foeId]) || own(spec.backdrop) || AR.default;
   const input = {
     room: { ...A.room },
-    hero: { ...spec.hero, moves: { ...heroMoves, round: A.round } },
+    hero: { ...spec.hero, moves: { ...(mine ? { speed: mine.speed, reach: mine.reach } : {}), ...heroSet, round: A.round } },
     foe: { hp: spec.foe.hp, ac: spec.foe.ac, attacks: spec.foe.attacks, moves: { ...moves, round } },
     dice: spec.dice,
     boss: !!spec.boss,
@@ -58,6 +64,7 @@
   if (A.hold !== undefined) input.hold = Math.max(HOLD, Math.round(A.hold * 60));
   // the dodge roll (addendum F): battle.json arena.dodge {px, time, wait}; left out, Y does nothing
   if (A.dodge !== undefined) input.dodge = { ...A.dodge };
+  else if (mine) input.dodge = { ...mine.dodge };
   const shape = { arc: (lunge && lunge.arc) || 0, lift: (lunge && lunge.lift) || 0 };
   return { input, picture: picture.picture, frames: frames || null, lunge: shape, heroFrames: heroFrames || null };
 }
@@ -139,7 +146,7 @@
 
   async function open(spec) {
     if (a) throw new Error('an arena fight is already open');
-    const built = arenaInput(content, spec);
+    const built = arenaInput(content, spec, engine.state && engine.state.hero);
     a = newArena(built.input);
     frames = built.frames; heroFrames = built.heroFrames; shape = built.lunge; recoil = 0; log = []; lastRoll = null;
     units = 0; press = false; pressY = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
--- i/test/data-check.mjs
+++ w/test/data-check.mjs
@@ -456,10 +456,17 @@
     check(exists(v.picture), `arenas.${k}.picture: ${v.picture} missing`, P);
   }
   if (A && M) {
-    const all = Object.entries(M).filter(([id]) => id !== 'note').map(([, m]) => m);
-    const reach = Math.max(A.hero.reach, ...all.map((m) => m.reach).filter(isNum)), enter = Math.max(...all.map((m) => m.enter).filter(isNum));
-    const [hx, hy] = A.room.hero, [fx, fy] = A.room.foe, apart = Math.sqrt((fx - hx) ** 2 + (fy - hy) ** 2), need = 2 * reach + A.hero.speed * enter;
-    check(apart > need, `battle.json arena.room: the start spots are ${Math.round(apart)} px apart; the hero could reach a foe still entering (rule 11: more than 2 x ${reach} + ${A.hero.speed} x ${enter} = ${Math.round(need)} px)`);
+    // addendum G: each foe met with its numbers from its stats (core/arena-stats.js), a number in battle.json over it; the hero
+    // at the start (his stats, no gear), his written speed and reach over them
+    const G = await import('../core/arena-stats.js'), K = G.knobs(A.from_stats);
+    const mons = content.srd.monsters.monsters, st = content.game.start.hero;
+    const all = [...meet].map((id) => mons.find((m) => m.id === id)).filter(Boolean)
+      .map((m) => ({ ...G.foeMoves(m, K), ...(moves.default || {}), ...(moves[m.id] || {}) }));
+    const hm = G.heroMoves({ stats: st.stats, worn: {} }, content.items || {}, A.hero.feet || st.speed || 30, K);
+    const heroReach = isNum(A.hero.reach) ? A.hero.reach : hm.reach, heroSpeed = isNum(A.hero.speed) ? A.hero.speed : hm.speed;
+    const reach = Math.max(heroReach, ...all.map((m) => m.reach).filter(isNum)), enter = Math.max(0, ...all.map((m) => m.enter).filter(isNum));
+    const [hx, hy] = A.room.hero, [fx, fy] = A.room.foe, apart = Math.sqrt((fx - hx) ** 2 + (fy - hy) ** 2), need = 2 * reach + heroSpeed * enter;
+    check(apart > need, `battle.json arena.room: the start spots are ${Math.round(apart)} px apart; the hero could reach a foe still entering (rule 11: more than 2 x ${reach} + ${heroSpeed} x ${enter} = ${Math.round(need)} px)`);
   }
   console.log(`arena checked: ${meet.size} foes, ${Object.keys(arenas).filter((k) => k !== 'note').length} arena pictures`);
 });
```
