# Card V2PE, after landing: R4b's Claude-side part (written, not applied)

Second refactor, step R4b. Design `docs/designs/behaviour-pieces/DESIGN.md` D9 and D10 (draft 2, approved 1 Dec). **Apply only after
V2PE has landed** (steps 940-948 committed by the pipeline) **and after card V2DU's `after-landing.md`** (R3's Claude part): `lift.wander`
walks out through the hall door, which R3's part shuts until the keeper is heard; the test talks to her first, so it passes either way,
but the dry run below was made with R3's part applied. Step 947 adds two parts to `core/schema.json`, so **section 2 is a repair**: from
the moment V2PE lands, `test_schema.py`'s `test_the_five_parts` fails until it is applied (the runner's build folder is the engine
alone and does not run the compiler's unit tests, so the card cannot do it).

Paths are the repo's as on branch `second-refactor` at 0dd5db3. **If R1b has landed first**, read the engine folder's new name in
`lift.wander`'s `systems/people.js` check (it uses `ctx.dir`, the engine folder the suite was given) and in `SAMPLE`; the hunks do not
name the folder otherwise.

**Dry run (1 Dec)**, on a scratch copy of the repo (`git archive` of 0dd5db3) with `game-v2/` replaced by the engine with V2SC, V2SX,
V2DU and V2PE applied, V2DU's `after-landing.md` sections 1-4 applied and `write_tmj.py` run, then the five hunks below applied with
`patch -p1`:
-   `python3 -m unittest discover -s tools/story/tests`: 218 tests OK (before section 2: 217 tests, 1 failure, `test_the_five_parts`).
-   `node tests/run.mjs --v2 --game game-v2 --content cinderking --only <name>`: `lift.wander` PASS in 17 s ("she stood on 3 cells of
    the nook; talked to at 4,6 (3 pages) and left there; back on 4,5 after the yard"); `lift.compiler.gate`, `lift.sample.compile`,
    `lift.boundary`, `lift.boundary.compiler` and `lift.schema.engine` PASS.
-   The sample's sources compiled unchanged give the committed `S.json` byte for byte; with `face: "keep"` on the keeper's sheet place
    they compile with 0 errors and the place carries `"face": "keep"`; the same sheet through today's `emit_engine.py` stops with
    `places[0]: a place is who, when, at, facing, pose`.

## 1. The compiler accepts `face` and `walk` on places: `tools/story/emit_engine.py`

`validate` reads the values from the schema file's `places` part (`ctx.vocab`, as it reads the commands and pages since card V2SC's
Claude part), checks each place's `face` and `walk`, and checks a wanderer's zone against the map exports (an error when the map is
installed, a warning when not yet, as the things' spots are checked) and against the pack's encounters. The emitter already copies a
place entry's keys through, so nothing else changes; a place without them compiles to the same bytes (the P and S byte gates pass).

```diff
--- a/tools/story/emit_engine.py
+++ b/tools/story/emit_engine.py
@@ -2511,13 +2511,31 @@
         if not re.match(r'^[a-z0-9-]+$', name):
             E.append(f"scenes: \"{name}\" is not an id")
         script(s, f"scenes.{name}")
+    # a place's `face` and `walk` (design behaviour-pieces D5, D6, D9; card V2PE): the values and keys of the schema file's `places`
+    # (Solarus's NPC subtype, Tuxemon's char_wander); a wanderer's zone is a zone of its place's map, and not one an encounter reads
+    faces, walk_keys = (ctx.vocab.get("places") or {}).get("face") or [], (ctx.vocab.get("places") or {}).get("walk") or []
     for i, p in enumerate(pack["places"]):
         P = f"places[{i}]"
-        if set(p) - {"who", "when", "at", "facing", "pose"} or "who" not in p or "at" not in p:
-            E.append(f"{P}: a place is who, when, at, facing, pose")
+        if set(p) - {"who", "when", "at", "facing", "pose", "face", "walk"} or "who" not in p or "at" not in p:
+            E.append(f"{P}: a place is who, when, at, facing, pose, face, walk")
         who(p.get("who"), P + ".who", hero_ok=False)
         cond(p.get("when"), P + ".when")
         place(p.get("at"), P + ".at", null_ok=True)
+        if "face" in p and p["face"] not in faces:
+            E.append(f"{P}.face: \"{p['face']}\" is not one of the schema file's places.face ({', '.join(faces)})")
+        if "walk" in p:
+            w = p["walk"]
+            if not isinstance(w, dict) or set(w) - set(walk_keys) or not isinstance(w.get("wander"), str) or not w["wander"]:
+                E.append(f"{P}.walk: a walk is {{\"wander\": \"<zone>\"}} (the schema file's places.walk: {', '.join(walk_keys)})")
+            elif isinstance(p.get("at"), str) and "#" in p["at"]:
+                mid, zone = p["at"].split("#")[0], w["wander"]
+                m = ctx.maps.get(mid)
+                if m is None:
+                    W.append(f"{P}.walk: {p['at']}: the map {mid} is not exported yet (its zone \"{zone}\" is not checked)")
+                elif zone not in m["zones"]:
+                    (E if m.get("installed") else W).append(f"{P}.walk: no zone \"{zone}\" in {m['source']}")
+                if any(e.get("map") == mid and e.get("zone") == zone for e in pack["encounters"]):
+                    E.append(f"{P}.walk: the zone \"{zone}\" of {mid} is read by an encounter: a wanderer needs a zone of its own")
     for pid, lst in pack["talks"].items():
         who(pid, f"talks.{pid}", hero_ok=False)
         for i, t in enumerate(lst):
```

## 2. The repair: `tools/story/tests/test_schema.py`

```diff
--- a/tools/story/tests/test_schema.py
+++ b/tools/story/tests/test_schema.py
@@ -24,7 +24,8 @@
     def test_the_five_parts(self):
         d = load(SCHEMA)
         self.assertEqual(d["schema"], 1)
-        self.assertEqual([k for k in d if k not in ("schema", "note")], ["commands", "conditions", "triggers", "objects", "pages"])
+        self.assertEqual([k for k in d if k not in ("schema", "note")], ["commands", "conditions", "triggers", "objects", "pages",
+                                                                          "places", "cast"])
         self.assertEqual(len(d["commands"]), 24)
         for verb, f in d["commands"].items():
             self.assertEqual(set(f), {"needs", "may"}, verb)
@@ -37,6 +38,9 @@
         self.assertEqual(d["pages"], ["shop", "book", "loot"])
         self.assertEqual(d["triggers"], ["enter", "wear", "win", "level", "hurt"])
         self.assertIn("hurt", d["conditions"])
+        # card V2PE step 947 (design behaviour-pieces D9): a place's face and walk, the cast's wander
+        self.assertEqual(d["places"], {"face": ["hero", "keep"], "walk": ["wander"]})
+        self.assertEqual(d["cast"], {"wander": ["pause_ms"]})
 
     def test_load_schema(self):
         d, where = EE.load_schema()
```

## 3. The compiler's test: `tools/story/tests/test_emit_engine.py`

Adds a zone "green" to Brindlemere in a copy of the test's context (the Prologue has no free zone there; "wheat" is the rats'):

```diff
--- a/tools/story/tests/test_emit_engine.py
+++ b/tools/story/tests/test_emit_engine.py
@@ -127,6 +127,27 @@
             errs, _ = EE.validate(p, ctx, self.items)
             self.assertTrue(any(want in e for e in errs), f"{want}: {errs}")
 
+    def test_a_place_face_and_walk(self):
+        """behaviour-pieces D9 (card V2PE): a place may say face (hero, keep) and walk {wander: <zone>}; the zone is one of its
+        map's, and not one an encounter reads (Brindlemere's wheat is the rats'); anything else is an error naming the place."""
+        ctx = self.ctx()
+        ctx.maps = copy.deepcopy(ctx.maps)
+        ctx.maps["brindlemere"]["zones"] = set(ctx.maps["brindlemere"]["zones"]) | {"green"}
+        i = next(k for k, p in enumerate(self.pack["places"]) if (p.get("at") or "").startswith("brindlemere#"))
+        for change, want in (({"face": "keep"}, None), ({"face": "hero", "walk": {"wander": "green"}}, None),
+                             ({"face": "sideways"}, f'places[{i}].face: "sideways" is not one of'),
+                             ({"walk": "green"}, f"places[{i}].walk: a walk is"),
+                             ({"walk": {"wander": "green", "speed": 2}}, f"places[{i}].walk: a walk is"),
+                             ({"walk": {"wander": "nowhere"}}, f'places[{i}].walk: no zone "nowhere"'),
+                             ({"walk": {"wander": "wheat"}}, f'places[{i}].walk: the zone "wheat" of brindlemere is read by an encounter')):
+            p = copy.deepcopy(self.pack)
+            p["places"][i].update(change)
+            errs, _ = EE.validate(p, ctx, self.items)
+            if want is None:
+                self.assertEqual(errs, [], change)
+            else:
+                self.assertTrue(any(want in e for e in errs), f"{change}: {errs}")
+
     def test_spots_come_from_the_map_exports(self):
         for th in self.pack["things"]:
             mid, spot = th["at"].split("#")
```

## 4. The suite test `lift.wander`: `tests/lift.mjs` and `tests/v2-status.json`

Design D10: a scratch copy of the sample game, never a change to it (R5 gives the keeper `face: "keep"`, not a walk). The zone "nook" is
the hall's floor west of the desk (x 1-5, y 5-6, the keeper's spot 4,5 inside it); the pause is 1.2-2 s so the test can catch her
between steps. It reads her cell through `window.__game.where` (step 946), and it says WAIT while the engine has no `systems/people.js`.

```diff
--- a/tests/lift.mjs
+++ b/tests/lift.mjs
@@ -31,6 +31,10 @@
 //                         boot with window.__game.warnings empty and no schema line on the console; a faulty pack served over
 //                         CinderKing's is reported ('warn') or stops the load ('error'), naming its file and path.
 //                         Both wait while the engine has no core/schema-check.js (card V2SC).
+//   lift.wander           a wandering person (design docs/designs/behaviour-pieces/DESIGN.md D6, D7, D10; card V2PE): a scratch copy
+//                         of the sample game with a zone "nook" in the hall, `walk: {wander: nook}` on the keeper's place and cast.json
+//                         `wander`, built and played by keys: she moves within the zone; A on her talks; after the talk she is not sent
+//                         home; leaving the hall and coming back puts her on her spot. Waits while the engine has no systems/people.js.
 //
 // The allow-list of the boundary check, tests/boundary-allow.txt: one line each, `word, file, reason` (file from the repository root);
 // empty lines and lines starting with # are skipped. A line that matches nothing fails the check.
@@ -544,4 +548,69 @@
       return `both games boot with no warning; a faulty pack stops the load ('${MODE}'): ${named[0].slice(0, 160)}`;
     } finally { await s.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
   }, { browser: false, timeout: 300000 });
+
+  // ---- a wandering person (design docs/designs/behaviour-pieces/DESIGN.md D6, D7, D10; card V2PE) -----------------------------------
+  // Solarus's testing quest (solarus.md:496-505): the proof is a scratch game folder made here, not a change to the sample game.
+  suite.test('lift.wander', 'a wanderer on a scratch copy of the sample game: moves within its zone, talks on A, is not sent home by the talk, and is back on its spot when the map is entered again (design behaviour-pieces, D10)', async () => {
+    if (!fs.existsSync(path.join(ctx.dir, 'systems', 'people.js'))) suite.wait(`until card V2PE lands: the engine (${path.relative(ROOT, ctx.dir) || '.'}) has no systems/people.js`);
+    const NOOK = { x0: 1, y0: 5, x1: 5, y1: 6 }, PAUSE = [1200, 2000];   // the hall's floor west of the keeper's desk; a pause long enough to read her spot
+    const inNook = (c) => !!c && c.x >= NOOK.x0 && c.x <= NOOK.x1 && c.y >= NOOK.y0 && c.y <= NOOK.y1;
+    const src = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-wander-src-')), out = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-wander-'));
+    fs.cpSync(SAMPLE, src, { recursive: true });
+    const rd = (p) => JSON.parse(fs.readFileSync(path.join(src, p), 'utf8')), wr = (p, j) => fs.writeFileSync(path.join(src, p), JSON.stringify(j, null, 1));
+    const G0 = rd('data/game.json'), packFile = G0.packs[0].file, castFile = G0.files.cast, hallId = G0.start.at.split('#')[0];
+    const pack = rd(packFile), cast = rd(castFile), hall = rd(`data/maps/${hallId}.tmj`);
+    const keeper = pack.places[0].who, spotName = pack.places[0].at.split('#')[1];
+    pack.places[0].walk = { wander: 'nook' }; wr(packFile, pack);
+    cast.wander = { pause_ms: PAUSE }; wr(castFile, cast);
+    const layer = hall.layers.find((l) => l.type === 'objectgroup');
+    layer.objects.push({ id: 900, name: 'nook', type: 'zone', x: NOOK.x0 * 16, y: NOOK.y0 * 16, width: (NOOK.x1 - NOOK.x0 + 1) * 16, height: (NOOK.y1 - NOOK.y0 + 1) * 16, rotation: 0, visible: true });
+    wr(`data/maps/${hallId}.tmj`, hall);
+    const chk = spawnSync(process.execPath, [CHECKER, '--content', src], { encoding: 'utf8' });
+    if (chk.status !== 0) throw new Error('the scratch game does not pass the data checker: ' + (chk.stdout || '').split('\n').filter((l) => l.startsWith('FAIL')).join(' | '));
+    execFileSync(process.execPath, [BUILD, '--content', src, '--out', out], { stdio: 'pipe' });
+    const D = loadV2(out), spot = resolve(D, `${hallId}#${spotName}`);
+    const s = await Session.start(out, { v2: true, page: 'index-bundle.html', data: D });
+    try {
+      const t = s.t, need = (c, m) => { if (!c) throw new Error(m); };
+      const where = () => t.ev(`window.__game.where(${JSON.stringify(keeper)})`);
+      const facedCell = async () => { const p = await pos(t), f = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.facing]; return { x: p.x + f[0], y: p.y + f[1] }; };
+      await t.open();
+      need(await t.ev('T.onTitle()'), 'no title page'); await t.START(400);
+      await readTalk(t, { max: 8 }); need(await t.ev('T.until(() => !!window.__game.player && window.__game.idle, 6000)'), 'the game never became idle');
+      // 1. she moves within the zone
+      const seen = [];
+      for (let i = 0; i < 60 && new Set(seen.map((c) => c.x + ',' + c.y)).size < 3; i++) { seen.push(await where()); await sleep(250); }
+      const out1 = seen.filter((c) => !inNook(c));
+      need(!out1.length, `she left the zone: ${JSON.stringify(out1[0])}`);
+      need(new Set(seen.map((c) => c.x + ',' + c.y)).size >= 3, `she stood on fewer than 3 cells in 15 s: ${JSON.stringify(seen.slice(-3))}`);
+      // 2. A on her talks (she does not step out of the cell the hero faces), off her spot so that 3 means something
+      let talked = null;
+      for (let tries = 0; tries < 12 && !talked; tries++) {
+        const c = await where(); if (c.x === spot.x && c.y === spot.y) { await sleep(500); continue; }
+        const f = await faceTo(t, D, c.x, c.y); if (!f.ok) { await sleep(300); continue; }
+        const fc = await facedCell(), now = await where();
+        if (fc.x !== now.x || fc.y !== now.y || (now.x === spot.x && now.y === spot.y)) continue;
+        await t.A(120); const pages = await readTalk(t);
+        if (pages.length) talked = { at: now, pages };
+      }
+      need(talked, 'A on her never gave a talk in 12 tries');
+      // 3. after the talk she is not sent home
+      const after = await where();
+      need(after.x === talked.at.x && after.y === talked.at.y, `after the talk she is at ${after.x},${after.y}, not where she was talked to (${talked.at.x},${talked.at.y}; her spot is ${spot.x},${spot.y})`);
+      // 4. out through the door and back: she is on her spot
+      const door = D.maps[hallId].doors[0];
+      const w = await walkTo(t, D, door.out.x, door.out.y); need(w.ok, w.why);
+      await t.arrow(door.y > door.out.y ? 'down' : 'up', 60);
+      need(await t.ev(`T.until(() => window.__game.player.map !== ${JSON.stringify(hallId)} && window.__game.idle, 5000)`), 'the hall door did not lead out');
+      const yard = (await pos(t)).map, back = D.maps[yard].doors.find((d) => d.to && d.to.startsWith(hallId + '#'));
+      const p0 = await pos(t), dir = back.y < p0.y ? 'up' : back.y > p0.y ? 'down' : back.x < p0.x ? 'left' : 'right';
+      await t.arrow(dir, 60);
+      need(await t.ev(`T.until(() => window.__game.player.map === ${JSON.stringify(hallId)} && window.__game.idle, 5000)`), 'the yard door did not lead back to the hall');
+      const home = await where();
+      need(home && home.x === spot.x && home.y === spot.y, `back in the hall she is at ${JSON.stringify(home)}, not on her spot ${spot.x},${spot.y}`);
+      const errs = s.newErrors(); if (errs.length) throw new Error('console errors on the page: ' + errs.slice(0, 3).join(' | '));
+      return `she stood on ${new Set(seen.map((c) => c.x + ',' + c.y)).size} cells of the nook; talked to at ${talked.at.x},${talked.at.y} (${talked.pages.length} pages) and left there; back on ${spot.x},${spot.y} after the yard`;
+    } finally { await s.close(); fs.rmSync(out, { recursive: true, force: true }); fs.rmSync(src, { recursive: true, force: true }); }
+  }, { browser: false, timeout: 300000 });
 }
```

```diff
--- a/tests/v2-status.json
+++ b/tests/v2-status.json
@@ -1381,6 +1381,12 @@
    "what": "both games boot with window.__game.warnings empty and no schema line on the console; a faulty pack is reported ('warn') or stops the load ('error'), naming its file and path (design schema-check, D3, D9)",
    "until": "card V2SC (R2, steps 929-934); it says WAIT itself until the engine has core/schema-check.js",
    "needs": []
+  },
+  "lift.wander": {
+   "status": "new",
+   "what": "a wanderer on a scratch copy of the sample game (a zone in the hall, walk on the keeper's place, cast.json wander): she moves within the zone, A on her talks, the talk does not send her home, and leaving and entering the hall puts her on her spot (design behaviour-pieces, D10)",
+   "until": "card V2PE (R4b, steps 940-948); it says WAIT itself until the engine has systems/people.js",
+   "needs": []
   }
  }
 }
```

## 5. Check

```
python3 -m unittest discover -s tools/story/tests                                   # all OK
node tests/run.mjs --v2 --game game-v2 --content cinderking --only lift.wander       # PASS
node tests/run.mjs --v2 --game game-v2 --content cinderking --only lift.compiler.gate
node tests/run.mjs --v2 --game game-v2 --content cinderking --only lift.sample.compile
node game-v2/test/data-check.mjs --content cinderking && node game-v2/test/data-check.mjs --content game-v2/test/sample-game
```

Then the whole suite as usual; commit the five files together ("R4b, Claude's part").
