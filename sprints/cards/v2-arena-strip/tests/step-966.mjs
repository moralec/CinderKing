// step 966 (gfx/draw.js: mirrored pictures): node plans/v2-arena-strip/tests/step-966.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum A: a foe's frames are drawn facing one way and mirrored to face Rowan. draw.sprite and draw.image
// take opts.flip; a picture's handle has flip(on); drawn() lists flip: true for a mirrored part and leaves the key out otherwise.
// Run on a stand-in screen whose scene records what Phaser would be asked (setFlipX among the rest).
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-966: ${msg}`); } };
const J = JSON.stringify;
try {
  const { createDraw } = await import(pathToFileURL(path.resolve(process.cwd(), 'gfx/draw.js')).href);
  const made = [];
  const object = (x, y, key, frame) => { const o = { x, y, key, frame, flipX: false, flips: [], displayWidth: 32, displayHeight: 32, visible: true,
    setOrigin() {}, setAlpha() {}, setScale(s) { o.displayWidth = 32 * s; o.displayHeight = 32 * s; }, setFrame(n) { o.frame = n; },
    setFlipX(on) { o.flipX = on; o.flips.push(on); }, setCrop() {}, setVisible(v) { o.visible = v; }, setPosition(nx, ny) { o.x = nx; o.y = ny; }, destroy() { o.dead = true; } };
    made.push(o); return o; };
  const layers = {};
  const screen = { has: (k) => k === 'sheet' || k === 'pic',
    layer: (n) => (layers[n] ||= { list: [], add(g) { this.list.push(g); } }),
    scene: { add: { sprite: (x, y, k, f) => object(x, y, k, f), image: (x, y, k) => object(x, y, k),
      graphics: () => { const g = {}; for (const n of ['clear', 'setAlpha', 'fillStyle', 'fillRect', 'lineStyle', 'strokeRect', 'fillRoundedRect', 'strokeRoundedRect', 'setVisible', 'destroy', 'setPosition']) g[n] = () => g; return g; } },
      textures: { get: () => ({ has: (f) => Number.isInteger(f) && f >= 0 && f < 8 }) } } };
  const d = createDraw(screen);
  const plain = d.sprite('page', 'sheet', 1, 10, 20);
  must(made[0].flips.length === 0 || made[0].flipX === false, 'a sprite drawn without flip is not mirrored');
  const parts0 = d.drawn();
  must(parts0.length === 1 && !('flip' in parts0[0]), `drawn() lists a plain sprite as before, with no flip key (got ${J(parts0[0])})`);
  const m = d.sprite('page', 'sheet', 2, 50, 20, { flip: true, scale: 2 });
  must(made[1].flipX === true, 'opts.flip: true draws the sprite mirrored (setFlipX(true))');
  must(d.drawn()[1].flip === true && d.drawn()[1].x === 50 && d.drawn()[1].w === 64, `drawn() lists it with flip: true, in its own place and size (got ${J(d.drawn()[1])})`);
  must(typeof m.flip === 'function' && typeof plain.flip === 'function', "a sprite's handle has flip(on)");
  m.flip(false);
  must(made[1].flipX === false && !('flip' in d.drawn()[1]), 'flip(false) turns it back, and drawn() drops the key');
  plain.flip(true);
  must(made[0].flipX === true && d.drawn()[0].flip === true, 'flip(true) mirrors a sprite drawn plain');
  plain.frame(3);
  must(made[0].flipX === true && made[0].frame === 3, 'a new frame keeps the mirror');
  const im = d.image('page', 'pic', 0, 0, { flip: true });
  must(made[2].flipX === true && typeof im.flip === 'function', 'images take opts.flip and have flip(on) too');
  const r = d.rect('page', 0, 0, 4, 4, 0xffffff, 1);
  must(typeof r.flip !== 'function', 'a rect has no flip');
  plain.destroy(); plain.flip(false);
  must(made[0].flipX === true, 'flip on a destroyed handle does nothing');
} catch (x) { failed++; console.log(`FAIL step-966: ${x && x.stack || x}`); }
console.log(failed ? 'FAIL step-966' : 'PASS step-966'); process.exit(failed ? 1 : 0);
