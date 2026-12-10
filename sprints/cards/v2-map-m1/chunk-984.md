# Step 984: visited: the maps Rowan has stood on; the save at version 3

Change `core/state.js`, `core/store.js`, `systems/walk.js`, `data/game.json`, `test/sample-game/data/game.json`, `test/review/r26-store.mjs` and `test/review/r4-flow.mjs` only.

**Why:** design map-screen (`docs/designs/map-screen/design.md`, approved 8 Dec 2026: "approved"), "Visited": the map page colours the areas Rowan has been to, so the save keeps `visited`, the ids of the maps he has stood on, in the order first entered. A new field in the save is a new save version (3); a version 2 save must still load. Both games say save 3 in the same step, or `readSave` throws on the version.

**What to do:**

1.  `core/state.js` `newState`: `save: 3`; at the end `visited: [map]` (the start map, already split from `game.start.at`), with a comment.
2.  `core/store.js`: `SAVE_VERSION = 3`; `SAVE_KEYS` gains `'visited'` at the end; `broken()` returns `'visited'` when
    `!isStrList(s.visited)` (after the rng check); `UPGRADES` gains the 2 -> 3 step: a copy with `save = 3` and, when visited is not a
    list, `visited = (isObj(out.at) && typeof out.at.map === 'string') ? [out.at.map] : []`.
3.  `core/store.js` `readSave`, after step 4d: step **4e**: keep the visited ids in `content.game.maps`, each once, in order; every other
    id goes into `dropped` as `visited:<id>`.
4.  `systems/walk.js` `enter`, right after `setAt(...)`: when `engine.state.visited` is not a list make it `[]`; push `mapName` when it is
    not in it.
5.  `data/game.json` and `test/sample-game/data/game.json`: `"save": 3`.
6.  `test/review/r26-store.mjs`: its fixture game follows `S.SAVE_VERSION`; two more broken saves (visited a string; a version 2 save
    with no place); `visited` in the keys that must come back equal; the version 1 upgrade checks `S.SAVE_VERSION`; a new part 5 (a
    version 2 save gets its own map; an unknown visited id dropped and listed; a new state has the start map).
7.  `test/review/r4-flow.mjs`: its list `A7` of the state's keys gains `'visited'` at the end (comment: design map-screen, 8 Dec).

**Test:** `node plans/v2-map-m1/tests/step-984.mjs`, `node test/review/r26-store.mjs` and `node test/review/r4-flow.mjs` (all three must pass).

## Reference diff

```diff
--- a/core/state.js
+++ b/core/state.js
@@ -4,7 +4,7 @@
 export function newState(game, rules) {
   const [map, spot] = game.start.at.split('#');
   return {
-    save: 2,
+    save: 3,
     saved: null,
     playtime: 0,
     at: { map, spot, x: null, y: null, facing: game.start.facing },
@@ -27,6 +27,8 @@
     seen: { covers: [], lines: {} },
     chapter: (game.packs && game.packs[0] && game.packs[0].chapter) || 'P',
     rng: 1,
+    // the maps stood on, in the order first entered (design map-screen: the map on X colours the areas visited)
+    visited: [map],
   };
 }
 
--- a/core/store.js
+++ b/core/store.js
@@ -1,12 +1,12 @@
 /** core/store.js – the save store (part 1 of 2) */
 
 /** The current save version number (matches data/game.json save). */
-export const SAVE_VERSION = 2;
+export const SAVE_VERSION = 3;
 
 /** The keys stored in a save record. */
 const SAVE_KEYS = [
   'save', 'saved', 'playtime', 'at', 'hero', 'bag', 'gold',
-  'flags', 'quests', 'notes', 'used', 'asked', 'seen', 'chapter', 'rng',
+  'flags', 'quests', 'notes', 'used', 'asked', 'seen', 'chapter', 'rng', 'visited',
 ];
 
 /** The name the game's save is stored under (step 923): the game's own, data/game.json save_key (core/content.js requires it). */
@@ -63,6 +63,7 @@
   if (!isObj(s.seen) || !isStrList(s.seen.covers) || !isObj(s.seen.lines)) return 'seen';
   if (typeof s.chapter !== 'string' || !s.chapter) return 'chapter';
   if (!Number.isInteger(s.rng)) return 'rng';
+  if (!isStrList(s.visited)) return 'visited';
   return '';
 }
 
@@ -95,6 +96,13 @@
     if (!out.seen) out.seen = { covers: [], lines: {} };
     return out;
   },
+  /** Version 2 → 3 (design map-screen): add visited, the save's own map when it has one (a broken save is caught after, never here). */
+  (v2) => {
+    const out = { ...v2 };
+    out.save = 3;
+    if (!Array.isArray(out.visited)) out.visited = (isObj(out.at) && typeof out.at.map === 'string') ? [out.at.map] : [];
+    return out;
+  },
 ];
 
 /** Read a save back from storage, upgrade it, drop unknown things, return {state, dropped} or null. */
@@ -155,5 +163,13 @@
     dropped.push(`map:${at.map}`);
   }
 
+  // 4e. Visited maps not in content.game.maps (design map-screen).
+  const kept = [];
+  for (const id of state.visited) {
+    if (content.game.maps.includes(id)) { if (!kept.includes(id)) kept.push(id); }
+    else dropped.push(`visited:${id}`);
+  }
+  state.visited = kept;
+
   return { state, dropped };
 }
--- a/systems/walk.js
+++ b/systems/walk.js
@@ -230,6 +230,9 @@
 
       // Update the game state.
       setAt(engine.state, mapName, p.x, p.y, p.facing);
+      // the map is visited (design map-screen: the map on X colours the areas Rowan has been to)
+      if (!Array.isArray(engine.state.visited)) engine.state.visited = [];
+      if (!engine.state.visited.includes(mapName)) engine.state.visited.push(mapName);
 
       // The HUD shows the new place's name before the screen fades in (author, 27 Nov: "Location titles do not update immediately
       // when entering a new area").
--- a/data/game.json
+++ b/data/game.json
@@ -1,7 +1,7 @@
 {
  "game": 1,
  "title": "The Cinder King",
- "save": 2,
+ "save": 3,
  "save_key": "cinderking.save",
  "start": {
   "at": "brindlemere#rowan",
--- a/test/sample-game/data/game.json
+++ b/test/sample-game/data/game.json
@@ -1,7 +1,7 @@
 {
  "game": 1,
  "title": "The Sample Road",
- "save": 2,
+ "save": 3,
  "save_key": "sample.save",
  "start": {
   "at": "sample-hall#start",
--- a/test/review/r26-store.mjs
+++ b/test/review/r26-store.mjs
@@ -8,6 +8,7 @@
 const F = await import(pathToFileURL(path.resolve('plans/v2-pages-a/tests/fakes.mjs')).href);
 const content = F.loadGame(path.resolve('plans/v2-pages-a/assets/game'));
 const items = {...content.items, club: {id: 'club', name: 'Club', kind: 'weapon', cost_gp: 0.1}}; content.items = items;
+content.game.save = S.SAVE_VERSION;   // the fixture's game follows the engine's save version (design map-screen: version 3)
 const when = '2026-12-03T19:20:11Z';
 const store = (obj) => F.fakeStorage({'cinderking.save': typeof obj === 'string' ? obj : JSON.stringify(obj)});
 const full = () => ({...St.newState(content.game, {}), saved: when});
@@ -25,6 +26,8 @@
   ['flags as an object', {...full(), flags: {a: 1}}],
   ['a dice state that is not whole', {...full(), rng: 1.5}],
   ['a version 1 save with no hero', {save: 1}],
+  ['visited as a string', {...full(), visited: 'rowan-house'}],
+  ['a version 2 save with no place', {save: 2, hero: full().hero}],
 ]) {
   const r = safe(() => S.readSave(store(bad), content)), h = safe(() => S.hasSave(store(bad), content));
   T.must(r === null, `${why}: readSave gives null (got ${typeof r === 'string' ? r : JSON.stringify(r && r.state).slice(0, 80)})`);
@@ -51,7 +54,7 @@
 T.must(r && r.dropped.length === 0, `nothing dropped (got ${JSON.stringify(r && r.dropped)})`);
 const back = r && r.state;
 T.must(back && back.gold === 14.7, `gold kept to the hundredth: 14.7 (got ${back && back.gold})`);
-for (const k of ['at', 'hero', 'bag', 'flags', 'quests', 'notes', 'used', 'seen', 'playtime', 'rng'])
+for (const k of ['at', 'hero', 'bag', 'flags', 'quests', 'notes', 'used', 'seen', 'playtime', 'rng', 'visited'])
   T.must(back && JSON.stringify(back[k]) === JSON.stringify(s[k]), `${k} comes back equal (got ${JSON.stringify(back && back[k])})`);
 const next = [rng.roll('1d20'), rng.roll('1d20'), rng.roll('1d20')];
 const again = back && makeRng(back.rng); T.must(again && JSON.stringify([again.roll('1d20'), again.roll('1d20'), again.roll('1d20')]) === JSON.stringify(next), 'the dice go on where they were after loading');
@@ -59,5 +62,14 @@
 // 4. A version 1 save of the same game is upgraded and keeps everything it had.
 const v1 = JSON.parse(st.getItem('cinderking.save')); v1.save = 1; delete v1.notes; delete v1.seen;
 r = S.readSave(store(v1), content);
-T.must(r && r.state.save === 2 && r.state.gold === 14.7 && r.state.hero.worn.weapon === 'rapier' && JSON.stringify(r.state.notes) === '{}', 'a version 1 save loads, upgraded, with its gold and gear');
+T.must(r && r.state.save === S.SAVE_VERSION && r.state.gold === 14.7 && r.state.hero.worn.weapon === 'rapier' && JSON.stringify(r.state.notes) === '{}', 'a version 1 save loads, upgraded, with its gold and gear');
+
+// 5. Version 3 (design map-screen): a version 2 save gets visited, its own map; visited maps the game does not have are dropped.
+const v2 = JSON.parse(st.getItem('cinderking.save')); v2.save = 2; delete v2.visited;
+r = S.readSave(store(v2), content);
+T.must(r && r.state.save === 3 && JSON.stringify(r.state.visited) === JSON.stringify([v2.at.map]), `a version 2 save loads with visited = its own map (got ${JSON.stringify(r && r.state.visited)})`);
+const odd = full(); odd.visited = ['brindlemere', 'no-such-map', 'brindlemere'];
+r = S.readSave(store(odd), content);
+T.must(r && JSON.stringify(r.state.visited) === '["brindlemere"]' && r.dropped.includes('visited:no-such-map'), `an unknown visited map is dropped and listed, a repeat kept once (got ${JSON.stringify(r && [r.state.visited, r.dropped])})`);
+T.must(JSON.stringify(full().visited) === JSON.stringify([content.game.start.at.split('#')[0]]), 'a new state has visited = the start map');
 T.end();
--- a/test/review/r4-flow.mjs
+++ b/test/review/r4-flow.mjs
@@ -9,7 +9,7 @@
 const items = {...SRD, 'brass-key': {name: 'Brass Key', kind: 'key'}, 'fathers-note': {name: "Father's Note", kind: 'note'}};
 const content = {items, texts: {received: 'Rowan received {items}.', level_up: 'Rowan is now level {level}.'}, pack, srd: {rules: RULES}};
 const s = S.newState(game, RULES);
-const A7 = ['save', 'saved', 'playtime', 'at', 'hero', 'bag', 'gold', 'flags', 'quests', 'notes', 'used', 'asked', 'seen', 'chapter', 'rng'];   // asked: card V2RA (the replies asked once); chapter: card V2CU (29 Nov)
+const A7 = ['save', 'saved', 'playtime', 'at', 'hero', 'bag', 'gold', 'flags', 'quests', 'notes', 'used', 'asked', 'seen', 'chapter', 'rng', 'visited'];   // asked: card V2RA (the replies asked once); chapter: card V2CU (29 Nov); visited: design map-screen (8 Dec)
 T.must(JSON.stringify(Object.keys(s).sort()) === JSON.stringify([...A7].sort()), 'newState has exactly the A7 keys');
 const added = [];
 for (const step of pack.start) if (E.EFFECTS.includes(Object.keys(step)[0])) added.push(E.applyEffect(step, s, content).questAdded);
```
