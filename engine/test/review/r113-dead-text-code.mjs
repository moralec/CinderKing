// Review 113 (engine audit H5a, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): dead code in the text drawing. talk.js
// walked every earlier row for a bracket state it then threw away, kept a row-x helper whose branches all gave wide_x, and moved
// along a line by 8 px a letter instead of measuring; textfit.js worked out a row limit it never used and wrote its sentence
// pattern twice; parts.js kept textBlock, which nothing calls, and worked out bar's fill twice. Node: none of it is left, and bar
// still fills as before. Run from the build folder.
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('r113-dead-text-code');
const src = (f) => fs.readFileSync(path.resolve(f), 'utf8');
const talk = src('systems/talk.js'), fit = src('core/textfit.js'), parts = src('pages/parts.js');
T.must(!/rowXForIndex|faceW|for \(let r = 0; r < i; r\+\+\)/.test(talk), 'talk.js: no row-x helper, no unused face width, no walk over earlier rows');
T.must(!/seg\.length \* 8/.test(talk), 'talk.js: words are measured, not counted at 8 px a letter');
T.must((fit.match(/\[\^\.!\?\]\+\[\.!\?\]\+/g) || []).length === 1, 'textfit.js: the sentence pattern is written once');
T.must(!/const limit = isFirstWord/.test(fit), 'textfit.js: no row limit worked out and dropped');
T.must(!/textBlock/.test(parts), 'parts.js: no textBlock');
T.must((parts.match(/Math\.round\(w \* p(art)?\)/g) || []).length === 1, "parts.js: bar's fill worked out once");
const PA = await load('pages/parts.js');
const E = await import(pathToFileURL(path.resolve('test/fixtures/v2-items-card/tests/engine.mjs')).href);
const e = await E.mkEngine();
const before = e.draw.drawn().length;
const b = PA.bar(e, [10, 10, 40, 4], 5, 10, '#ff0000');
const fills = () => e.draw.drawn().slice(before).filter((r) => r.h === 4).map((r) => r.w);
T.must(JSON.stringify(fills()) === '[40,20]', `bar: back 40 px, fill 20 at 5 of 10 (${JSON.stringify(fills())})`);
b.set(10, 10); T.must(fills().includes(40) && !fills().includes(20), `bar.set(10, 10) fills it (${JSON.stringify(fills())})`);
T.end();
