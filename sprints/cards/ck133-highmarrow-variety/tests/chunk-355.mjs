// step 355 (copies): assets/paint/highmarrow.png, assets/paint/highmarrow-over.png replaced - Highmarrow drawn from its new
// painting; then up from Thornwood into the town and into the Loremistress's tower, with the keys
import { run } from './lib.mjs';
import { same, newGame, go, at, walk, path_, UP } from './hm.mjs';
run(355, { must: ['engine.drawn'], also: ['data.reachable', 'ui.doors'] }, async (t) => {
  t.must(same('assets/paint/highmarrow.png', 'highmarrow.png'), 'assets/paint/highmarrow.png must be a copy of plans/ck133-highmarrow-variety/assets/highmarrow.png');
  t.must(same('assets/paint/highmarrow-over.png', 'highmarrow-over.png'), 'assets/paint/highmarrow-over.png must be a copy of plans/ck133-highmarrow-variety/assets/highmarrow-over.png');
  const P = t.json('data/paint.json');
  t.must(P.maps && P.maps.highmarrow && P.maps.highmarrow.image === 'assets/paint/highmarrow.png' && P.maps.highmarrow.over === 'assets/paint/highmarrow-over.png',
    `data/paint.json must not change: maps.highmarrow is still {"image": "assets/paint/highmarrow.png", "over": "assets/paint/highmarrow-over.png"} (now ${JSON.stringify(P.maps && P.maps.highmarrow)})`);
  t.must(P.maps.town && P.maps.town.image === 'assets/paint/town.png' && P.maps.crypt && P.maps.crypt.image === 'assets/paint/crypt.png', 'data/paint.json must not change: maps.town and maps.crypt as they were');
  await newGame(t);
  await go(t, 'forest', 8, 1); await walk(t, 'up');
  let w = await at(t); t.must(w === 'highmarrow 31,46', `up from Thornwood: Highmarrow 31,46 (he is on ${w})`);
  const pv = await t.ev(`(() => { const sc = G.scene; return { paint: sc.paint && sc.paint.texture.key, over: sc.paintOver && sc.paintOver.texture.key,
    tiles: sc.children.list.filter(c => c.type === 'TilemapLayer' && c.visible).length, size: sc.paint ? [sc.paint.width, sc.paint.height] : null,
    above: sc.paintOver && sc.player ? sc.paintOver.depth > sc.player.depth : null }; })()`);
  t.must(pv.paint === 'paint-highmarrow', `in Highmarrow the map is drawn from its painting (paint-highmarrow): drawn from ${JSON.stringify(pv.paint)}`);
  t.must(pv.size && pv.size[0] === 1024 && pv.size[1] === 768, `Highmarrow's painting is 1024 x 768, 64 x 48 tiles (it is ${JSON.stringify(pv.size)})`);
  t.must(pv.over === 'paint-highmarrow-over' && pv.above, `Highmarrow's over picture is drawn above the hero (over ${JSON.stringify(pv.over)}, above ${pv.above})`);
  t.must(pv.tiles === 0, `Highmarrow's tiles are hidden under the painting (${pv.tiles} tile layer(s) still shown)`);
  // up the road into the town, then to the Loremistress's tower and in
  await path_(t, UP);
  w = await at(t); t.must(w === 'highmarrow 31,24', `up the road into the town: highmarrow 31,24 (he is on ${w})`);
  await path_(t, [['up', 6], ['right', 5], ['up', 2], ['right', 5]]);
  w = await at(t); t.must(w === 'highmarrow 41,16', `along the lane to the Loremistress's tower: highmarrow 41,16 (he is on ${w})`);
  await walk(t, 'up');
  w = await at(t); t.must(w.startsWith('quill-hall '), `up through the tower's door: into the Loremistress's Hall (he is on ${w})`);
});
