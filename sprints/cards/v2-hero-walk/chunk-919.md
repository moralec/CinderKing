# Step 919: systems/reach.js: the hero's id from the cast

Change `systems/reach.js` only, on top of step 918.

**Why:** what the hero can reach (the yellow arrow's target, what A acts on) was worked out from `actors.where('rowan')`; on the sample game (hero `tamsin`) it found nothing, and A beside the keeper did nothing.

**What to do:** at the top of `reachTarget(engine)`, add `const heroId = engine.content.cast.hero.id;`, then
`engine.actors.where('rowan')` becomes `engine.actors.where(heroId)`, and in `live()` the check `o.id !== 'rowan'` becomes
`o.id !== heroId`. Nothing else changes.

Test: `node plans/v2-hero-walk/tests/step-919.mjs`

Reference:

```diff
--- a/systems/reach.js
+++ b/systems/reach.js
@@ -24,16 +24,18 @@
   return out;
 }
 
-/** The one thing Rowan can reach now, or null. */
+/** The one thing the hero can reach now, or null. */
 export function reachTarget(engine) {
-  const p = engine.actors.where('rowan');
+  // the hero's id (step 919): the cast's, never a game's name
+  const heroId = engine.content.cast.hero.id;
+  const p = engine.actors.where(heroId);
   const m = engine.map.current();
   if (!p || !m) return null;
   const C = engine.content;
   const pack = C.pack || {};
   const live = (x, y) => {
     const o = engine.actors.at(x, y);
-    if (o && o.kind === 'person' && o.id !== 'rowan') return { kind: 'person', id: o.id, x, y };
+    if (o && o.kind === 'person' && o.id !== heroId) return { kind: 'person', id: o.id, x, y };
     if (o && o.kind === 'thing') {
       const t = (pack.things || []).find((k) => k.id === o.id);
       if (t && entryFor(t, engine.state, pack.quests)) return { kind: 'thing', id: o.id, x, y };
```
