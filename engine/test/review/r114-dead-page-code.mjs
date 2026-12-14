// Review 114 (engine audit H5b, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): dead code in the pages. A page that redraws
// a part (old.destroy(); fresh = group(); g.add(fresh)) piled the destroyed groups up in its page group on every press (the item
// screen, Gear, the reader); the title added its rows to its group as well as its own list; the journal drew an empty back-key
// label; loot passed a back text nothing reads; Gear loaded Rowan's sheet under a second name, a second texture of one picture.
// Node: a page group stays small over 200 redraws, the rest is gone. Run from the build folder.
import fs from 'node:fs'; import path from 'node:path'; import {load, harness} from './_lib.mjs';
const T = harness('r114-dead-page-code');
const PA = await load('pages/parts.js');
const g = PA.group(); let part = PA.group(); g.add(part);
let destroyed = 0; const h = () => ({ destroy() { destroyed++; } });
for (let i = 0; i < 200; i++) { part.destroy(); part = PA.group(); g.add(part); part.add(h()); }
const n = typeof g.size === 'function' ? g.size() : 'no size()';
T.must(n === 1, `a page group holds one live part after 200 redraws, not 200 dead ones (${n})`);
g.destroy();
T.must(destroyed === 200, `every handle is destroyed once (${destroyed})`);
const kept = PA.group(); const inner = PA.group(); kept.add(inner); inner.destroy(); inner.add(h()); kept.add(PA.group());
kept.destroy(); T.must(destroyed === 201, 'a part destroyed and then drawn into again is still destroyed with its page');
const src = (f) => fs.readFileSync(path.resolve(f), 'utf8');
T.must(!/back_key/.test(src('pages/menu.js')), 'the journal draws no back-key label');
T.must(!/back: T\.close/.test(src('pages/loot.js')), 'loot passes no back text');
T.must(!/g\.add\(h\);\s*\n\s*entryHandles\.push/.test(src('pages/title.js')), "the title's rows are not in its group as well");
T.must(/key: 'sheet:' \+/.test(src('pages/gear.js')), "Gear draws Rowan from the walk's sheet name");
T.end();
