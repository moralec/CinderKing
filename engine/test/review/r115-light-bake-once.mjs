// Review 115 (engine audit H5c, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the lights baked once. gfx/fx.js wrote the
// round light's falloff loop, the colour split and the bytes conversion twice (the moving field and the still map), and gfx/draw.js
// made a canvas texture from bytes twice (lightmap and the field's stamps); fx.js's header still said "part 1 of 2". Node: one of
// each; the light tests and the screenshots of the lit rooms show the light is the same. Run from the build folder.
import fs from 'node:fs'; import path from 'node:path'; import {harness} from './_lib.mjs';
const T = harness('r115-light-bake-once');
const fx = fs.readFileSync(path.resolve('gfx/fx.js'), 'utf8'), draw = fs.readFileSync(path.resolve('gfx/draw.js'), 'utf8');
const count = (s, re) => (s.match(re) || []).length;
T.must(count(fx, /Math\.hypot\(x - cx, y - cy\)/g) === 1, `fx.js: the round light's falloff is written once (${count(fx, /Math\.hypot\(x - cx, y - cy\)/g)})`);
T.must(count(fx, /new Uint8ClampedArray/g) === 1, `fx.js: the bytes conversion is written once (${count(fx, /new Uint8ClampedArray/g)})`);
T.must(count(fx, /n >> 16 & 255/g) === 1, `fx.js: the colour split is written once (${count(fx, /n >> 16 & 255/g)})`);
T.must(!/part 1 of 2/.test(fx), 'fx.js: the header no longer says "part 1 of 2"');
T.must(count(draw, /textures\.createCanvas/g) === 1, `draw.js: one canvas texture from bytes (${count(draw, /textures\.createCanvas/g)})`);
T.end();
