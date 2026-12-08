# Step 976: systems/gains.js: show at a given spot and layer; systems/battle.js: a won arena fight's reward in the arena

Change `systems/gains.js` and `systems/battle.js` only.

**Why:** design action-battle, addendum D (approved 7 Dec), change 5: after a win, the gains float up over Rowan **in the arena**,
after the fanfare, not on the map after the fight.

**What to do:**

1.  `gains.show(list, opts)`: opts may be left out. `opts.at` {x, y}: the screen spot to show at instead of Rowan's place on the
    map; `opts.layer`: the layer (else `layouts.gains.layer`); `opts.stack === false`: not lifted over what still shows. Keep
    the spot and layer (`pin`) while what it showed is up: `anchor()` returns the pin when there; every draw of a number, speck
    or icon uses the pin's layer; `update()` drops the pin once no pop and no speck is left. A show without `opts.at` clears the
    pin. Document opts in the file's comment.
2.  `systems/battle.js` `arenaFight`: after `settle`, when the result is `'won'` and `engine.arena.reward` exists,
    `shown = await engine.arena.reward(end.gains)` (else false); then close as now; then, when shown and `engine.fx` and
    `engine.fx.isBlack()`, `await engine.fx.fade('in')`; then `finish(engine, result, shown ? null : end.gains)`.

**Not changed:** the menu battle, the gains' look and timing, every other file.

Test: `node plans/v2-arena-feel/tests/step-976.mjs`

Reference:

```diff
--- a/systems/gains.js
+++ b/systems/gains.js
@@ -10,7 +10,10 @@
 
 /**
  * createGains(engine) -> {show(list), update(), clear(), count()}
- * show(list): list of {kind: 'hp' | 'xp' | 'gold', n} | {kind: 'item', id} | {kind: 'magic'}; an n of 0 or less shows nothing.
+ * show(list, opts): list of {kind: 'hp' | 'xp' | 'gold', n} | {kind: 'item', id} | {kind: 'magic'}; an n of 0 or less shows nothing.
+ * opts (addendum D, the arena's win; each may be left out): at {x, y}, the screen spot to show them at instead of Rowan's place on
+ * the map, kept while what it showed is up; layer, the layer to draw them on (else layouts.gains.layer); stack false: not lifted
+ * over what still shows.
  * update(): every frame (main.js): moves what is shown with Rowan and takes away what has had its time.
  */
 export function createGains(engine) {
@@ -20,9 +23,12 @@
   const ink = (h) => parseInt(String(h).slice(1), 16);
   let pops = [];     // {kind, handle, img?, t0, dx, dy, right, from}
   let specks = [];   // {handle, t0, life, ox, oy}
+  let pin = null;    // addendum D: {x, y, layer}: show()'s own spot and layer, while what it showed is up
+  const layer = () => (pin ? pin.layer : L.layer);
 
   /** The hero's cell's top middle on the screen, or null when he is not on a map (step 920: the hero by the cast's id). */
   function anchor() {
+    if (pin) return { x: pin.x, y: pin.y };
     const p = engine.actors && engine.actors.where(engine.content.cast.hero.id);
     if (!p) return null;
     return engine.map.toScreen(p.x * TILE + TILE / 2, p.y * TILE);
@@ -38,7 +44,7 @@
     const [ax0, ay0, aw, ah] = S.area;
     for (let i = 0; i < look.n; i++) {
       const ox = ax0 + Math.floor(rnd() * aw), oy = ay0 + Math.floor(rnd() * ah);
-      const handle = engine.draw.rect(L.layer, at.x + ox, at.y + oy, 1, 1, ink(look.ink), 1);
+      const handle = engine.draw.rect(layer(), at.x + ox, at.y + oy, 1, 1, ink(look.ink), 1);
       // staggered: each speck starts a little later than the one before (up to half the specks' life)
       specks.push({handle, t0: engine.clock.now() + Math.floor(i * S.life / (2 * Math.max(1, look.n))), life: S.life, ox, oy});
       handle.show(false);
@@ -49,12 +55,12 @@
     const P = L[kind];
     const text = fill(T[kind], {n});
     const dy = P.dy - lift;
-    const handle = engine.text.write(L.layer, at.x + P.dx, at.y + dy, text, {ink: ink(P.ink), right: !!P.right});
+    const handle = engine.text.write(layer(), at.x + P.dx, at.y + dy, text, {ink: ink(P.ink), right: !!P.right});
     const pop = {kind, handle, img: null, t0: engine.clock.now(), dx: P.dx, dy, right: !!P.right};
     if (kind === 'gold' && P.icon) {
       pop.textDx = P.dx + P.icon_w + P.gap;
       handle.move(at.x + pop.textDx, at.y + P.dy);
-      loadIcon(P.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(L.layer, key, at.x + P.dx, at.y + dy - 1); place(pop, anchor()); } });
+      loadIcon(P.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(layer(), key, at.x + P.dx, at.y + dy - 1); place(pop, anchor()); } });
     }
     pops.push(pop);
   }
@@ -73,7 +79,7 @@
     const dy = P.dy - lift;
     const pop = {kind: 'item', handle: null, img: null, t0: engine.clock.now(), dx: P.dx, dy, right: false};
     pops.push(pop);
-    loadIcon(item.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(L.layer, key, at.x + P.dx, at.y + dy); place(pop, anchor()); } });
+    loadIcon(item.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(layer(), key, at.x + P.dx, at.y + dy); place(pop, anchor()); } });
   }
 
   // where a pop stands now: slides in from the side over `slide` ms, holds, rises `rise_px` over its last 300 ms
@@ -88,12 +94,14 @@
     if (pop.img) pop.img.move(at.x + pop.dx + sx, at.y + pop.dy + sy - (pop.kind === 'gold' ? 1 : 0));
   }
 
-  function show(list) {
+  function show(list, opts) {
+    const o = opts || {};
+    pin = o.at ? { x: o.at.x, y: o.at.y, layer: o.layer || L.layer } : null;
     const at = anchor();
     if (!at || !Array.isArray(list)) return;
     // step 912: what still shows from an earlier gain lifts this one, per column, so nothing is drawn on top of it: the left (HP)
     // by L.stack a row; the right (XP, gold) by L.stack for each of its rows; the things over him by L.item.stack an icon
-    const live = (kinds) => pops.filter((p) => kinds.includes(p.kind)).length;
+    const live = (kinds) => (o.stack === false ? 0 : pops.filter((p) => kinds.includes(p.kind)).length);
     const lift = {hp: live(['hp']) * L.stack, xp: live(['xp', 'gold']) * L.stack, gold: live(['xp', 'gold']) * L.stack,
       item: live(['item']) * L.item.stack};
     for (const g of list) {
@@ -127,6 +135,7 @@
       s.handle.move(at.x + s.ox, at.y + s.oy - Math.round(age / s.life * L.specks.rise));
       return true;
     });
+    if (pin && pops.length === 0 && specks.length === 0) pin = null;
   }
 
   function clear() {
--- a/systems/battle.js
+++ b/systems/battle.js
@@ -474,7 +474,8 @@
   /**
    * An arena fight (design action-battle, step 964): engine.arena (systems/arena.js) plays it; at its end the shared end, as the
    * menu battle's: Rowan's HP written back, the fight seen, the spoils (settle), then the screen closed, the gains, a defeat (finish).
-   * The won and fled lines are dropped (the fade says it); a level-up's line is told after the gains.
+   * The won and fled lines are dropped (the fade says it); a level-up's line is told after the gains. Addendum D: a won fight
+   * first plays the arena's reward (the gains shown there, so not on the map), and fades in again if that left the screen black.
    */
   async function arenaFight(foe, foeId, opts, heroNums) {
     if (!engine.arena) throw new Error('battle is "arena" but the game has no arena screen (layouts.json arena)');
@@ -488,10 +489,13 @@
     toldLines = arenaView.log;
     lastRoll = arenaView.lastRoll;
     const end = settle(engine, { foe, result, hp: arenaView.hero.hp, dice, seen: 'fight:' + (opts.id || foeId) });
+    // addendum D: a win's show in the arena (the gains over Rowan there, then a fade to black); the gains are not shown again
+    const shown = result === 'won' && engine.arena.reward ? await engine.arena.reward(end.gains) : false;
     engine.arena.close();
     activeFlag = false;
     winNow = null;
-    const r = await finish(engine, result, end.gains);
+    if (shown && engine.fx && engine.fx.isBlack()) await engine.fx.fade('in');
+    const r = await finish(engine, result, shown ? null : end.gains);
     if (end.levels > 0) await engine.talk.say([content.texts.level_up.replace('{level}', String(engine.state.hero.level))]);
     return r;
   }
```
