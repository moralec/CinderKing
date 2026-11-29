// step 875 (core/story.js: thingsOn draws sprite_used once the thing is used): node plans/v2-opened/tests/step-875.mjs
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-875: ${msg}`); } };
const f = path.resolve(process.cwd(), 'core/story.js');
if (!fs.existsSync(f)) { console.log('FAIL step-875: core/story.js is missing'); process.exit(1); }
const { thingsOn } = await import(pathToFileURL(f).href);
const J = (x) => JSON.stringify(x);
const pack = { quests: [], things: [
  { id: 'crate-a', at: 'v#a', sprite: 'containers:crate', sprite_used: 'containers:crate-open', says: [{ once: true, pages: ['x'] }] },
  { id: 'plain', at: 'v#b', sprite: 'keepsakes:stone' },
  { id: 'gone', at: 'v#c', sprite: 'containers:box', sprite_used: 'containers:box-open', show: ['not:used:gone'] },
  { id: 'other-map', at: 'w#a', sprite: 'containers:barrel', sprite_used: 'containers:barrel-open' },
] };
const st = (used) => ({ used, flags: [], quests: {}, bag: {}, notes: {}, seen: { ids: [] } });
try {
  let r = thingsOn(pack, 'v', st([]));
  must(J(r.map((t) => t.id)) === J(['crate-a', 'plain', 'gone']), `the things of map v in pack order (got ${J(r.map((t) => t.id))})`);
  must(r[0].sprite === 'containers:crate' && r[0].solid === true, `before it is used the crate shows its own sprite and is solid (got ${J(r[0])})`);
  r = thingsOn(pack, 'v', st(['crate-a', 'plain']));
  must(r[0].sprite === 'containers:crate-open' && r[0].solid === true, `once used it shows sprite_used and stays solid (got ${J(r[0])})`);
  must(r[1].sprite === 'keepsakes:stone' && r[1].solid === true, `a used thing with no sprite_used keeps its sprite (got ${J(r[1])})`);
  r = thingsOn(pack, 'v', st(['gone']));
  must(r[2].sprite === null && r[2].solid === false, `a hidden thing still has no sprite and is not solid, used or not (got ${J(r[2])})`);
  must(r[0].spot === 'a' && r[0].id === 'crate-a', 'id and spot unchanged');
} catch (x) { failed++; console.log(`FAIL step-875: ${x && x.stack || x}`); }
console.log(failed ? 'FAIL step-875' : 'PASS step-875'); process.exit(failed ? 1 : 0);
