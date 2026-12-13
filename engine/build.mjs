#!/usr/bin/env node
// build.mjs - the engine's build: the engine with one game folder (design docs/designs/engine-rework/design.md, "How a game is built").
//
//   node engine/build.mjs --content <game folder> --out <dir>   (or tools/build.mjs, the same)  a folder that runs from any static server:
//        <dir>/index.html, <dir>/index-bundle.html (the bundle page, titled from the game's data/game.json),
//        <dir>/dist/game.js (the engine, one IIFE, global name "Game"), <dir>/vendor/, <dir>/assets/, <dir>/data/
//        --no-minify: a readable bundle (the ship build is minified, engine audit A3); --web: index.html is <game folder>/web/index.html
//   node engine/build.mjs [--content <game folder>] --bundle-only [--out <dir>]   (no game folder needed with --out)
//        writes only <dir>/dist/game.js (<dir> defaults to the game folder)
//
// The engine is the folder this file is in (so a copy of the engine folder builds itself). Its own pictures (the fonts and four HUD icons) are copied first, then the game
// folder's assets/ over them, so a game may replace one by shipping the same path. esbuild is found as tests/run.mjs finds it:
// $ESBUILD, else engine/node_modules/.bin/esbuild.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { ENGINE_ASSETS } from './engine-assets.mjs';

const ENGINE = path.dirname(fileURLToPath(import.meta.url));
const GLOBAL = 'Game';

function fail(msg) { console.error(`build: ${msg}`); process.exit(1); }

function args(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--content' || a === '--out') o[a.slice(2)] = argv[++i];
    else if (a === '--bundle-only') o.bundleOnly = true;
    else if (a === '--no-minify') o.noMinify = true;
    else if (a === '--web') o.web = true;
    else if (a === '--help' || a === '-h') o.help = true;
    else fail(`unknown argument ${a} (use --content <game folder> --out <dir> [--no-minify] [--web], or --bundle-only)`);
  }
  return o;
}

function esbuild() {
  const f = [process.env.ESBUILD, path.join(ENGINE, 'node_modules', '.bin', 'esbuild')].find((x) => x && fs.existsSync(x));
  if (!f) fail(`no esbuild: run \`npm install\` in ${ENGINE}, or set ESBUILD to an esbuild binary`);
  return f;
}

// ship: a build for players (engine audit A2): ENGINE_SHIP is defined true, and hook.js then offers the test set-ups (actions) only
// to a page opened with ?test. --bundle-only (tests/run.mjs --bundle, the dev page) is a test build and keeps them.
// minify (engine audit A3): the ship build is minified (504 KB -> about 270 KB), no source map; --no-minify keeps it readable.
function bundle(outFile, { ship = false, minify = false } = {}) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  execFileSync(esbuild(), [path.join(ENGINE, 'main.js'), '--bundle', '--format=iife', `--global-name=${GLOBAL}`,
    `--outfile=${outFile}`, '--log-level=warning', ...(ship ? ['--define:ENGINE_SHIP=true'] : []), ...(minify ? ['--minify'] : [])], { stdio: 'inherit', cwd: path.dirname(ENGINE) });   // a fixed folder: the bundle's path
  // comments (// engine/main.js) are the same wherever the build is run from
}

// What the game folder holds for its makers, not its players (engine audit A1, 13 Dec: the test site served the whole story): the
// story compiler's trees and reports, the item drafts, the voice manifest (every line as text). The story and voice tools read them
// where they are (tools/story/compile.py, item_stories.py, tools/voice/make.py), so the build leaves them out instead of moving them.
// Credits stay: CREDITS.md and the SRD's ATTRIBUTION.md. `rel` is a path inside the game folder (data/... or assets/...).
function leftOut(rel) {
  const p = rel.split(path.sep).join('/'), name = p.split('/').pop();
  if (/\.html?$/i.test(name)) return true;
  if (/\.md$/i.test(name)) return !/^(CREDITS|ATTRIBUTION)\.md$/.test(name);
  if (/report/i.test(name)) return true;
  if (name === 'manifest.json') return true;
  if (/^data\/story\/items\.[^/]+\.json$/.test(p)) return true;
  return false;
}

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function main() {
  const o = args(process.argv.slice(2));
  // the bundle is the engine's code alone: --bundle-only with --out needs no game folder (`npm run bundle` in engine/)
  if (o.bundleOnly && o.out && !o.content && !o.help) {
    const file = path.join(path.resolve(o.out), 'dist', 'game.js');
    bundle(file);
    console.log(`build: ${path.relative(process.cwd(), file) || file}`);
    return;
  }
  if (o.help || !o.content) {
    console.log('usage: node build.mjs --content <game folder> --out <dir>\n       node build.mjs [--content <game folder>] --bundle-only [--out <dir>]');
    process.exit(o.help ? 0 : 2);
  }
  const content = path.resolve(o.content);
  const gameFile = path.join(content, 'data', 'game.json');
  if (!fs.existsSync(gameFile)) fail(`${gameFile} does not exist: ${content} is not a game folder`);
  let game;
  try { game = JSON.parse(fs.readFileSync(gameFile, 'utf8')); } catch (e) { fail(`${gameFile}: ${e.message}`); }

  if (o.bundleOnly) {
    const file = path.join(path.resolve(o.out || content), 'dist', 'game.js');
    bundle(file);
    console.log(`build: ${path.relative(process.cwd(), file) || file}`);
    return;
  }
  if (!o.out) fail('--out <dir> is needed (or --bundle-only)');
  const out = path.resolve(o.out);
  // never wipe a folder that holds the sources
  const holds = (a, b) => a === b || b.startsWith(a + path.sep);
  for (const src of [content, ENGINE, path.dirname(ENGINE)]) if (holds(out, src)) fail(`--out ${out} would hold ${src}; choose another folder`);

  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  bundle(path.join(out, 'dist', 'game.js'), { ship: true, minify: !o.noMinify });
  fs.cpSync(path.join(ENGINE, 'vendor'), path.join(out, 'vendor'), { recursive: true });
  for (const rel of ENGINE_ASSETS) {
    const from = path.join(ENGINE, rel);
    if (!fs.existsSync(from)) fail(`the engine's own picture ${rel} is missing in ${ENGINE}`);
    fs.cpSync(from, path.join(out, rel), { recursive: true });
  }
  const ship = (from) => (f) => !leftOut(path.relative(from, f));
  if (fs.existsSync(path.join(content, 'assets'))) fs.cpSync(path.join(content, 'assets'), path.join(out, 'assets'), { recursive: true, filter: ship(content) });
  fs.cpSync(path.join(content, 'data'), path.join(out, 'data'), { recursive: true, filter: ship(content) });

  const page = fs.readFileSync(path.join(ENGINE, 'index-bundle.html'), 'utf8');
  if (!/<title>[^<]*<\/title>/.test(page)) fail(`${ENGINE}/index-bundle.html has no <title>`);
  const titled = page.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(game.title || 'Game')}</title>`);
  fs.writeFileSync(path.join(out, 'index-bundle.html'), titled);
  // --web (engine audit A3): the game folder's web/index.html (a site's own page: the test site's noindex and #boot loading screen) is
  // index.html, so a deploy needs no hand copy. Without it index.html is the bundle page, which the handheld (Powerboat) opens.
  const webPage = path.join(content, 'web', 'index.html');
  if (o.web && !fs.existsSync(webPage)) fail(`--web: ${webPage} does not exist`);
  fs.writeFileSync(path.join(out, 'index.html'), o.web ? fs.readFileSync(webPage, 'utf8') : titled);
  console.log(`build: ${game.title || 'game'} -> ${out}`);
}

main();
