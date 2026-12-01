# Step 936: core/tiled.js: a door's, an exit's and a block's until and shut, and an exit's to

Change `core/tiled.js` only: one import at the top, the comment above `parseMap`, and the `door`, `exit` and `block` cases of
`parseMap`.

**Why:** a map object cannot hold a condition today. Everything that opens or shuts a way is in the story pack (`locks`, `gates`),
and an exit's destination is only there too, so a game with no story sheet cannot make a door that opens "only after X", or an exit
at all. Design `docs/designs/door-conditions/DESIGN.md` D1 (approved 1 Dec) puts three properties on the Tiled object, after
Solarus's door (`opening_condition`, `cannot_open_dialog`) and teletransporter (`destination_map`, `destination`) and Tuxemon's
conditions on map objects: `until` (the way is open while it is true; conditions joined by commas must all hold), `shut` (the id of
a line in `data/texts.json` key `shut`) and, on an exit, `to`. This step only reads them; step 937 uses them.

**What to do:**

1.  At the top, after the file's first comment: `import { parse as parseCond } from './cond.js';`.
2.  Add to the comment above `parseMap`: a door, an exit or a block also gets `until` (a list of conditions) and `shut` (a line id),
    and an exit `to` (a place "map#name"), each only when the map gives it, so a map without them parses as before; step 936, design
    door-conditions D1.
3.  In `parseMap`, before the loop over the object groups, two helpers with a comment (what they copy, as in the diff):
    -   `way(type, name, p)` returns an object holding `until` and `shut` only when `p` has them (`{}` when it has neither).
        `until`, when `p.until` is given: `String(p.until)` split on `,`, each part trimmed, empty parts dropped; no part left is
        `fail(`${type} "${name}" has an empty until`)`; each part is checked with `parseCond`, and one it throws on is
        `fail(`${type} "${name}" has until "${p.until}": unknown condition "${c}"`)`. `shut`, when given: a value that is not a
        string, or is only spaces, is `fail(`${type} "${name}" has shut ${JSON.stringify(p.shut)}, not a line id`)`; else the
        trimmed string.
    -   `propsOf(obj)`: the object's properties as `{name: value}` (as the door case already builds them).
4.  `door`: the stored object gets `...way(type, name, p)` after `dir`.
5.  `exit`: `const p = propsOf(obj);` and `exits[name] = { cells, ...(p.to !== undefined ? { to: p.to } : {}), ...way(type, name, p) }`.
6.  `block`: `blocks[name] = { cells, ...way(type, name, propsOf(obj)) }`.

**Not changed:** every other check and error of `parseMap` (`fail` names the map, so the new errors do too); zones, spots, counters;
`kindAt`, `doorAt`, `exitAt`, `counterAt`, `zonesAt`, `placeOf`. A map with none of the new properties parses to exactly the same
objects as before, with no new key (card V2WA's landed step 520 compares a door's object whole).

Test: `node plans/v2-door-until/tests/step-936.mjs`

Reference:

```diff
--- a/core/tiled.js
+++ b/core/tiled.js
@@ -1,9 +1,14 @@
 /** core/tiled.js – read a Tiled map file into the engine's map object. */
 
+import { parse as parseCond } from './cond.js';
+
 /**
  * Parse a Tiled JSON map into a GameMap.
  * @param {object} tmj – parsed .tmj JSON.
  * @returns {{id:string,name:string,w:number,h:number,tile:number,ground:string,over:string|null,walk:Uint8Array,doors:object,exits:object,blocks:object,zones:object,spots:object,counters:Array<{x:number,y:number}>}}
+ * A door, an exit or a block also gets `until` (a list of conditions) and `shut` (a line id), and an exit `to` (a place "map#name"),
+ * each only when the map gives it, so a map without them parses as before. Step 936, design door-conditions D1: the way is open while
+ * every condition of `until` holds.
  */
 export function parseMap(tmj) {
   // Every error names the map (card 520), so a broken export is found without opening the file.
@@ -51,6 +56,27 @@
   const spots = {};
   const counters = []; // solid cells a person is talked to across (A2 amendment, 27 Nov)
 
+  // A way's own condition and line (step 936, design door-conditions D1, after Solarus's door `opening_condition` and
+  // `cannot_open_dialog`): `until` is open while true, conditions joined by commas must all hold; `shut` names a line of
+  // data/texts.json `shut`. Each condition is checked here, so a misspelt one stops the load naming the map and the object.
+  const way = (type, name, p) => {
+    const out = {};
+    if (p.until !== undefined) {
+      const until = String(p.until).split(',').map((c) => c.trim()).filter((c) => c !== '');
+      if (until.length === 0) fail(`${type} "${name}" has an empty until`);
+      for (const c of until) {
+        try { parseCond(c); } catch (e) { fail(`${type} "${name}" has until "${p.until}": unknown condition "${c}"`); }
+      }
+      out.until = until;
+    }
+    if (p.shut !== undefined) {
+      if (typeof p.shut !== 'string' || p.shut.trim() === '') fail(`${type} "${name}" has shut ${JSON.stringify(p.shut)}, not a line id`);
+      out.shut = p.shut.trim();
+    }
+    return out;
+  };
+  const propsOf = (obj) => Object.fromEntries((obj.properties || []).map((q) => [q.name, q.value]));
+
   for (const og of objectGroups) {
     for (const obj of og.objects) {
       const type = obj.type;
@@ -83,17 +109,18 @@
           const dir = p.dir !== undefined ? p.dir : null;
           if (dir !== null && !DIRS.includes(dir)) fail(`door "${name}" has dir "${dir}", not up, down, left or right`);
           const to = p.to ?? null;
-          doors[name] = { x: cx, y: cy, out: { x: outX, y: outY }, to, dir };
+          doors[name] = { x: cx, y: cy, out: { x: outX, y: outY }, to, dir, ...way(type, name, p) };
           break;
         }
         case 'exit': {
           const cells = rectCells(cx, cy, obj.width, obj.height, tile);
-          exits[name] = { cells };
+          const p = propsOf(obj);
+          exits[name] = { cells, ...(p.to !== undefined ? { to: p.to } : {}), ...way(type, name, p) };
           break;
         }
         case 'block': {
           const cells = rectCells(cx, cy, obj.width, obj.height, tile);
-          blocks[name] = { cells };
+          blocks[name] = { cells, ...way(type, name, propsOf(obj)) };
           break;
         }
         case 'zone': {
```
