# Step 954: core/arena.js: a draught costs a round, Run is a roll (none against a boss), and the end: won, lost or fled

Change `core/arena.js` only.

**Why:** the author's choices (design action-battle, decisions 3 and 10): B pauses the arena and opens Item and Run, never during a
foe's tell; a draught costs Rowan his next round, in which a committed strike still lands; Run is a chance roll as in today's
battle, and a boss allows none. The screen (a later card) opens the B menu and tells the arena what was picked through the keys.

**What to do:**

1.  Keys gain `drink` (the heal of a draught: a whole number, 0 or more, else it throws `bad drink: ...`) and `run` (true).
2.  **Rowan `still`:** count `left` down; at 0 he is `free`; nothing else in that step.
3.  When `free`, before A: if `keys.run` and the foe is not in its tell: against a boss push `{ kind: 'no_run' }` and nothing else;
    otherwise `a.dice.next() < a.flee` ends the fight (`a.over = 'fled'`, push `{ kind: 'over', result: 'fled' }`), else push
    `{ kind: 'run_fail' }` and he stands `still` for `ticks(round)`.
4.  Then, if `keys.drink` is given and the foe is not in its tell: he heals `min(drink, maxHp - hp)` (not below 0), stands `still`
    for `ticks(round)`, push `{ kind: 'drink', heal, hp }`.
5.  In `land`, after the hit: the foe at 0 HP is `dead` and `a.over = 'won'`; else Rowan at 0 HP is `a.over = 'lost'`; when
    over, push `{ kind: 'over', result }`.

Test: `node plans/v2-arena-core/tests/step-952.mjs && node plans/v2-arena-core/tests/step-953.mjs && node plans/v2-arena-core/tests/step-954.mjs`

Reference:

```diff
--- a/core/arena.js
+++ b/core/arena.js
@@ -115,6 +115,9 @@
     to.push = { dx: (to.x - from.x) / d, dy: (to.y - from.y) / d, left: PUSH };
     ev.push({ kind: 'hurt', who: p.by === 'hero' ? 'foe' : 'hero', dmg: p.dmg, crit: p.crit, hp: to.hp });
   }
+  if (a.foe.hp === 0) { a.foe.state = 'dead'; a.over = 'won'; }
+  else if (a.hero.hp === 0) a.over = 'lost';
+  if (a.over) ev.push({ kind: 'over', result: a.over });
 }
 
 function heroStep(a, keys, ev) {
@@ -124,6 +127,25 @@
     if (--h.left === 0) { h.state = 'free'; if (h.aim) roll(a, 'hero', ev); }
     return;
   }
+  if (h.state === 'still') {
+    if (--h.left === 0) h.state = 'free';
+    return;
+  }
+  if (keys.run && f.state !== 'tell') {
+    if (a.boss) { ev.push({ kind: 'no_run' }); return; }
+    if (a.dice.next() < a.flee) { a.over = 'fled'; ev.push({ kind: 'over', result: 'fled' }); return; }
+    ev.push({ kind: 'run_fail' });
+    h.state = 'still'; h.left = ticks(h.moves.round);
+    return;
+  }
+  if (keys.drink !== undefined && keys.drink !== null && f.state !== 'tell') {
+    if (!Number.isInteger(keys.drink) || keys.drink < 0) throw new Error('bad drink: ' + JSON.stringify(keys.drink));
+    const healed = Math.max(0, Math.min(keys.drink, h.maxHp - h.hp));
+    h.hp += healed;
+    h.state = 'still'; h.left = ticks(h.moves.round);
+    ev.push({ kind: 'drink', heal: healed, hp: h.hp });
+    return;
+  }
   if (keys.a && h.round === 0) {
     h.aim = f.state !== 'dead' && dist(h, f) <= h.moves.reach;
     h.state = 'swing'; h.left = ticks(h.moves.swing); h.round = ticks(h.moves.round);
```
