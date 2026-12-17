// Review 84 (engine audit D6, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): startup loads at once. core/content.js
// awaited each of its ~20 files in turn (the files, the SRD's three, the packs); main.js awaited the world, the vistas and the
// animals one after another; systems/animals.js loaded its sheets one by one and the game waited for them before the title. Now each
// group is asked for together (an error still names its file), and the animals' sheets load behind the title: the herds appear
// once they are in. The time to the title at 100 ms a request is measured by tools/perf/probe.mjs (in the round's tick).
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const { loadContent } = await imp('core/content.js');
const later = (ms) => new Promise((r) => setTimeout(r, ms));
// (a) content: how many requests are in flight at once
let now = 0, most = 0, asked = 0;
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8'));
await loadContent(async (p) => { asked++; now++; most = Math.max(most, now); await later(20); now--; return read(p); });
must(most >= 10, 'loadContent asks for its files together: ' + most + ' at once of ' + asked);
// an error still names its file
let msg = '';
try { await loadContent(async (p) => { await later(5); if (p.endsWith('texts.json')) throw new Error('404'); return read(p); }); } catch (e) { msg = e.message; }
must(/texts\.json/.test(msg), 'a file that fails is named (' + msg + ')');
// (b) the animals' sheets: together, and the herds wait for them
const { createAnimals } = await imp('systems/animals.js');
let sheetsNow = 0, sheetsMost = 0, drawn = 0;
const fake = {
  screen: { loadSheet: async () => { sheetsNow++; sheetsMost = Math.max(sheetsMost, sheetsNow); await later(30); sheetsNow--; } },
  map: { current: () => ({ id: 'm' }), toScreen: () => ({ x: 0, y: 0 }) },
  clock: { now: () => 0 }, actors: { where: () => null }, content: { cast: { hero: { id: 'h' } } },
  draw: { sprite: () => { drawn++; return { move() {}, frame() {}, depth() {}, destroy() {} }; } },
};
const kinds = { a: { sheet: 'a.png', w: 16, h: 16 }, b: { sheet: 'b.png', w: 16, h: 16 }, c: { sheet: 'c.png', w: 16, h: 16 } };
const A = createAnimals(fake, { kinds, herds: [] });
const p = A.load();
let threw = '';
try { A.update(); } catch (e) { threw = e.message; }
must(!threw, 'update before the sheets are in does not throw (' + threw + ')');
await p;
must(sheetsMost === 3, 'the three sheets load together (' + sheetsMost + ' at once)');
// (c) main.js no longer waits for the animals' sheets before the title, and reads world, vistas and animals together
const main = fs.readFileSync(path.join(ROOT, 'engine/main.js'), 'utf8');
must(!/await engine\.animals\.load\(\)/.test(main), 'main.js does not await the animals\' sheets before the title');
must(/Promise\.all\(\[\s*worldFile/.test(main), 'main.js asks for the world, the vistas and the animals together');
console.log(ok ? 'PASS r84-startup-at-once' : 'FAIL r84-startup-at-once');
process.exit(ok ? 0 : 1);
