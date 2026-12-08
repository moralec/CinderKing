# Step 964: systems/battle.js: the switch

Change `systems/battle.js` only.

**Why:** design action-battle, piece 6 and "What `fight()` does today": one entry, `engine.battle.fight(foe, opts)`, for story
steps, encounters and the test hooks, which return won, lost or fled. With `game.json` `"battle": "arena"` the same checks,
numbers and dice lead to the arena; the end is the shared one of step 959. Without `"battle"` (CinderKing today) nothing changes.

**What to do:**

1.  In `createBattle`: `const kind = content.game.battle || 'menu'` and `let arenaView = null` (the last arena fight's view).
2.  In `fight()`, right after `dice = fightDice(engine.rng)` and before the menu fight is made: when `kind === 'arena'`, return
    `arenaFight(foe, foeId, opts, {hp, maxHp, ac, attack, damage})` with the derived numbers.
3.  `async function arenaFight(foe, foeId, opts, heroNums)`: throws when `engine.arena` is missing (the message names the arena
    screen and `layouts.json arena`); hides the HUD; marks the fight active; `winNow = () => engine.arena.winNow()`; awaits
    `engine.arena.open({foeId, foe, hero: heroNums, dice, boss: !!opts.boss, backdrop: opts.backdrop})`; keeps `arenaView` (the
    arena's `view()`), the result, its log and `lastRoll`; `settle(engine, {foe, result, hp: arenaView.hero.hp, dice, seen:
    'fight:' + (opts.id || foeId)})`; closes the arena; the fight is no longer active, `winNow` null; awaits `finish(engine, result,
    gains)`; when levels were gained, awaits `engine.talk.say([texts.level_up with {level}])`; returns the result. No won or fled
    line.
4.  `view()` adds `arena`: the arena's live `view()` during an arena fight, else the last one kept, else null; in an arena fight
    `log` and `lastRoll` come from it.

**Not changed:** the menu battle; `win()` (it calls `winNow`, now the arena's in an arena fight).

Test: `node plans/v2-arena-menu/tests/step-964.mjs`

Reference:

```diff
--- a/systems/battle.js
+++ b/systems/battle.js
@@ -116,6 +116,9 @@
   let heroSpriteHandle = null;
   let winNow = null;     // the open fight's set-up win (win() below); null between fights
   let dice = null;       // the open fight's own dice (fightDice, step 951); null between fights
+  let arenaView = null;  // the arena's view() of the last arena fight, kept once it is over (step 964)
+  // which battle runs (design action-battle, step 964): game.json "battle", "menu" when it is not given
+  const kind = content.game.battle || 'menu';
 
   async function fight(foeId, opts) {
     opts = opts || {};
@@ -148,6 +151,8 @@
     // The fight rolls only its own dice, seeded by one draw from the world's (design action-battle, step 951): however long the
     // fight, the world's dice move by one, so what follows it repeats.
     dice = fightDice(engine.rng);
+    // The arena (step 964): the same checks, numbers and dice, then systems/arena.js instead of the menu
+    if (kind === 'arena') return arenaFight(foe, foeId, opts, { hp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage });
     const f = newFight(
       { hp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage },
       foe,
@@ -462,16 +467,45 @@
     });
   }
 
+  /**
+   * An arena fight (design action-battle, step 964): engine.arena (systems/arena.js) plays it; at its end the shared end, as the
+   * menu battle's: Rowan's HP written back, the fight seen, the spoils (settle), then the screen closed, the gains, a defeat (finish).
+   * The won and fled lines are dropped (the fade says it); a level-up's line is told after the gains.
+   */
+  async function arenaFight(foe, foeId, opts, heroNums) {
+    if (!engine.arena) throw new Error('battle is "arena" but the game has no arena screen (layouts.json arena)');
+    if (engine.hud) engine.hud.show(false);
+    activeFlag = true;
+    arenaView = null;
+    winNow = () => engine.arena.winNow();
+    const result = await engine.arena.open({ foeId, foe, hero: heroNums, dice, boss: !!opts.boss, backdrop: opts.backdrop });
+    arenaView = engine.arena.view();
+    resultValue = result;
+    toldLines = arenaView.log;
+    lastRoll = arenaView.lastRoll;
+    const end = settle(engine, { foe, result, hp: arenaView.hero.hp, dice, seen: 'fight:' + (opts.id || foeId) });
+    engine.arena.close();
+    activeFlag = false;
+    winNow = null;
+    const r = await finish(engine, result, end.gains);
+    if (end.levels > 0) await engine.talk.say([content.texts.level_up.replace('{level}', String(engine.state.hero.level))]);
+    return r;
+  }
+
   function active() {
     return activeFlag;
   }
 
+  /** The fight as tests see it; an arena fight also gives `arena`, the arena's view() (the last one's once it is over). */
   function view() {
+    const live = kind === 'arena' && activeFlag && engine.arena ? engine.arena.view() : null;
+    const v = live || arenaView;
     return {
       active: active(),
-      log: [...toldLines],
-      lastRoll: lastRoll,
-      result: resultValue
+      log: v ? [...v.log] : [...toldLines],
+      lastRoll: v ? v.lastRoll : lastRoll,
+      result: resultValue,
+      arena: v
     };
   }
 
```
