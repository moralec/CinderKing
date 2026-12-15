// Review 121 (engine audit H8a, 15 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): main.js holds the wiring only. Its
// 170-line table of script commands is systems/handlers.js; the page's loading screen (#boot), the first-press gate and the
// handheld's Quit (which grew the Start menu by one row) are platform.js. Node: the pieces are where they belong and behave: Quit is
// added on the handheld only, once, and grows the panel and list by the menu's gap; with no page the gate lets the game go at once.
import fs from 'node:fs'; import path from 'node:path'; import {load, harness} from './_lib.mjs';
const T = harness('r121-main-wiring-only');
const src = (f) => fs.readFileSync(path.resolve(f), 'utf8');
const main = src('main.js');
T.must(!/export function buildHandlers/.test(main) && /from '\.\/systems\/handlers\.js'/.test(main), 'main.js builds the runner from systems/handlers.js, not its own table');
T.must(!/__powerboat/.test(main) && !/getElementById\('boot'\)/.test(main), 'main.js reads neither the handheld nor the page\'s #boot');
T.must(main.split('\n').length < 400, `main.js is wiring (${main.split('\n').length} lines; was 545)`);
let H = null, P = null; try { H = await load('systems/handlers.js'); P = await load('platform.js'); } catch (e) { T.must(false, 'handlers.js and platform.js load: ' + e.message); }
if (H && P) {
  const h = H.buildHandlers({ pages: {}, content: {}, state: {}, config: {} });
  for (const w of ['say', 'place', 'move', 'battle', 'set-flag', 'give', 'heal']) T.must(typeof h[w] === 'function', `handlers.js has "${w}"`);
  const mk = () => ({ content: { texts: { quit: { ask: 'Quit?', yes: 'Yes', no: 'Not now' } }, layouts: { menu: { gap: 12, entries: ['bag', 'save'], panel: [0, 0, 100, 50], list: [4, 4, 90, 40] } } }, pages: {} });
  const off = mk(); delete globalThis.__powerboat; P.installQuit(off);
  T.must(!off.content.layouts.menu.entries.includes('quit') && !off.pages.openQuit, 'in a browser tab: no Quit');
  const on = mk(); globalThis.__powerboat = true; P.installQuit(on); P.installQuit(on); delete globalThis.__powerboat;
  const M = on.content.layouts.menu;
  T.must(M.entries.join() === 'bag,save,quit' && M.panel[3] === 62 && M.list[3] === 52 && typeof on.pages.openQuit === 'function', `on the handheld: Quit once, panel and list one gap taller (${M.entries} ${M.panel} ${M.list})`);
  let went = false; await P.startGate({}, {}).then(() => { went = true; });
  T.must(went, 'with no #boot the start gate lets the game go at once');
  P.bootStage('ready');
  T.must(true, 'bootStage without a page does nothing');
}
T.end();
