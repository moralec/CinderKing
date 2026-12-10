# Step 958: systems/battle.js: the draught list, shared

Change `systems/battle.js` only.

**Why:** the arena's B menu (card V2AM) offers the same draughts as the menu battle's Item list, with the same rule for what can
be drunk. Today the rule (`drinkable`) is private and the list is built inside `openPotions`. This step exports both, so the arena
uses the same ones and the two lists can never differ. Nothing the player sees changes.

**What to do:**

1.  Export `drinkable(item)` (add `export`; one comment line: exported for the arena's B menu, step 958).
2.  Add `export function potionList(state, items)` under it: the ids in `state.bag` held one or more times whose item is
    `drinkable`, sorted by the item's `name` (`localeCompare`). It does not change the bag.
3.  In `openPotions`, `potions = potionList(engine.state, content.items);` in place of the three lines that build it.

**Not changed:** anything else; the menu battle plays every fight as before (the test replays 240 recorded fights, field for field).

Test: `node plans/v2-battle-split/tests/step-958.mjs`

Reference:

```diff
--- a/systems/battle.js
+++ b/systems/battle.js
@@ -33,10 +33,19 @@
 
 // A potion is drunk only when it heals by dice: the same rule as pages/items.js (review 6). The Moonpetal Draught is a quest thing
 // of kind 'potion' with no effect; offered here, A on it threw "Cannot read properties of undefined (reading 'heal')".
-function drinkable(item) {
+// Exported for the arena's B menu (design action-battle, step 958), which offers the same draughts.
+export function drinkable(item) {
   return !!item && item.kind === 'potion' && !!item.effect && typeof item.effect.heal === 'string';
 }
 
+/** The draughts in the bag that can be drunk in a fight (one or more held, drinkable), sorted by name: the menu battle's Item list
+ *  and the arena's (step 958). */
+export function potionList(state, items) {
+  return Object.keys(state.bag)
+    .filter((id) => state.bag[id] > 0 && drinkable(items[id]))
+    .sort((a, b) => items[a].name.localeCompare(items[b].name));
+}
+
 /**
  * Create a battle controller.
  * @param {object} engine – the engine object.
@@ -306,9 +315,7 @@
 
     // Item: the potions that heal, sorted by name, in a list in the log panel; none: a line, not a turn.
     function openPotions() {
-      potions = Object.keys(engine.state.bag)
-        .filter((id) => engine.state.bag[id] > 0 && drinkable(content.items[id]))
-        .sort((a, b) => content.items[a].name.localeCompare(content.items[b].name));
+      potions = potionList(engine.state, content.items);
       if (potions.length === 0) {
         logLabels[0].set(content.texts.battle.none);
         for (let i = 1; i < logLayout.rows; i++) logLabels[i].set('');
```
