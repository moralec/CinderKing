# Step 909: core/effects.js and systems/battle.js, gains as pop-ups, not lines

Change `core/effects.js` and `systems/battle.js` only. Change nothing else.

**Why:** the author, 30 Nov: "way too many text". What Rowan gains now shows as pop-ups (systems/gains.js, step 908).

**What to do:**
1. `core/effects.js` `applyEffect`: every result gets a `gains` list (`[]` for set-flag, quest, note, take).
   - `give`: no "received" line any more. `gains`: one `{kind: 'item', id}` per thing given, then `{kind: 'gold', n}` when gold > 0,
     then `{kind: 'xp', n}` when xp > 0. A step's own `line` is still said; the level-up lines are still said.
   - `heal`: `gains` holds `{kind: 'hp', n}` with n the HP it really gave (HP after minus HP before; a hero whose `hp` is null is at
     his max), nothing when it gave none; when the step has `magic: true`, `{kind: 'magic'}` comes first.
2. `systems/battle.js` `resultLines()`, on a win: keep the "is beaten" line and the level-up line; drop the spoils line ("You gain
   {xp} XP and {gold} gp.") and the found line; keep the spoils (`{kind: 'xp'}`, `{kind: 'gold'}` with the gold floored, one
   `{kind: 'item'}` per thing) and, in `close()`, after the fight's screen is gone, call `engine.gains.show(that list)` when
   `engine.gains` exists, once.

Test: `node plans/v2-gains/tests/step-909.mjs`

Reference:

```diff
--- a/core/effects.js	2026-11-30 14:10:17.703455091 +0100
+++ core/effects.js	2026-11-30 14:11:03.747843645 +0100
@@ -24,7 +24,7 @@
 
   if (word === 'set-flag') {
     setFlag(state, step['set-flag']);
-    return {lines: [], questAdded: null, levels: 0};
+    return {lines: [], questAdded: null, levels: 0, gains: []};
   }
 
   if (word === 'quest') {
@@ -39,7 +39,7 @@
     if (first) {
       return {lines: [], questAdded: content.pack.quests[id].name, levels: 0};
     }
-    return {lines: [], questAdded: null, levels: 0};
+    return {lines: [], questAdded: null, levels: 0, gains: []};
   }
 
   if (word === 'note') {
@@ -48,7 +48,7 @@
       throw new Error(`unknown quest: "${step.quest}"`);
     }
     addNote(state, step.quest, step.note);
-    return {lines: [], questAdded: null, levels: 0};
+    return {lines: [], questAdded: null, levels: 0, gains: []};
   }
 
   if (word === 'give') {
@@ -70,20 +70,14 @@
     if (gold > 0) {
       addGold(state, gold);
     }
-    // Build lines: `line` replaces only the received line; xp below is still granted.
-    const parts = [];
-    for (const id of ids) {
-      parts.push(content.items[id].name);
-    }
-    if (gold > 0) {
-      parts.push(gold + ' gp');
-    }
+    // The gains (step 909): what was given shows as pop-ups next to the hero (systems/gains.js), not as a received line; a step's
+    // own `line` is still said.
+    const gains = ids.map((id) => ({kind: 'item', id}));
+    if (gold > 0) gains.push({kind: 'gold', n: gold});
+    if (xp > 0) gains.push({kind: 'xp', n: xp});
     let lines = [];
     if (customLine !== undefined) {
       lines.push(customLine);
-    } else if (parts.length > 0) {
-      const itemsStr = joinList(parts);
-      lines.push(content.texts.received.replace('{items}', itemsStr));
     }
     // Grant XP and add level-up lines
     if (xp > 0) {
@@ -92,9 +86,9 @@
       for (let lvl = oldLevel + 1; lvl <= state.hero.level; lvl++) {
         lines.push(content.texts.level_up.replace('{level}', lvl));
       }
-      return {lines, questAdded: null, levels};
+      return {lines, questAdded: null, levels, gains};
     }
-    return {lines, questAdded: null, levels: 0};
+    return {lines, questAdded: null, levels: 0, gains};
   }
 
   if (word === 'take') {
@@ -120,14 +114,20 @@
     }
     // Remove gold
     addGold(state, -gold);
-    return {lines: [], questAdded: null, levels: 0};
+    return {lines: [], questAdded: null, levels: 0, gains: []};
   }
 
   if (word === 'heal') {
     const amount = step.heal;
     const maxHp = derive(state.hero, content.items, content.srd.rules).maxHp;
+    const before = typeof state.hero.hp === 'number' ? state.hero.hp : maxHp;
     healHero(state.hero, amount, maxHp);
-    return {lines: [], questAdded: null, levels: 0};
+    const after = typeof state.hero.hp === 'number' ? state.hero.hp : maxHp;
+    // the HP gained as a pop-up (step 909); `magic: true` adds the magic specks (a blessing)
+    const gains = [];
+    if (step.magic === true) gains.push({kind: 'magic'});
+    if (after > before) gains.push({kind: 'hp', n: after - before});
+    return {lines: [], questAdded: null, levels: 0, gains};
   }
 
   throw new Error(`not implemented: "${word}"`);
--- a/systems/battle.js	2026-11-30 14:10:17.704639389 +0100
+++ systems/battle.js	2026-11-30 14:11:03.748918631 +0100
@@ -376,6 +376,7 @@
     };
 
     /** The ending lines for the fight's result; on 'won' the spoils are given here, once. */
+    let spoilGains = null;   // set by resultLines on a win, shown by close (step 909)
     function resultLines() {
       const lines = [];
       if (resultValue === 'won') {
@@ -386,15 +387,8 @@
           add(engine.state, id, 1);
         }
         lines.push(fill(content.texts.battle.won, foeNames));
-        lines.push(
-          content.texts.battle.spoils
-            .replace('{xp}', String(sp.xp))
-            .replace('{gold}', String(Math.floor(sp.gold)))
-        );
-        if (sp.items && sp.items.length > 0) {
-          const names = sp.items.map((id) => content.items[id].name).join(', ');
-          lines.push(content.texts.battle.found.replace('{items}', names));
-        }
+        // the spoils as pop-ups next to Rowan once the fight's screen is closed (step 909), not as lines
+        spoilGains = [{kind: 'xp', n: sp.xp}, {kind: 'gold', n: Math.floor(sp.gold)}, ...sp.items.map((id) => ({kind: 'item', id}))];
         if (levels > 0) {
           lines.push(content.texts.level_up.replace('{level}', String(hero.level)));
         }
@@ -424,6 +418,8 @@
       }
       activeFlag = false;
       winNow = null;
+      if (spoilGains && engine.gains) engine.gains.show(spoilGains);
+      spoilGains = null;
       if (resultValue === 'lost') {
         return engine.defeat.fall().then(() => {
           fight._resolve(resultValue);
```
