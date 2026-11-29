# Step 887: pages/loot.js, a barrel, crate, sack or chest

New file `pages/loot.js`. Change nothing else.

**What it is:** a container painted on the map, on the one item screen. Words: `texts.loot` (= T).

**Kept in the save as searched things are today, in `state.used`** (a list of strings the save already carries and checks):
`lootKey(container, item)` = `'loot:' + container + ':' + item` for each thing taken, and the container's own id once it is empty.
So a story condition `used:<container>` and the thing's `sprite_used` (core/story.js) work as they do now. No new state key, no save
version change.

**Exports:**
- `lootKey(container, item)`.
- `lootLeft(state, container, items)`: `items` (`[id | {id, count}]`, count default 1) as `{id, count}`, without the ones whose
  lootKey is used.
- `async openLoot(engine, {id, title, items})`: throws when `id` is not a non-empty string, or an item is unknown
  (`unknown item: "<id>"`). When nothing is left: marks `id` used and resolves `[]` without opening a screen. Otherwise
  `openItemScreen` with mode `'page:loot'`, title, back `T.close`:
  - things: `lootLeft` as `{id, icon: facts().icon, count}`;
  - side: `[{text: T.in_bag, soft: true}, T.one | fill(T.count, {n})]` (n = everything in the bag);
  - strip: the name (`T.many` when count > 1), then `facts().facts[0]`, else `facts().line`, else '';
  - action: `{verb: T.take, run}`: `add(state, id, count)`, mark its lootKey used, note it taken; when that emptied the container,
    mark the container used and return `'close'`;
  - button: `{label: T.take_all, strip: () => [fill(T.all_one or T.all, {n: left}), ''], action: () => ({verb: T.take_all_verb,
    run})}` that takes all that is left the same way, marks the container used and returns `'close'`.
  Resolves with the ids taken this time.

Test: `node plans/v2-item-openers/tests/step-887.mjs` (the words are set at runtime).

Reference:

```diff
--- /dev/null
+++ b/pages/loot.js
@@ -0,0 +1,62 @@
+// pages/loot.js — a barrel, crate, sack or chest (step 887) on the one item screen (pages/itemscreen.js).
+// The author, 29 Nov: "we need the loot screen to take things from a barrel or crate"; containers are the ones painted on the map.
+// openLoot(engine, {id, title, items}): `id` the container (the pack thing's id), `title` its name ("THE KETTLE'S BARREL"),
+// `items` what it holds: [item id | {id, count}]. A takes the thing under the cursor; TAKE ALL takes the rest and closes.
+// What is taken is kept in the save as today's searched things are, in state.used: "loot:<container>:<item>" for each thing taken,
+// and the container's own id once it is empty (so a `once` or `not:used:<id>` entry on the thing stops offering it, as today).
+// The story reads these with the existing condition `used:<id>`. Resolves with the ids taken this time.
+// Words: texts.loot. Named exports only. Draws only through the engine object (through openItemScreen). Pure engine code.
+import { openItemScreen } from './itemscreen.js';
+import { add } from '../core/bag.js';
+import { markUsed, isUsed } from '../core/state.js';
+import { facts } from '../core/itemfacts.js';
+
+const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? String(v[k]) : ''));
+
+/** The used-list key for a thing taken from a container. */
+export function lootKey(container, item) { return 'loot:' + container + ':' + item; }
+
+/** What a container still holds: [{id, count}] (the ones not yet taken, in its order). */
+export function lootLeft(state, container, items) {
+  return (items || []).map((e) => (typeof e === 'string' ? { id: e, count: 1 } : { id: e.id, count: e.count || 1 }))
+    .filter((e) => !isUsed(state, lootKey(container, e.id)));
+}
+
+/** openLoot(engine, {id, title, items}) — open a container; resolves with the ids taken. */
+export async function openLoot(engine, { id, title, items }) {
+  if (typeof id !== 'string' || !id) throw new Error('loot: a container needs an id');
+  const S = engine.state, C = engine.content, T = C.texts.loot;
+  for (const e of items || []) { const k = typeof e === 'string' ? e : e && e.id; if (!C.items[k]) throw new Error('unknown item: "' + k + '"'); }
+  const took = [];
+  function take(e) {
+    add(S, e.id, e.count);
+    markUsed(S, lootKey(id, e.id));
+    took.push(e.id);
+  }
+  function emptied() {
+    if (lootLeft(S, id, items).length === 0) { markUsed(S, id); return true; }
+    return false;
+  }
+  if (lootLeft(S, id, items).length === 0) { markUsed(S, id); return took; }
+  await openItemScreen(engine, {
+    mode: 'page:loot',
+    title,
+    back: T.close,
+    things: () => lootLeft(S, id, items).map((e) => ({ id: e.id, icon: facts(e.id, S, C).icon, count: e.count })),
+    side: () => {
+      const n = Object.values(S.bag).reduce((s, x) => s + x, 0);
+      return [{ text: T.in_bag, soft: true }, n === 1 ? T.one : fill(T.count, { n })];
+    },
+    strip: (t) => {
+      const f = facts(t.id, S, C);
+      return [t.count > 1 ? fill(T.many, { name: f.name, n: t.count }) : f.name, f.facts[0] || f.line || ''];
+    },
+    action: (t) => ({ verb: T.take, run() { take(t); return emptied() ? 'close' : undefined; } }),
+    button: {
+      label: T.take_all,
+      strip: () => { const left = lootLeft(S, id, items); return [fill(left.length === 1 ? T.all_one : T.all, { n: left.length }), '']; },
+      action: () => ({ verb: T.take_all_verb, run() { for (const e of lootLeft(S, id, items)) take(e); emptied(); return 'close'; } }),
+    },
+  });
+  return took;
+}
```
