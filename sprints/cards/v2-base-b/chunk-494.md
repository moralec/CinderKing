# Step 494: the bundle: package.json, index-bundle.html, dist/game.js

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, DESIGN 7.2: "modules in the
source, one bundled file to ship"; the handheld's player, Powerboat, cannot load ES modules). Already here: the base
(`config.js`, `gfx/`, `input.js`, `hook.js`, `main.js` with `start()`, `index.html`, `vendor/phaser.min.js`).

**Files.** `package.json`, `index-bundle.html`, `.gitignore` (all at the top of the folder). Change nothing else. (`dist/game.js` is
made by the bundle command; `node_modules/` by `npm install`.)

**Do.**

1. `package.json`: `"name": "cinder-king"`, `"version": "0.0.0"`, `"private": true`, `"type": "module"`, `"scripts": {"bundle":
   "esbuild main.js --bundle --format=iife --global-name=CinderKing --outfile=dist/game.js"}`, `"devDependencies": {"esbuild":
   "0.28.2"}` (exactly that version; no `dependencies`: nothing of the build tool is in the game).
2. `.gitignore`: one line, `node_modules/`.
3. Install and run it: `npm install --no-audit --no-fund --offline` (esbuild is in this machine's npm cache; no network needed), then
   `npm run bundle`. That makes `dist/game.js`: one plain script, no `import`/`export`, which puts the exports of `main.js` on the
   global `CinderKing` (so `CinderKing.start()` starts the game).
4. `index-bundle.html`, the page that ships (web and handheld): the same `<head>` as `index.html`; in the body, plain script tags
   only: `<script src="vendor/phaser.min.js"></script>`, `<script src="dist/game.js"></script>`, then an inline
   `<script>` that calls `CinderKing.start()` and logs with `console.error` if it fails. No `type="module"`, never `main.js`.

Opened in a browser, `index-bundle.html` must boot to the same empty walking mode as `index.html` (`window.__game.ready`, `mode`
`'walk'`), asking for no script but `vendor/phaser.min.js` and `dist/game.js`.

**Acceptance test.** `node plans/v2-base-b/tests/step-494.mjs` (it runs `npm install --offline` if needed and `npm run bundle`, then
opens the page in headless Chromium; seconds).
