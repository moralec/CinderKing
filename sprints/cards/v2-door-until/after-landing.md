# Card V2DU, after landing: R3's Claude-side part (written, not applied)

Second refactor, `docs/designs/second-refactor/STEPS.md` row 7. Design `docs/designs/door-conditions/DESIGN.md` D7 and "After landing"
(draft 2, approved 1 Dec). **Apply only after V2DU has landed** (steps 936-939 committed by the pipeline): before step 938 the engine
does not read `shut`, and after step 938 a `shut` id with no line stops the load, so the order below matters.

Paths are the repo's as on branch `second-refactor` at 43e6f00 (engine `game-v2/`, sample game `game-v2/test/sample-game/`). **If R1b
has landed first**, read the engine folder's new name in every path, and `write_tmj.py`'s `MAPS` line already points at the moved
sample folder (R1b's job); the hunks below do not touch that line. The data-check hunk is on top of card V2SC's step 934.

Sections 1-4 were applied and run on a scratch copy (engine + V2SC + V2SX + V2DU, 1 Dec): `write_tmj.py` rewrote `sample-yard.tmj` byte
for byte and changed only the hall's door; `data-check.mjs` gives "all good" on both games; on the sample game in Node, walking into
the hall door at stage 0 says the line and the hero stays, and at stage 1 he goes out to the yard; V2SC's, V2SX's and V2DU's step tests
all pass on the result.

## 1. The sample's line first: `game-v2/test/sample-game/data/texts.json`

Add the key `shut` at the end (D1: the ways' lines live in `data/texts.json`, key `shut`; the line is the review's wording, finding 10):

```diff
--- a/test/sample-game/data/texts.json
+++ b/test/sample-game/data/texts.json
@@ -430,5 +430,8 @@
   "ask": "Quit the game? Anything not saved is lost.",
   "yes": "Quit",
   "no": "Not now"
+ },
+ "shut": {
+  "see-keeper": "I should hear what the keeper wants before I go out."
  }
 }
```

## 2. The map writer and the hall door: `board/designs/sample-coast/write_tmj.py`

The sample's maps are written by this script, never by hand (review 1, the R5 drafter's finding). It learns the three properties: a
`ways(until, shut)` helper, `door()` takes `name`, `until` and `shut`, and two new helpers `exit_()` and `block()` (unused today; R5 and
later maps use them, so an exit's `to`, `until` and `shut` are written the same way). The hall's door gets
`until = not:stage:sample-errand:0` (open once Tamsin has heard the keeper: the start puts the errand at stage 0, talking to Wren
moves it to 1) and `shut = see-keeper`.

```diff
--- a/board/designs/sample-coast/write_tmj.py
+++ b/board/designs/sample-coast/write_tmj.py
@@ -12,9 +12,27 @@
 def spot(name, x, y, i): return {'name': name, 'type': 'spot', 'x': x * 16, 'y': y * 16, 'point': True, 'id': i}
 
 
-def door(x, y, out, to, i):
-    return {'name': 'door', 'type': 'door', 'x': x * 16, 'y': y * 16, 'width': 16, 'height': 16,
-            'properties': [{'name': 'out', 'type': 'string', 'value': out}, {'name': 'to', 'type': 'string', 'value': to}], 'id': i}
+def prop(name, value): return {'name': name, 'type': 'string', 'value': value}
+
+
+def ways(until, shut):
+    """A way's own condition and line (R3, design door-conditions D1): `until` open while true, `shut` a line id of texts.json."""
+    return ([prop('until', until)] if until else []) + ([prop('shut', shut)] if shut else [])
+
+
+def door(x, y, out, to, i, name='door', until=None, shut=None):
+    return {'name': name, 'type': 'door', 'x': x * 16, 'y': y * 16, 'width': 16, 'height': 16,
+            'properties': [prop('out', out), prop('to', to)] + ways(until, shut), 'id': i}
+
+
+def exit_(name, x0, y0, x1, y1, to, i, until=None, shut=None):
+    return {'name': name, 'type': 'exit', 'x': x0 * 16, 'y': y0 * 16, 'width': (x1 - x0 + 1) * 16, 'height': (y1 - y0 + 1) * 16,
+            'properties': [prop('to', to)] + ways(until, shut), 'id': i}
+
+
+def block(name, x0, y0, x1, y1, i, until=None, shut=None):
+    return {'name': name, 'type': 'block', 'x': x0 * 16, 'y': y0 * 16, 'width': (x1 - x0 + 1) * 16, 'height': (y1 - y0 + 1) * 16,
+            **({'properties': ways(until, shut)} if until or shut else {}), 'id': i}
 
 
 def zone(name, x0, y0, x1, y1, i):
@@ -22,7 +40,9 @@
 
 
 MAPDEFS = {
-    'sample-hall': ("The keeper's room", [door(7, 10, '7,9', 'sample-yard#door', 1), spot('start', 7, 8, 2), spot('keeper', 4, 5, 3)]),
+    # the front door waits until Tamsin has heard the keeper out (R3: stage 0 is "the keeper sent for me")
+    'sample-hall': ("The keeper's room", [door(7, 10, '7,9', 'sample-yard#door', 1, until='not:stage:sample-errand:0', shut='see-keeper'),
+                                          spot('start', 7, 8, 2), spot('keeper', 4, 5, 3)]),
     # the tide pools (the fight zone) are the rock shelf west of the boulders; the path from the door to the beach (the parcel) and the
     # chest never cross it
     'sample-yard': ('The shore', [door(4, 3, '4,4', 'sample-hall#door', 1), spot('chest', 12, 3, 2), zone('tide-pools', 1, 6, 5, 8, 3),
```

Then run it: `python3 -I board/designs/sample-coast/write_tmj.py`. Check that `git diff --stat` shows only
`game-v2/test/sample-game/data/maps/sample-hall.tmj` (one line: the door's two properties); `sample-yard.tmj` must not change.

## 3. The data checker: `game-v2/test/data-check.mjs`

`loadMap` (step 938) already checks every way's `until` (through `parseMap`, step 936), `shut` id and an exit's `to` against its gate,
and data-check calls `loadMap` on every map, so those need no new code here. Two additions: an exit's own `to` is followed and checked
as a place like a door's; and `data/texts.json` `shut` must hold lines, with a line no way names reported as a gap (not a failure).

```diff
--- a/test/data-check.mjs
+++ b/test/data-check.mjs
@@ -186,8 +186,10 @@
   try { m = await loadMap(content, id, getJson); } catch (e) { check(false, `loadMap: ${e.message}`, ROW.maps); continue; }
   check(exists(m.ground), `${id} ground ${m.ground} missing`, P);
   if (m.over) check(exists(m.over), `${id} over ${m.over} missing`, P);
-  for (const [name, d] of Object.entries(m.doors)) if (d.to) {
-    const map = d.to.split('#')[0];
+  // a door's or an exit's `to` (R3: an exit may carry its own, design door-conditions D1); loadMap checks each way's `until`,
+  // `shut` and an exit's `to` against its gate (steps 936, 938)
+  for (const w of [...Object.values(m.doors), ...Object.values(m.exits)]) if (w.to) {
+    const map = w.to.split('#')[0];
     if (content.game.maps.includes(map)) await loadMap(content, map, getJson).catch((e) => check(false, `loadMap: ${e.message}`, ROW.maps));
   }
 }
@@ -197,7 +199,17 @@
 
 // places: start, home, every door's `to`, every map#name in the pack
 const refs = new Set([content.game.start.at, content.game.start.home]);
-for (const id of content.game.maps) for (const d of Object.values(content.maps[id].doors)) if (d.to) refs.add(d.to);
+for (const id of content.game.maps) for (const d of [...Object.values(content.maps[id].doors), ...Object.values(content.maps[id].exits)]) if (d.to) refs.add(d.to);
+// the ways' lines (R3): data/texts.json `shut` holds strings, and a line no door, exit or block names is reported (not failed)
+{
+  const lines = content.texts.shut || {}, named = new Set();
+  for (const id of content.game.maps) for (const k of ['doors', 'exits', 'blocks']) for (const w of Object.values(content.maps[id][k])) if (w.shut) named.add(w.shut);
+  for (const [k, v] of Object.entries(lines)) {
+    check(typeof v === 'string' && v.trim() !== '', `data/texts.json shut.${k} is not a line`, ROW.words);
+    if (!named.has(k)) notes.push(`data/texts.json shut.${k}: no door, exit or block names it`);
+  }
+  console.log('way lines checked: ' + Object.keys(lines).length);
+}
 JSON.stringify(content.pack).replace(/"([a-z0-9-]+#[a-z0-9-]+)"/g, (_, r) => { refs.add(r); return _; });
 for (const r of [...refs].sort()) {
   const map = r.split('#')[0];
```

## 4. The older test the hall door breaks, and the repair

`sprints/cards/v2-hero-walk/tests/step-918.mjs` (landed card V2NW, a browser test on the sample game) starts a new game and walks
Tamsin straight out of the hall door, at stage 0. With section 2 the door is shut then, so its check "walking into the door takes him
to sample-yard" fails (run 1 Dec on the scratch copy: it stays at 7,9 in the hall). Repair, as card V2LP's `after-landing.patch` did
for step 868: the test puts the errand at stage 1 (what talking to Wren does) before it walks. The repaired test passes with and
without sections 1-3 (both run 1 Dec). Apply it in the same commit as sections 1-3:

```diff
--- a/sprints/cards/v2-hero-walk/tests/step-918.mjs
+++ b/sprints/cards/v2-hero-walk/tests/step-918.mjs
@@ -38,7 +38,10 @@
   if (runs.length >= 2) must(runs[1].t - runs[0].t < W, `two cells in one walk time: the second step starts ${Math.round(runs[1].t - runs[0].t)} ms after the first, under ${W}`);
   p = await here();
   must(p && p.y === 7 && p.x <= 5, `he ran left two cells or more (got ${J(p)})`);
-  // 4. walking into the door (sample-hall 7,10; its out cell 7,9) changes the map to sample-yard
+  // 4. walking into the door (sample-hall 7,10; its out cell 7,9) changes the map to sample-yard. Since R3 (card V2DU, design
+  // door-conditions) the door is shut until Tamsin has heard the keeper (until not:stage:sample-errand:0): the errand moves to stage 1
+  // first, as talking to Wren does
+  await g.ev(`const q = __main.engine.state.quests; q['sample-errand'] = Object.assign({ done: false }, q['sample-errand'], { stage: 1 }); return 1`);
   await walkTo(g, 7, 9);
   await arrow(g, 'down');
   await g.waitFor('window.__game.player.map === "sample-yard" && window.__game.idle', 5000);
```

The other landed tests that open the sample game (steps 917, 919-924, 927) and V2SC's, V2SX's and V2DU's pass with sections 1-3
applied (run 1 Dec). No review test opens the sample game.

## 5. Check

1.  `node game-v2/test/data-check.mjs --content game-v2/test/sample-game` and `--content cinderking`: "all good" (the sample prints
    `way lines checked: 1`).
2.  V2DU's step tests (they keep the sample's own `shut` lines and accept the hall door's `until`), V2SC's and V2SX's, every landed
    step test (step 918 repaired) and the 52 review tests, as `sprints/v2pipe.sh` runs them.
3.  `node tests/run.mjs --v2 --game game-v2 --content cinderking`, and the sample game's lines of the suite: any that walks Tamsin out
    of the hall before she talks to the keeper now meets the shut door. That is the change; fix such a test by talking first.
4.  The screen (the design's "How we know it works"): the sample build in the browser, new game, walk to the hall door: "I should hear
    what the keeper wants before I go out." and Tamsin stays in; talk to the keeper, then the door opens to the shore.
5.  Commit the three files, the rewritten `sample-hall.tmj` and the repaired step 918 as one commit, after the pipeline's.

## Not in row 7 (D7, still to do, Claude's)

-   `tests/lib/v2data.mjs` `parseTmj`: read `until` (comma list), `shut` and an exit's `to`, as `core/tiled.js` does.
-   `tools/story/emit_engine.py` `load_maps`: keep each door's, exit's and block's `until` and `shut`; check each `until` with
    `conds.check` against the quests and `story/flags.json` (a flag used only by a map way counts as read), and each `shut` id against
    the game's `data/texts.json` `shut`.
-   `game-v2/README.md`: the three map properties.
-   D11 (later, at Chapter 1): CinderKing's east road `to` and block move into its maps through `tools/maps/export_tmj.py`.
