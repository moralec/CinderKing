# Step 948: test/data-check.mjs: a place's face and walk, the cast's wander, each fault naming the place

Change `test/data-check.mjs` only: one new block after "people the pack names must be in the cast".

**Why:** design behaviour-pieces D6 and D9 (approved 1 Dec): a game folder that gives a place a `face` or a `walk`, or the cast a
`wander`, is checked before it runs. The values come from `core/schema.json` (step 947). A wanderer's zone must be a zone of its place's
map, and not one an encounter reads (a wanderer must never walk the rats' field). When any place wanders, `cast.json` must give
`wander.pause_ms` (systems/people.js stops otherwise). Each failure names the place. This card's diff is made on the tree **after card
V2SC's step 934** (`--strict`, the loader's warnings); the line numbers below are those.

**What to do:**

After the line `for (const w of named) if (w !== HERO) check(!!cast.people[w], ...);` add a comment (step 948, design
behaviour-pieces D6, D9: the values and keys core/schema.json lists; a wanderer's zone is a zone of its place's map, not one an
encounter reads; cast.json `wander.pause_ms` when any place wanders; each failure names the place), then:
1.  `PLACE_FIELDS = SCHEMA.places` (or `{}`), `CAST_FIELDS = SCHEMA.cast` (or `{}`), `FACES = PLACE_FIELDS.face`, `WALK_KEYS =
    PLACE_FIELDS.walk` (each `[]` when not a list), and `wanderers = []`.
2.  For each entry `p` (index `i`) of `content.pack.places`, its name is `` `places.${i} (${p.who} at ${p.at})` ``:
    -   a `face` that is not in `FACES` fails: `<name>: face "<face>" is not one of hero, keep (core/schema.json places.face)`;
    -   with a `walk`: push the name on `wanderers`; a walk that is not an object holding a non-empty string `wander` and only keys of
        `WALK_KEYS` fails (`<name>: walk is ..., must be {"wander": "<zone>"} ...`) and the entry's checks end there;
    -   with `at` null: nothing more; a map not in `content.maps`: a gap note (a later chapter), nothing more;
    -   a zone that is not in `content.maps[map].zones` fails: `<name>: walk.wander "<zone>" is not a zone of the map <map>`;
    -   a zone an encounter of `content.pack.encounters` reads on that map fails: `<name>: walk.wander "<zone>" is a zone the
        encounters read on <map>: a wanderer needs a zone of its own`.
    Each with the row `ROW.pack`.
3.  When `cast.wander` is given or `wanderers` is not empty: it must be an object with only keys of `CAST_FIELDS.wander` and
    `pause_ms` two whole numbers, not negative, min <= max; else it fails with the row `ROW.cast`:
    `cast.json wander is <json>, must be {"pause_ms": [min, max]} (whole ms, min <= max)`, followed, when places wander, by
    `: <their names> wander(s)`.

**Not changed:** every other check; the output of a game folder with no `face`, `walk` or `wander` (both games today).

Test: `node plans/v2-people/tests/step-940.mjs && node plans/v2-people/tests/step-941.mjs && node plans/v2-people/tests/step-942.mjs && node plans/v2-people/tests/step-943.mjs && node plans/v2-people/tests/step-944.mjs && node plans/v2-people/tests/step-945.mjs && node plans/v2-people/tests/step-946.mjs && node plans/v2-people/tests/step-947.mjs && node plans/v2-people/tests/step-948.mjs`

Reference:

```diff
--- a/test/data-check.mjs
+++ b/test/data-check.mjs
@@ -213,6 +213,33 @@
 JSON.stringify(content.pack.scenes).replace(/"(?:who|place|move|face)":"([a-z-]+)"/g, (_, w) => { named.add(w); return _; });
 for (const w of named) if (w !== HERO) check(!!cast.people[w], `pack names "${w}", not in the cast`);
 
+// a place's `face` and `walk`, and the cast's `wander` (step 948, design behaviour-pieces D6, D9): the values and keys core/schema.json
+// lists (`places`, `cast`); a wanderer's zone is a zone of its place's map, and not one an encounter reads; cast.json `wander.pause_ms`
+// ([min, max], whole ms) when any place wanders. Each failure names the place.
+const PLACE_FIELDS = isObj(SCHEMA.places) ? SCHEMA.places : {}, CAST_FIELDS = isObj(SCHEMA.cast) ? SCHEMA.cast : {};
+const FACES = Array.isArray(PLACE_FIELDS.face) ? PLACE_FIELDS.face : [], WALK_KEYS = Array.isArray(PLACE_FIELDS.walk) ? PLACE_FIELDS.walk : [];
+const wanderers = [];
+(content.pack.places || []).forEach((p, i) => {
+  const name = `places.${i} (${p.who} at ${p.at})`;
+  if (p.face !== undefined) check(FACES.includes(p.face), `${name}: face ${JSON.stringify(p.face)} is not one of ${FACES.join(', ')} (core/schema.json places.face)`, ROW.pack);
+  if (p.walk === undefined) return;
+  wanderers.push(name);
+  if (!check(isObj(p.walk) && isStr(p.walk.wander) && Object.keys(p.walk).every((k) => WALK_KEYS.includes(k)),
+    `${name}: walk is ${JSON.stringify(p.walk)}, must be {"wander": "<zone>"} (core/schema.json places.walk: ${WALK_KEYS.join(', ')})`, ROW.pack)) return;
+  if (!isStr(p.at)) return;   // on no map while this entry holds: nowhere to wander
+  const map = p.at.split('#')[0], zone = p.walk.wander;
+  if (!content.maps[map]) { notes.push(`${name}: map "${map}" is not in game.json (a later chapter): its wander zone is not checked`); return; }
+  check(Array.isArray(content.maps[map].zones[zone]), `${name}: walk.wander "${zone}" is not a zone of the map ${map}`, ROW.pack);
+  check(!(content.pack.encounters || []).some((e) => e.map === map && e.zone === zone),
+    `${name}: walk.wander "${zone}" is a zone the encounters read on ${map}: a wanderer needs a zone of its own`, ROW.pack);
+});
+if (cast.wander !== undefined || wanderers.length > 0) {
+  const w = cast.wander, pm = isObj(w) ? w.pause_ms : undefined, keys = Array.isArray(CAST_FIELDS.wander) ? CAST_FIELDS.wander : [];
+  check(isObj(w) && Object.keys(w).every((k) => keys.includes(k)) && Array.isArray(pm) && pm.length === 2
+    && pm.every((n) => Number.isInteger(n) && n >= 0) && pm[0] <= pm[1],
+    `cast.json wander is ${JSON.stringify(w)}, must be {"pause_ms": [min, max]} (whole ms, min <= max)` + (wanderers.length ? `: ${wanderers.join(', ')} wander${wanderers.length > 1 ? '' : 's'}` : ''), ROW.cast);
+}
+
 // gaps the Prologue still has (reported, not failed)
 const s = JSON.stringify(content.pack);
 for (const m of new Set([...s.matchAll(/"sprite":"([a-z]+):([a-z-]+)"/g)].map((x) => x[1] + '/' + x[2])))
```
