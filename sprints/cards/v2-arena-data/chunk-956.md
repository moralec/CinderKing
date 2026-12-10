# Step 956: core/content.js: the arena's fields are checked

Change `core/content.js` only.

**Why:** the arena (card V2AC, `core/arena.js`) takes its numbers from the game's data: battle.json `arena` and `moves`,
backdrops.json `arenas`, and game.json `battle` to choose the arena over the menu battle. A wrong number there must stop the game
at load with the field named, as every other file's checks do, not fail in the middle of a fight. Nothing reads these fields yet
(card V2AS does); this step only checks them. The design's table (docs/designs/action-battle/design_draft.md, "Data"):

| Where | Field | Rule |
|---|---|---|
| game.json | `battle` | absent, `"menu"` or `"arena"` |
| battle.json | `arena.round` | seconds, 1.2 to 1.5 |
| battle.json | `arena.flee` | absent, or 0 to 1 |
| battle.json | `arena.room` | `{w, h, wall}` pixels, each at least 1; `hero` and `foe` start spots `[x, y]`, not inside the wall |
| battle.json | `arena.hero` | `{speed, reach, swing}`: speed more than 0 px/s, reach at least 24 px, swing more than 0 s |
| battle.json | `moves.default` | every field: speed 0 or more, reach at least 24, enter, tell, recover, bold more than 0 s |
| battle.json | `moves.<monster id>` | any of those fields, same rules (it goes over `default`); optional `frames` |
| battle.json | `moves.<id>.frames` | `{sheet, size [w, h], walk [..], tell [..], hurt [..]}`: a path, whole pixels, lists of frame numbers |
| battle.json | both | the start spots farther apart than twice the longest reach (the hero's and every moves entry's) |
| backdrops.json | `arenas.default`, `arenas.<biome>`, `arenas.bosses.<id>` | each `{picture}`, a path |

**What to do:**

1.  Add `_checkArena(game, battle, battlePath, backdrops, backdropsPath)` above `FIRST_TRUE`, with the constant
    `ARENA_MIN_REACH = 24` (comment: rule 10, a hero pushed 8 px stays in reach). It checks every row of the table whenever the
    field is there. When game.json says `"battle": "arena"`, `arena`, `moves`, `moves.default`, `arenas` and `arenas.default` are
    required too. A `note` key is skipped in `moves` and `arenas`.
2.  Each failure is a `ContentError(message, file, field)` whose `field` is the dotted path (`arena.round`, `arena.room.hero`,
    `moves.wolf.reach`, `moves.rat.frames.walk`, `arenas.bosses.ogre.picture`; `battle` for game.json; `arena.room` for spots too
    close) and whose message starts with the file and contains the field.
3.  Call it in `loadContent` as step 4a, right after the version checks and before the schema check.
4.  `content.game`, `content.battle` and `content.backdrops` stay the files as read: no defaults are filled in here.

**Not changed:** the menu battle, anything drawn, `core/arena.js`, the data files themselves.

Test: `node plans/v2-arena-data/tests/step-956.mjs`

Reference:

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -78,6 +78,9 @@
     _checkVersion(packs[i], game.packs[i].file, 'pack');
   }
 
+  // 4a. The arena's fields (design action-battle, step 956): game.json battle, battle.json arena and moves, backdrops.json arenas
+  _checkArena(game, got.battle, f.battle, got.backdrops, f.backdrops);
+
   // 4b. The schema check (step 931): each pack before the merge, so a warning names its pack file
   let warnings = null;
   if (opts && opts.schema) {
@@ -126,6 +129,105 @@
   return content;
 }
 
+// The arena's numbers (design action-battle, "Data"): checked whenever they are there, required when game.json says
+// "battle": "arena". Each failure is a ContentError naming the field. Lengths are pixels, times seconds, speeds pixels a second.
+const ARENA_MIN_REACH = 24;   // the smallest reach: a hero pushed 8 px by a blow stays in reach of the foe that struck him (rule 10)
+
+function _checkArena(game, battle, battlePath, backdrops, backdropsPath) {
+  const mode = game.battle === undefined ? 'menu' : game.battle;
+  if (mode !== 'menu' && mode !== 'arena') {
+    throw ContentError(`${GAME}: battle is ${JSON.stringify(game.battle)}, must be "menu" or "arena"`, GAME, 'battle');
+  }
+  const need = mode === 'arena';
+  const bad = (file, field, v, what) => ContentError(`${file}: ${field} is ${JSON.stringify(v)}, ${what}`, file, field);
+  const obj = (v, file, field) => {
+    if (!v || typeof v !== 'object' || Array.isArray(v)) throw bad(file, field, v, 'must be an object');
+    return v;
+  };
+  const num = (v, file, field, lo, hi, what) => {
+    if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw bad(file, field, v, what);
+    return v;
+  };
+  const B = battle || {};
+
+  // battle.json arena: the round, the chance to run, the room and the hero's moves
+  if (B.arena === undefined) {
+    if (need) throw ContentError(`${battlePath}: arena is missing (game.json says "battle": "arena")`, battlePath, 'arena');
+  } else {
+    const A = obj(B.arena, battlePath, 'arena');
+    num(A.round, battlePath, 'arena.round', 1.2, 1.5, 'must be a number of seconds from 1.2 to 1.5');
+    if (A.flee !== undefined) num(A.flee, battlePath, 'arena.flee', 0, 1, 'must be a number from 0 to 1');
+    const R = obj(A.room, battlePath, 'arena.room');
+    for (const k of ['w', 'h', 'wall']) num(R[k], battlePath, 'arena.room.' + k, 1, Infinity, 'must be a number of pixels, at least 1');
+    for (const k of ['hero', 'foe']) {
+      const p = R[k], field = 'arena.room.' + k;
+      if (!Array.isArray(p) || p.length !== 2 || !p.every((n) => typeof n === 'number' && Number.isFinite(n))) throw bad(battlePath, field, p, 'must be [x, y] in pixels');
+      if (p[0] < R.wall || p[0] > R.w - R.wall || p[1] < R.wall || p[1] > R.h - R.wall) throw bad(battlePath, field, p, 'is inside a wall');
+    }
+    const H = obj(A.hero, battlePath, 'arena.hero');
+    num(H.speed, battlePath, 'arena.hero.speed', Number.MIN_VALUE, Infinity, 'must be a number of pixels a second, more than 0');
+    num(H.reach, battlePath, 'arena.hero.reach', ARENA_MIN_REACH, Infinity, `must be a number of pixels, at least ${ARENA_MIN_REACH}`);
+    num(H.swing, battlePath, 'arena.hero.swing', Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
+  }
+
+  // battle.json moves: default (all fields) and one entry per monster id (any fields, over default)
+  if (B.moves === undefined) {
+    if (need) throw ContentError(`${battlePath}: moves is missing (game.json says "battle": "arena")`, battlePath, 'moves');
+  } else {
+    const M = obj(B.moves, battlePath, 'moves');
+    if (M.default === undefined && need) throw ContentError(`${battlePath}: moves.default is missing (game.json says "battle": "arena")`, battlePath, 'moves.default');
+    for (const [id, m] of Object.entries(M)) {
+      if (id === 'note') continue;
+      const at = 'moves.' + id;
+      obj(m, battlePath, at);
+      const all = id === 'default';
+      const field = (k, lo, what) => {
+        if (m[k] === undefined) { if (all) throw ContentError(`${battlePath}: ${at}.${k} is missing`, battlePath, `${at}.${k}`); return; }
+        num(m[k], battlePath, `${at}.${k}`, lo, Infinity, what);
+      };
+      field('speed', 0, 'must be a number of pixels a second, 0 or more');
+      field('reach', ARENA_MIN_REACH, `must be a number of pixels, at least ${ARENA_MIN_REACH}`);
+      for (const k of ['enter', 'tell', 'recover', 'bold']) field(k, Number.MIN_VALUE, 'must be a number of seconds, more than 0');
+      if (m.frames !== undefined) {
+        const F = obj(m.frames, battlePath, at + '.frames');
+        if (typeof F.sheet !== 'string' || !F.sheet) throw bad(battlePath, at + '.frames.sheet', F.sheet, 'must be a picture path');
+        if (!Array.isArray(F.size) || F.size.length !== 2 || !F.size.every((n) => Number.isInteger(n) && n > 0)) throw bad(battlePath, at + '.frames.size', F.size, 'must be [w, h] in whole pixels');
+        for (const k of ['walk', 'tell', 'hurt']) {
+          const list = F[k];
+          if (!Array.isArray(list) || !list.length || !list.every((n) => Number.isInteger(n) && n >= 0)) throw bad(battlePath, `${at}.frames.${k}`, list, 'must be a list of frame numbers');
+        }
+      }
+    }
+  }
+
+  // the start spots: farther apart than twice the longest reach (the data check adds the enter time, rule 11)
+  if (B.arena !== undefined && B.moves !== undefined) {
+    const reaches = [B.arena.hero.reach, ...Object.entries(B.moves).filter(([id]) => id !== 'note').map(([, m]) => m.reach).filter((r) => r !== undefined)];
+    const longest = Math.max(...reaches), [hx, hy] = B.arena.room.hero, [fx, fy] = B.arena.room.foe;
+    if (Math.sqrt((fx - hx) * (fx - hx) + (fy - hy) * (fy - hy)) <= 2 * longest) {
+      throw ContentError(`${battlePath}: arena.room's start spots are ${Math.round(Math.sqrt((fx - hx) ** 2 + (fy - hy) ** 2))} px apart, not more than twice the longest reach (${2 * longest} px)`, battlePath, 'arena.room');
+    }
+  }
+
+  // backdrops.json arenas: default, one per biome, and bosses by monster id, each {picture}
+  const D = backdrops || {};
+  if (D.arenas === undefined) {
+    if (need) throw ContentError(`${backdropsPath}: arenas is missing (game.json says "battle": "arena")`, backdropsPath, 'arenas');
+    return;
+  }
+  const P = obj(D.arenas, backdropsPath, 'arenas');
+  if (P.default === undefined && need) throw ContentError(`${backdropsPath}: arenas.default is missing (game.json says "battle": "arena")`, backdropsPath, 'arenas.default');
+  const picture = (v, at) => {
+    obj(v, backdropsPath, at);
+    if (typeof v.picture !== 'string' || !v.picture) throw bad(backdropsPath, at + '.picture', v.picture, 'must be a picture path');
+  };
+  for (const [k, v] of Object.entries(P)) {
+    if (k === 'note') continue;
+    if (k === 'bosses') { for (const [id, b] of Object.entries(obj(v, backdropsPath, 'arenas.bosses'))) picture(b, 'arenas.bosses.' + id); continue; }
+    picture(v, 'arenas.' + k);
+  }
+}
+
 // The lists the engine reads first-true (core/story.js takes the first entry whose condition holds). In these, and in a person's
 // talks, a later pack's entries go AHEAD of the earlier packs' (step 927): the later chapter's entry wins while its condition holds,
 // and the earlier one's is the fallback. Every other list keeps pack order.
```
