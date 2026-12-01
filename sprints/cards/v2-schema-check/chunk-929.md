# Step 929: core/schema-check.js (new): a story pack against the schema file, and the console lines

Create `core/schema-check.js`. No other file changes.

**Why:** The engine's schema file (`core/schema.json`) says which commands a script may use, with each command's needed and optional
fields, the condition forms, the trigger kinds and the pages. The story compiler and the data checker read it; the engine does not.
So a pack that breaks it is found late or never: an unknown command throws only when its script runs (`systems/runner.js`), an
unknown condition only when it is first tested (`core/cond.js`), and a trigger whose `on` is not a kind is never matched and never
reported (`core/story.js`, `if (t.on !== kind) continue`). This step writes the check itself, as a pure module the loader will call
(step 931), with its two settings. It copies Solarus's `EntityData.cpp` (the loader checks each entity against one table of kinds and fields) and
Tuxemon's `db.py` models with `extra="forbid"` (a field the model does not name is reported).

**What to do:**

1.  The file starts with a comment saying what it is (step 929, design `docs/designs/schema-check/DESIGN.md`, D1-D4) and what it
    copies (Solarus `EntityData.cpp`, Tuxemon `db.py` with `extra="forbid"`). It imports only `parse` from `./cond.js`.
2.  Two named lists: `BRANCHES = ['do', 'else', 'win', 'lose']` (the command fields that hold a script of their own) and
    `WHEN_LISTS = ['places', 'journal', 'locks', 'lights', 'encounters', 'patches']` (the pack lists whose entries carry a `when`).
3.  `export function checkPack(pack, schema, file, counts)` returns a list of `{ file, path, what }`, `[]` when the pack is clean.
    It never changes `pack` or `schema`. When `counts` is given, it sets `counts.commands` and `counts.conditions` to how many it
    walked.
    -   **A script** is a list of commands; each command is an object whose first key is its verb. For each command (path
        `<script path>[i]`): the verb must be a key of `schema.commands`, or one warning `"<verb>" is not a command of the schema`
        and nothing more for that command. Every field must be in the verb's `needs` or `may` (`the command <verb> has the field
        "<f>", which the schema does not list for it`), and every `needs` field must be there (`the command <verb> lacks its
        needed field "<f>"`). An `open` names one of `schema.pages`. An `if` field is a condition (path `<command path>.if`). Each
        field of `BRANCHES` that is a list is a nested script (path `<command path>.<field>`). A `choice` command's replies: each
        reply's `when` is a condition and its `do` a script (path `<command path>.choice[j].do`).
    -   **A condition** (`when`, `show`, `until`, `if`) is a text or a list of texts (path `<...>[i]` for a list). Each must parse
        with `parse` (else `"<text>" is not a condition the engine reads`), and the form it gives, and through each `not` its
        `inner`'s form, must be in `schema.conditions` (`"<text>": the form <form> is not in the schema's conditions`).
    -   **The places walked:** `start` (path `start`); each scene (`scenes.<id>`); each talk of each person
        (`talks.<who>[i]`: its `when`, its `do`, and each reply's `when`, `do` and `then.do`); each thing (`things[i]`: its `show`;
        each `says[j]`: its `when`, `do`, and each `choice[k]`'s `when` and `do`); each trigger (`triggers[i]`: its `on` must be in
        `schema.triggers`, path `triggers[i].on`; its `when`; its `do`); each gate (`gates[i]`: its `until` and its `do`); and the
        `when` of each entry of the `WHEN_LISTS`. A list or object that is missing or of the wrong type is skipped.
4.  At the top, after the import, the check's settings in one named, frozen object, with a comment (design D3-D4; kept here and
    not in `config.js`, which card V2BA's step 480 holds to its first 11 names): `export const SCHEMA_CONFIG = Object.freeze({
    SCHEMA_CHECK: 'warn', SCHEMA_WARN_SHOW: 10 })`. `SCHEMA_CHECK` `'warn'` lists what the packs hold that `core/schema.json` does
    not, on the console and the hook; `'error'` stops the load with a `ContentError` (card V2SX makes it so). `SCHEMA_WARN_SHOW` is
    how many warnings the console prints.
5.  `export function reportWarnings(list, log, show)`: nothing when the list is empty or not a list. Otherwise one count line
    through `log` (it holds the number of warnings and says the full list is on `window.__game.warnings` when not all are shown),
    then the first `show` warnings, one line each: `  <file>: <path>: <what>`.

**Not changed:** Every other file. `core/cond.js` is only imported.

Test: `node plans/v2-schema-check/tests/step-929.mjs`

Reference:

```diff
--- /dev/null
+++ b/core/schema-check.js
@@ -0,0 +1,154 @@
+/**
+ * Schema check (step 929, design docs/designs/schema-check/DESIGN.md, D1-D4): a story pack against the engine's schema file
+ * (core/schema.json), at load. It reports what the pack holds that the schema does not list: a command that is not one, a field a
+ * command does not take, a needed field that is missing, a page, a trigger kind, a condition form. It changes nothing.
+ *
+ * Copies Solarus's EntityData.cpp: the loader checks each entity against one table of kinds and their fields. And Tuxemon's db.py
+ * models with extra="forbid": a field the model does not name is reported. No DOM, no fetch: Node and the browser run the same code.
+ */
+import { parse } from './cond.js';
+
+// The check's settings (design D3-D4; kept here, not in config.js, which card V2BA's step 480 holds to its first names):
+// SCHEMA_CHECK 'warn' lists what the packs hold that core/schema.json does not, on the console and the hook (hook.js, warnings);
+// 'error' stops the load with a ContentError. SCHEMA_WARN_SHOW: how many warnings the console prints; the hook holds all of them.
+export const SCHEMA_CONFIG = Object.freeze({
+  SCHEMA_CHECK: 'warn',
+  SCHEMA_WARN_SHOW: 10,
+});
+
+// The command fields that hold a script of their own (`if` … `do`/`else`, `battle` … `win`/`lose`).
+const BRANCHES = ['do', 'else', 'win', 'lose'];
+// The pack lists whose entries carry a `when`.
+const WHEN_LISTS = ['places', 'journal', 'locks', 'lights', 'encounters', 'patches'];
+
+const each = (x, f) => { if (Array.isArray(x)) x.forEach(f); };
+const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
+
+/**
+ * Check one pack against the schema.
+ * @param {Object} pack - a story pack as the loader read it (not merged)
+ * @param {Object} schema - core/schema.json
+ * @param {string} file - the pack's file, named in every warning
+ * @param {Object} [counts] - when given, counts.commands and counts.conditions are set to how many were walked
+ * @returns {Array<{file:string, path:string, what:string}>} the warnings, [] when the pack is clean
+ */
+export function checkPack(pack, schema, file, counts) {
+  const out = [];
+  const warn = (path, what) => out.push({ file, path, what });
+  const commands = schema.commands || {}, forms = schema.conditions || [], kinds = schema.triggers || [], pages = schema.pages || [];
+  let nCommands = 0, nConditions = 0;
+
+  // a `when`, `show`, `until` or `if`: one condition text or a list of them; each must parse, and its form (through each `not:`)
+  // must be in the schema's conditions
+  const conditions = (w, path) => {
+    if (w == null) return;
+    const list = typeof w === 'string' ? [w] : w;
+    if (!Array.isArray(list)) { warn(path, 'a condition is a text or a list of texts'); return; }
+    list.forEach((c, i) => {
+      const p = Array.isArray(w) ? `${path}[${i}]` : path;
+      nConditions++;
+      if (typeof c !== 'string') { warn(p, 'a condition is a text'); return; }
+      let q;
+      try { q = parse(c); } catch (e) { warn(p, `"${c}" is not a condition the engine reads`); return; }
+      while (q) {
+        if (!forms.includes(q.form)) warn(p, `"${c}": the form ${q.form} is not in the schema's conditions`);
+        q = q.form === 'not' ? q.inner : null;
+      }
+    });
+  };
+
+  // a script: a list of commands, each an object whose first key is its verb
+  const script = (s, path) => {
+    if (s == null) return;
+    if (!Array.isArray(s)) { warn(path, 'a script is a list of commands'); return; }
+    s.forEach((cmd, i) => {
+      const p = `${path}[${i}]`;
+      nCommands++;
+      if (!isObj(cmd) || !Object.keys(cmd).length) { warn(p, 'a command is an object'); return; }
+      const word = Object.keys(cmd)[0], d = commands[word];
+      if (!d) { warn(p, `"${word}" is not a command of the schema`); return; }
+      const needs = d.needs || [], may = d.may || [];
+      for (const f of Object.keys(cmd)) {
+        if (!needs.includes(f) && !may.includes(f)) warn(p, `the command ${word} has the field "${f}", which the schema does not list for it`);
+      }
+      for (const f of needs) if (!(f in cmd)) warn(p, `the command ${word} lacks its needed field "${f}"`);
+      if (word === 'open' && !pages.includes(cmd.open)) warn(p, `the page "${cmd.open}" is not in the schema's pages`);
+      if ('if' in cmd) conditions(cmd.if, `${p}.if`);
+      for (const b of BRANCHES) if (Array.isArray(cmd[b])) script(cmd[b], `${p}.${b}`);
+      if (word === 'choice') {
+        each(cmd.choice, (r, j) => {
+          if (!isObj(r)) return;
+          conditions(r.when, `${p}.choice[${j}].when`);
+          script(r.do, `${p}.choice[${j}].do`);
+        });
+      }
+    });
+  };
+
+  // every place a pack holds a script or a condition (the compiler's _scripts and _all_conditions, and the gates' `do`)
+  script(pack.start, 'start');
+  if (isObj(pack.scenes)) for (const [id, s] of Object.entries(pack.scenes)) script(s, `scenes.${id}`);
+  if (isObj(pack.talks)) {
+    for (const [who, list] of Object.entries(pack.talks)) {
+      each(list, (t, i) => {
+        if (!isObj(t)) return;
+        const p = `talks.${who}[${i}]`;
+        conditions(t.when, `${p}.when`);
+        script(t.do, `${p}.do`);
+        each(t.replies, (r, j) => {
+          if (!isObj(r)) return;
+          const q = `${p}.replies[${j}]`;
+          conditions(r.when, `${q}.when`);
+          script(r.do, `${q}.do`);
+          if (isObj(r.then)) script(r.then.do, `${q}.then.do`);
+        });
+      });
+    }
+  }
+  each(pack.things, (th, i) => {
+    if (!isObj(th)) return;
+    const p = `things[${i}]`;
+    conditions(th.show, `${p}.show`);
+    each(th.says, (e, j) => {
+      if (!isObj(e)) return;
+      const q = `${p}.says[${j}]`;
+      conditions(e.when, `${q}.when`);
+      script(e.do, `${q}.do`);
+      each(e.choice, (r, k) => {
+        if (!isObj(r)) return;
+        conditions(r.when, `${q}.choice[${k}].when`);
+        script(r.do, `${q}.choice[${k}].do`);
+      });
+    });
+  });
+  each(pack.triggers, (t, i) => {
+    if (!isObj(t)) return;
+    const p = `triggers[${i}]`;
+    if (!kinds.includes(t.on)) warn(`${p}.on`, `the trigger kind "${t.on}" is not in the schema's triggers`);
+    conditions(t.when, `${p}.when`);
+    script(t.do, `${p}.do`);
+  });
+  each(pack.gates, (g, i) => {
+    if (!isObj(g)) return;
+    conditions(g.until, `gates[${i}].until`);
+    script(g.do, `gates[${i}].do`);
+  });
+  for (const key of WHEN_LISTS) each(pack[key], (e, i) => { if (isObj(e)) conditions(e.when, `${key}[${i}].when`); });
+
+  if (counts) { counts.commands = nCommands; counts.conditions = nConditions; }
+  return out;
+}
+
+/**
+ * Write the warnings through `log`: one count line, then at most `show` warnings, one a line. Nothing when there are none.
+ * @param {Array<{file:string, path:string, what:string}>} list
+ * @param {function(string)} log
+ * @param {number} show
+ */
+export function reportWarnings(list, log, show) {
+  if (!Array.isArray(list) || list.length === 0) return;
+  const shown = list.slice(0, show);
+  log(`schema check: ${list.length} warning(s) in the game's packs against core/schema.json` +
+    (shown.length < list.length ? `; the first ${shown.length} (all of them: window.__game.warnings):` : ':'));
+  for (const w of shown) log(`  ${w.file}: ${w.path}: ${w.what}`);
+}
```
