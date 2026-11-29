# Step 885: pages/bag.js, My bag

New file `pages/bag.js`. Change nothing else.

**What it is:** the menu's Items entry as the one item screen (`openItemScreen` from `pages/itemscreen.js`, steps 881/884). The author,
29 Nov: "exactly the same screen 3 times with different titles: My bag, on sale, barrel etc." and "The bag should not show anything
equipped". Words: `texts.bag` (= T): title, gold, count, one, many, drank, verbs {drink, read, wear, wield}.

**Exports:**
- `bagThings(state, content)`: `core/bag.js` `rows(state, items)` without the worn rows, each as `{id, icon, count}`; `icon` is
  `core/itemfacts.js` `facts(id, state, content).icon`. The order is rows' own (by name, keepsakes last).
- `bagSide(state, content, T)`: `[fill(T.gold, {gold: Math.floor(state.gold)}), {text, soft: true}]`, where text is `T.one` when the
  things add up to 1 and `fill(T.count, {n})` otherwise (n = the sum of the counts).
- `async openBag(engine)`: `openItemScreen(engine, {mode: 'page:bag', title: T.title, things, side, strip, action})`, resolving when it
  closes.

**strip(thing):** line 1 the name (`fill(T.many, {name, n})` when count > 1); line 2 what the last action here did (see below) or else
`facts().facts[0]`, else `facts().line`, else ''. "What the last action did" is kept as `{id, text}` and shown only while the cursor is
on that id.

**action(thing):** by `facts(id, state, content).act`, as pages/items.js does after its card:
- `drink`: `derive(hero, items, srd.rules)`; if `hero.hp === null` set it to maxHp; `healHero(hero, engine.rng.roll(item.effect.heal),
  maxHp)`; `remove(state, id, 1)`; the strip says `fill(T.drank, {hp, max})` (dropped when the last one is gone). verb `T.verbs.drink`.
- `read`: opens `openItemCard(engine, {id, ctx: 'look'})` and waits for it. verb `T.verbs.read`.
- `wear` / `wield`: `wear(state, id, item)`; `engine.triggers.fire('wear', {item: id})` when `engine.triggers` exists;
  `engine.actors.setOutfit(outfit(hero, items, content.cast))` when it exists. verb `T.verbs[act]`.
- anything else (a keepsake, a key): `null` (the keys line is then "START look closer   B back").

Test: `node plans/v2-item-openers/tests/step-885.mjs` (the words are set at runtime).

Reference:

```diff
--- /dev/null
+++ b/pages/bag.js
@@ -0,0 +1,75 @@
+// pages/bag.js — My bag (step 885): what Rowan carries and is not wearing, on the one item screen (pages/itemscreen.js).
+// The author, 29 Nov: "exactly the same screen 3 times with different titles: My bag, on sale, barrel etc." and "The bag should not
+// show anything equipped" (worn things live on the Gear page). Each thing's one action is the one the item card names today
+// (core/itemfacts.js facts().act): drink, read, wear or wield; a thing with none (a keepsake) has only START look closer and B.
+// Words: texts.bag. Named exports only. Draws only through the engine object (through openItemScreen). Pure engine code.
+import { openItemScreen } from './itemscreen.js';
+import { openItemCard } from './itemcard.js';
+import { rows as bagRows, wear, remove as bagRemove } from '../core/bag.js';
+import { facts } from '../core/itemfacts.js';
+import { healHero, outfit, derive } from '../core/hero.js';
+
+const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? String(v[k]) : ''));
+
+/** The things in the bag that are not worn, as the item screen's things: [{id, icon, count}] (keepsakes last, as core/bag.js rows). */
+export function bagThings(state, content) {
+  return bagRows(state, content.items).filter((r) => !r.worn).map((r) => ({ id: r.id, icon: facts(r.id, state, content).icon, count: r.count }));
+}
+
+/** The gold and the count for the side: ["22 gp", "3 things"]. */
+export function bagSide(state, content, T) {
+  const n = bagThings(state, content).reduce((s, t) => s + t.count, 0);
+  return [fill(T.gold, { gold: Math.floor(state.gold) }), { text: n === 1 ? T.one : fill(T.count, { n }), soft: true }];
+}
+
+/** openBag(engine) — open My bag; resolves when it closes. */
+export async function openBag(engine) {
+  const T = engine.content.texts.bag;
+  const C = engine.content;
+  const S = engine.state;
+  const items = C.items;
+  let said = null;        // {id, text}: what the last action did, shown on the strip's second line until the cursor moves on
+
+  function strip(t) {
+    const f = facts(t.id, S, C);
+    const name = t.count > 1 ? fill(T.many, { name: f.name, n: t.count }) : f.name;
+    if (said && said.id === t.id) return [name, said.text];
+    return [name, f.facts[0] || f.line || ''];
+  }
+
+  function action(t) {
+    const f = facts(t.id, S, C);
+    const item = items[t.id];
+    if (f.act === 'drink') {
+      return { verb: T.verbs.drink, run() {
+        const d = derive(S.hero, items, C.srd.rules);
+        if (S.hero.hp === null) S.hero.hp = d.maxHp;
+        healHero(S.hero, engine.rng.roll(item.effect.heal), d.maxHp);
+        bagRemove(S, t.id, 1);
+        said = { id: t.id, text: fill(T.drank, { hp: S.hero.hp, max: d.maxHp }) };
+        // the next thing under the cursor, when the last one is gone, shows what happened too
+        if (!S.bag[t.id]) said = null;
+      } };
+    }
+    if (f.act === 'read') {
+      return { verb: T.verbs.read, async run() { await openItemCard(engine, { id: t.id, ctx: 'look' }); } };
+    }
+    if (f.act === 'wear' || f.act === 'wield') {
+      return { verb: T.verbs[f.act], run() {
+        wear(S, t.id, item);
+        if (engine.triggers) engine.triggers.fire('wear', { item: t.id });
+        if (engine.actors && engine.actors.setOutfit) engine.actors.setOutfit(outfit(S.hero, items, C.cast));
+      } };
+    }
+    return null;
+  }
+
+  return openItemScreen(engine, {
+    mode: 'page:bag',
+    title: T.title,
+    things: () => bagThings(S, C),
+    side: () => bagSide(S, C, T),
+    strip,
+    action,
+  });
+}
```
