// step 360 (copies): assets/people/rowan.png and rowan-0..7.png replaced by Rowan v2; a new game draws the hero from them
import fs from 'node:fs';
import path from 'node:path';
import { run, GAME, ASSETS } from './lib.mjs';
import { newGame, walk } from './hm.mjs';
const same = (rel, name) => fs.existsSync(path.join(GAME, rel)) && fs.readFileSync(path.join(GAME, rel)).equals(fs.readFileSync(path.join(ASSETS, name)));
run(360, { must: ['engine.drawn'], also: [] }, async (t) => {
  for (const n of ['rowan', 'rowan-0', 'rowan-1', 'rowan-2', 'rowan-3', 'rowan-4', 'rowan-5', 'rowan-6', 'rowan-7'])
    t.must(same(`assets/people/${n}.png`, `people/${n}.png`), `assets/people/${n}.png must be a copy of plans/ck143-rowan-face/assets/people/${n}.png`);
  await newGame(t);
  await walk(t, 'down');
  const h = await t.ev(`(() => { const p = G.scene && G.scene.player; if (!p) return null;
    const src = p.texture.getSourceImage(); return { key: p.texture.key, w: src.width, h: src.height, fw: p.frame.width, fh: p.frame.height }; })()`);
  t.must(h && /^ppl-rowan/.test(h.key), `in a new game the hero is drawn from a Rowan sheet (ppl-rowan...): drawn from ${JSON.stringify(h && h.key)}`);
  t.must(h && h.w === 480 && h.h === 48 && h.fw === 48 && h.fh === 48, `the hero's sheet is 480 x 48 in frames of 48 x 48 (it is ${JSON.stringify(h)})`);
});
