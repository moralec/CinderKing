# Step 934: test/data-check.mjs: the schema check's warnings, and --strict

Change `test/data-check.mjs` only: the head comment, the usage line, two lines after the schema is read, the `loadContent` call and the lines after it.

**Why:** The data checker loads the game with the engine's own loader. Given the schema, it now runs the same check the game runs at
load, so the warnings are seen before the game is played; the build-time check costs nothing more (design D5). It prints each
warning; `--strict` makes one fail the check.

**What to do:**

1.  The comment's usage line and the usage message: `[--content <game folder>] [--strict]`. The head comment says the loader
    also checks each pack against the schema file (step 934): each warning a `warn:` line, and with `--strict` a warning fails.
2.  After the `SCHEMA_OBJECTS` check: `const SCHEMA = JSON.parse(fs.readFileSync(SCHEMA_FILE, 'utf8'));` and
    `const STRICT = argv.includes('--strict');`, with a comment.
3.  `loadContent(getJson, { schema: SCHEMA, check: 'warn' })`.
4.  After the line `loadContent: ok (...)`: for each of `content.warnings`, print `warn: <file>: <path>: <what>`; with `STRICT`,
    also `check(false, ..., ROW.pack)` with the same words and `(against core/schema.json; --strict)`.

**Not changed:** Every other check of the file, `SCHEMA_OBJECTS`, the default content folder (the engine folder when no `--content` is given), `finish`.

Test: `node plans/v2-schema-check/tests/step-934.mjs`

Reference:

```diff
--- a/test/data-check.mjs
+++ b/test/data-check.mjs
@@ -1,6 +1,6 @@
 // test/data-check.mjs - checks a game folder (data/, assets/) with the engine's own loader, in Node.
 //
-//   node game-v2/test/data-check.mjs [--content <game folder>]
+//   node game-v2/test/data-check.mjs [--content <game folder>] [--strict]
 //
 // ENGINE is the folder above this script (game-v2/): the code it reads (pages/*.js, systems/battle.js, systems/defeat.js, the
 // loader) comes from there. CONTENT is the game folder, by default the same as ENGINE: the data and the pictures come from there
@@ -8,7 +8,8 @@
 // (the font and the four HUD icons, which the build supplies) and is in ENGINE.
 // It checks each row of "What a game folder must hold" (design engine-rework); a failure names its row in brackets. Then: every
 // file of game.json loads (core/content.js loadContent), every map loads (loadMap), every picture the data names exists, and every
-// place the pack names resolves (resolve).
+// place the pack names resolves (resolve). The loader also checks each pack against the engine's schema file (step 934, design
+// schema-check): each warning is a `warn:` line, and with --strict a warning fails the check.
 import fs from 'node:fs';
 import path from 'node:path';
 import { fileURLToPath } from 'node:url';
@@ -18,7 +19,7 @@ import { SAVE_VERSION } from '../core/store.js';
 const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
 const argv = process.argv.slice(2);
 const ci = argv.indexOf('--content');
-if (ci >= 0 && !argv[ci + 1]) { console.error('usage: node game-v2/test/data-check.mjs [--content <game folder>]'); process.exit(2); }
+if (ci >= 0 && !argv[ci + 1]) { console.error('usage: node game-v2/test/data-check.mjs [--content <game folder>] [--strict]'); process.exit(2); }
 // the game folder: --content, else the engine folder itself when it is a laid-out copy (a game's data/ and assets/ copied over the
 // engine, as a build or the card pipeline makes; Solarus runs the quest in the current folder when given none)
 const CONTENT = ci >= 0 ? path.resolve(argv[ci + 1]) : ENGINE;
@@ -45,6 +46,9 @@ const FACINGS = ['up', 'down', 'left', 'right'];
 const SCHEMA_FILE = path.join(ENGINE, 'core', 'schema.json');
 const SCHEMA_OBJECTS = (() => { try { const o = JSON.parse(fs.readFileSync(SCHEMA_FILE, 'utf8')).objects; return Array.isArray(o) && o.length ? o : null; } catch { return null; } })();
 if (!SCHEMA_OBJECTS) { console.log(`FAIL ${SCHEMA_FILE} is missing or has no "objects": it says which kinds of map object the engine knows`); process.exit(1); }
+// the whole schema file, for the loader's check (core/schema-check.js); --strict: a warning of that check fails
+const SCHEMA = JSON.parse(fs.readFileSync(SCHEMA_FILE, 'utf8'));
+const STRICT = argv.includes('--strict');
 // The engine's own pictures (config.js, pages/hud.js): not needed in a game folder.
 const ENGINE_PICS = (p) => p.startsWith('assets/fonts/') || ['heart', 'star', 'pin', 'coin'].some((ic) => p === `assets/ui/${ic}.png`);
 
@@ -151,12 +155,16 @@ if (isObj(CAST)) { const r = ROW.cast, fr = CAST.frame || {}, h = CAST.hero || {
     check(isObj(who) && isStr(who.name) && isStr(who.sheet) && isStr(who.portrait) && Array.isArray(who.moods), `${id} needs name, sheet, portrait and moods`, r);
 }
 
-const content = await loadContent(getJson).catch((e) => {
+const content = await loadContent(getJson, { schema: SCHEMA, check: 'warn' }).catch((e) => {
   const f = e.file || '', row = f === 'data/game.json' ? (String(e.field || '').startsWith('files') ? ROW.files : ROW.game)
     : f.startsWith('data/srd/') ? ROW.srd : (G.packs || []).some((p) => p && p.file === f) ? ROW.pack : ROW.files;
   check(false, `loadContent: ${e.message}`, row); return null; });
 if (!content) finish();
 console.log('loadContent: ok (' + Object.keys(content.items).length + ' items, pack ' + content.pack.chapter + ')');
+for (const w of content.warnings || []) {
+  console.log(`warn: ${w.file}: ${w.path}: ${w.what}`);
+  if (STRICT) check(false, `${w.file}: ${w.path}: ${w.what} (against core/schema.json; --strict)`, ROW.pack);
+}
 const HERO = content.cast.hero.id;
 
 // pictures
```
