# Step 957: test/data-check.mjs: the arena's pictures

Change `test/data-check.mjs` only.

**Why:** step 956 checks each number; what it cannot see is the pictures. A frame list may name a frame the sheet does not have,
an arena picture may be missing, and two start spots may be far enough apart for the loader (twice the longest reach) but not for
rule 11 of the design (the hero must not reach a foe that is still entering: farther than twice the longest reach plus the hero's
speed times the longest `enter`). And the author needs the list of foes still without frames (they show their still portrait,
bobbing) and of backdrops without an arena picture (they use `arenas.default`).

**What to do:** add a section `the arena` after `the foes`. It returns at once when the game has none of the arena's fields
(`game.battle` is not `"arena"` and battle.json has no `arena` or `moves` and backdrops.json no `arenas`). Otherwise:

1.  The foes the pack can meet: every encounter's `foes`, and every `"battle":"<id>"` in the pack (as `the foes` finds them). Each
    with no frames (neither `moves.<id>.frames` nor `moves.default.frames`) is a `notes` line:
    `foe "<id>" has no frames (battle.json moves.<id>.frames): its still portrait bobs`.
2.  Each moves entry with `frames`: its sheet must exist (a failure in the Pictures row); its size, read from the PNG (bytes 16 to
    23, as the books section does), must be whole frames of `size`; and each number in `walk`, `tell` and `hurt` must be below the
    sheet's frame count (columns times rows). Each failure names `moves.<id>.frames...`.
3.  Each encounter's `backdrop` with no `arenas.<backdrop>` is a `notes` line:
    `backdrop "<name>" has no arena picture (backdrops.json arenas.<name>): it uses arenas.default`.
4.  Every arena picture (`arenas.<k>.picture`, `arenas.bosses.<id>.picture`) must exist (Pictures row), the failure naming it.
5.  Rule 11, when both `arena` and `moves` are there: the start spots' distance must be more than `2 * reach + hero.speed * enter`,
    with `reach` the longest of the hero's and every moves entry's, `enter` the longest of every moves entry's. The failure names
    `battle.json arena.room` and the numbers.
6.  Print `arena checked: <n> foes, <n> arena pictures`.

**Not changed:** every other section; the exit code rule (any failure exits 1, gap lines do not).

Test: `node plans/v2-arena-data/tests/step-956.mjs && node plans/v2-arena-data/tests/step-957.mjs`

Reference:

```diff
--- a/test/data-check.mjs
+++ b/test/data-check.mjs
@@ -408,6 +408,46 @@
     check(!!content.battle.portraits.monsters[id], `battle foe "${id}" has no portrait`); return _; });
 });
 
+// the arena (design action-battle, step 957), when the game has its fields: core/content.js has checked each number; here the
+// pictures. Listed, not failed: a foe with no frames (its still portrait bobs) and a backdrop with no arena picture (arenas.default).
+// Failed: a frame number outside its sheet (the sheet's frames from the PNG's size), a picture that is missing, and start spots so
+// close that the hero could reach a foe that is still entering (rule 11: farther than twice the longest reach plus the hero's
+// speed times the longest enter).
+await section('the arena', async () => {
+  const B = content.battle, A = B.arena, M = B.moves, AR = content.backdrops.arenas;
+  if (content.game.battle !== 'arena' && A === undefined && M === undefined && AR === undefined) return;
+  const png = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
+  const meet = new Set();
+  for (const enc of content.pack.encounters) for (const id of enc.foes) meet.add(id);
+  JSON.stringify(content.pack).replace(/"battle":"([a-z-]+)"/g, (_, id) => { meet.add(id); return _; });
+  const moves = M || {}, frames = (id) => (moves[id] && moves[id].frames) || (moves.default && moves.default.frames);
+  for (const id of [...meet].sort()) if (!frames(id)) notes.push(`foe "${id}" has no frames (battle.json moves.${id}.frames): its still portrait bobs`);
+  for (const [id, m] of Object.entries(moves)) {
+    if (id === 'note' || !m || !m.frames) continue;
+    const F = m.frames, at = `moves.${id}.frames`;
+    if (!check(exists(F.sheet), `${at}.sheet: ${F.sheet} missing`, P)) continue;
+    const [w, h] = png(path.join(inContent(F.sheet) ? CONTENT : ENGINE, F.sheet));
+    if (!check(w % F.size[0] === 0 && h % F.size[1] === 0, `${at}: ${F.sheet} is ${w} x ${h}, not whole frames of ${F.size[0]} x ${F.size[1]}`)) continue;
+    const count = (w / F.size[0]) * (h / F.size[1]);
+    for (const k of ['walk', 'tell', 'hurt']) for (const n of F[k] || []) check(n < count, `${at}.${k}: frame ${n} is outside ${F.sheet} (${count} frames of ${F.size[0]} x ${F.size[1]})`);
+  }
+  const used = new Set(content.pack.encounters.map((e) => e.backdrop).filter((b) => typeof b === 'string'));
+  const arenas = AR || {};
+  for (const b of [...used].sort()) if (!arenas[b]) notes.push(`backdrop "${b}" has no arena picture (backdrops.json arenas.${b}): it uses arenas.default`);
+  for (const [k, v] of Object.entries(arenas)) {
+    if (k === 'note') continue;
+    if (k === 'bosses') { for (const [id, x] of Object.entries(v || {})) check(exists(x.picture), `arenas.bosses.${id}.picture: ${x.picture} missing`, P); continue; }
+    check(exists(v.picture), `arenas.${k}.picture: ${v.picture} missing`, P);
+  }
+  if (A && M) {
+    const all = Object.entries(M).filter(([id]) => id !== 'note').map(([, m]) => m);
+    const reach = Math.max(A.hero.reach, ...all.map((m) => m.reach).filter(isNum)), enter = Math.max(...all.map((m) => m.enter).filter(isNum));
+    const [hx, hy] = A.room.hero, [fx, fy] = A.room.foe, apart = Math.sqrt((fx - hx) ** 2 + (fy - hy) ** 2), need = 2 * reach + A.hero.speed * enter;
+    check(apart > need, `battle.json arena.room: the start spots are ${Math.round(apart)} px apart; the hero could reach a foe still entering (rule 11: more than 2 x ${reach} + ${A.hero.speed} x ${enter} = ${Math.round(need)} px)`);
+  }
+  console.log(`arena checked: ${meet.size} foes, ${Object.keys(arenas).filter((k) => k !== 'note').length} arena pictures`);
+});
+
 // every shop opens (core/shop-rules.js wares), and no price it shows is under 1 gp or a fraction (the author, 27 Nov: a shop never
 // shows a price under 1 gp). Reported, not failed, until card V2SP (shop packs) prices them: it changes shop-rules, not this data.
 await section('the shop prices', async () => {
```
