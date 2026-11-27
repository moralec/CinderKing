// Review 5 (talk), r25: the real index.html starts when the game is served from a folder that is not the site's root (a web host,
// a page under /<repo>/): main.js loads every data file through screen.getJson, relative to the page, never from '/data/...'.
// Run from the build folder: node test/review/r25-subpath.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {harness} from './_lib.mjs';
const T = harness('r25-subpath');
const SUITE = process.env.CINDER_TESTS || '/home/moralec/Work/CinderKing/tests';
const D = await import(pathToFileURL(path.join(SUITE, 'lib', 'driver.mjs')).href);
const H = await import(pathToFileURL(path.join(SUITE, 'lib', 'harness.mjs')).href);
const dog = setTimeout(() => { console.log('FAIL r25-subpath: took too long'); process.exit(1); }, 60000);
const here = process.cwd(), server = await H.serve(path.dirname(here)), browser = await D.launch({width: 640, height: 480});
try {
  const page = await D.openPage(browser, `http://127.0.0.1:${server.port}/${path.basename(here)}/index.html`);
  const ok = await D.waitFor(page, '!!(window.__game && window.__game.ready)', 20000);
  T.must(ok, `the game is ready under /${path.basename(here)}/ (errors: ${page.errors.slice(0, 3).join(' | ')})`);
  T.must(ok && await D.evaluate(page, 'window.__game.player.map') === 'brindlemere', 'Rowan is on the start map');
} catch (e) { T.must(false, 'threw: ' + (e && e.message)); }
finally { await D.close(browser).catch(() => {}); await server.close(); clearTimeout(dog); }
T.end();
