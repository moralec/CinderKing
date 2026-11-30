// step 910 (pages/controls.js, pages/title.js: the Controls page): node plans/v2-controls-page/tests/step-910.mjs (build folder; exit 0 = pass)
// The author, 30 Nov: "we need to make that controls page nicer"; "lets use the circular A and B buttons like in the prologue" (the
// cover's cream disc by "Continue..."); on the mock-up (https://claude.ai/artifact/7Y4ucEkz2GfYDabpvyM4jm): "The design of the
// control panel is good". The title's Controls opens it; one row per button: its sign, what it does, its keys as caps; B closes it.
import fs from 'node:fs'; import path from 'node:path';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-910: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-910: no answer in 120 s'); process.exit(1); }, 120000);
if (!fs.existsSync(path.resolve(process.cwd(), 'pages/controls.js'))) { console.log('FAIL step-910: pages/controls.js is missing'); process.exit(1); }
const data = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-controls-page/assets/controls.json'), 'utf8'));
const L = data.layouts.controls, T = data.texts.controls_page;
const g = await openReal({ newGame: false });
const J = (x) => JSON.stringify(x);
try {
  await g.ev(`const e = __main.engine, d = ${J(data)}; e.content.layouts.controls = e.content.layouts.controls || d.layouts.controls;
    e.content.texts.controls_page = e.content.texts.controls_page || d.texts.controls_page; localStorage.clear(); return 1`);
  must(await g.waitFor('window.__game && window.__game.mode === "title" && window.__game.idle', 15000), 'set-up: the title is up');
  // no save: New game, Controls, Credits; Controls is the second
  await g.press('ArrowDown'); await g.wait(200); await g.press('Space'); await g.wait(600);
  must(await g.ev(`return __main.engine.input.top().name`) === 'page:controls', `the title's Controls opens mode page:controls (got ${await g.ev(`return __main.engine.input.top().name`)})`);
  const ts = await g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'page')`);
  const at = (s) => ts.filter((t) => t.text === s);
  const boxes = await g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page' && d.kind === 'box')`);
  const rects = await g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page' && d.kind === 'rect')`);
  must(!ts.some((t) => /Keyboard|Game pad/.test(t.text)), 'the old table (Keyboard / Game pad columns) is gone');
  must(at(T.heading).some((t) => t.x === L.heading[0] && t.y === L.heading[1]), `the heading "${T.heading}" at ${J(L.heading)}`);
  must(rects.some((r) => r.x === L.ribbon[0] && r.y === L.ribbon[1] && r.w === L.ribbon[2] && r.h === L.ribbon[3]), 'the red ribbon, as on the cover');
  must(rects.some((r) => r.x === L.rule[0] && r.y === L.rule[1] && r.h === L.rule[3]), 'the thin rule, as on the cover');
  T.rows.forEach((row, i) => {
    const y = L.rows.y + i * L.rows.step;
    const what = at(row.what)[0];
    must(what && what.y === y + L.what.dy, `row ${i + 1}: "${row.what}" at y ${y + L.what.dy} (got ${what && what.y})`);
    if (row.sign === 'disc' || row.sign === 'pill') {
      const b = boxes.find((d) => d.x === L.rows.x && d.y === y && d.h === L.sign.size);
      must(b && (row.sign === 'pill' ? b.w > L.sign.size : b.w === L.sign.size), `row ${i + 1}: a cream ${row.sign} at (${L.rows.x}, ${y}) (got ${J(b)})`);
      must(at(row.mark).some((t) => b && t.x >= b.x && t.x + t.w <= b.x + b.w && t.y > b.y && t.y < b.y + b.h), `row ${i + 1}: "${row.mark}" sits inside its ${row.sign}`);
      if (what && b) must(what.x === b.x + b.w + L.what.gap, `row ${i + 1}: the words start ${L.what.gap} px after the sign (x ${b.x + b.w + L.what.gap}, got ${what.x})`);
    } else {
      must(rects.filter((r) => r.y >= y && r.y + r.h <= y + L.sign.size && r.x >= L.rows.x && r.x + r.w <= L.rows.x + L.sign.size).length >= 2, `row ${i + 1}: the d-pad's cross (two bars)`);
    }
    for (const k of [...row.keys, ...row.pad]) {
      const cap = at(k).find((t) => t.y === y + L.keys.dy + L.keys.cap.text_dy && boxes.some((d) => t.x >= d.x && t.x + t.w <= d.x + d.w && d.y === y + L.keys.dy && d.h === L.keys.cap.h));
      must(cap, `row ${i + 1}: the key "${k}" in a cap at y ${y + L.keys.dy}`);
    }
    const kw = ts.find((t) => t.text === T.keys && t.y === y + L.keys.dy + L.keys.cap.text_dy), pw = ts.find((t) => t.text === T.pad && t.y === y + L.keys.dy + L.keys.cap.text_dy);
    must(kw && pw && kw.x < pw.x, `row ${i + 1}: "${T.keys}" (keyboard) then "${T.pad}"`);
  });
  must(boxes.some((d) => d.x === L.back.disc[0] && d.y === L.back.disc[1]) && at(T.back).some((t) => t.x === L.back.at[0]), 'the corner says (B) Back');
  must(ts.every((t) => t.x >= 0 && t.x + t.w <= 320), 'nothing runs off the screen');
  // B closes it, back on the title
  await g.press('Escape'); await g.wait(500);
  must(await g.ev(`return __main.engine.input.top().name`) === 'title', 'B closes it, back to the title');
  must(!(await g.texts()).includes(T.rows[0].what), 'and the page is gone');
} catch (x) { failed++; console.log(`FAIL step-910: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/controls.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
if (/Phaser|document\.|setTimeout|export default/.test(src) || /"(Talk|Keys|Controls)/.test(src)) { failed++; console.log('FAIL step-910: pages/controls.js draws through the engine and takes its words from texts.controls_page'); }
console.log(failed ? 'FAIL step-910' : 'PASS step-910'); process.exit(failed ? 1 : 0);
