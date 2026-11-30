// step 343 (copies + data): assets/paint/crypt.png, assets/paint/crypt-over.png, data/paint.json - the crypt is drawn from its painting;
// then the Restless Crypt played end to end with the keys: Maren, Brother Tobin, the chest, the gate, the crypt, the Gravecaller, back
// up the stair, the bell to Maren
import { run } from './lib.mjs';
import { same, newGame, at, walk, path_, press, quest, talkTo, upToGate, TO_THRONE, THRONE_TO_STAIR } from './crypt.mjs';
run(343, { must: ['engine.drawn'], also: ['data.reachable', 'ui.doors', 'ui.defeat.home', 'ui.flee.boss'] }, async (t) => {
  t.must(same('assets/paint/crypt.png', 'crypt.png'), 'assets/paint/crypt.png must be a copy of plans/ck74-crypt-floor1/assets/crypt.png');
  t.must(same('assets/paint/crypt-over.png', 'crypt-over.png'), 'assets/paint/crypt-over.png must be a copy of plans/ck74-crypt-floor1/assets/crypt-over.png');
  const P = t.json('data/paint.json');
  t.must(P.maps && P.maps.crypt && P.maps.crypt.image === 'assets/paint/crypt.png' && P.maps.crypt.over === 'assets/paint/crypt-over.png',
    `data/paint.json: maps.crypt must be {"image": "assets/paint/crypt.png", "over": "assets/paint/crypt-over.png"} (now ${JSON.stringify(P.maps && P.maps.crypt)})`);
  t.must(P.maps.town && P.maps.town.image === 'assets/paint/town.png', 'data/paint.json: maps.town must stay as it was');
  await newGame(t);
  await upToGate(t);
  await walk(t, 'up');
  let w = await at(t);
  t.must(w === 'crypt 11,3', `up through the open gate: into the crypt at 11,3 (the hero is on ${w})`);
  // the crypt is drawn from its painting, the tiles hidden, the over picture above the hero
  const pv = await t.ev(`(() => { const sc = G.scene; return { paint: sc.paint && sc.paint.texture.key, over: sc.paintOver && sc.paintOver.texture.key,
    tiles: sc.children.list.filter(c => c.type === 'TilemapLayer' && c.visible).length, size: sc.paint ? [sc.paint.width, sc.paint.height] : null,
    above: sc.paintOver && sc.player ? sc.paintOver.depth > sc.player.depth : null }; })()`);
  t.must(pv.paint === 'paint-crypt', `in the crypt the map is drawn from its painting (paint-crypt): drawn from ${JSON.stringify(pv.paint)}`);
  t.must(pv.size && pv.size[0] === 384 && pv.size[1] === 256, `the crypt's painting is 384 x 256, 24 x 16 tiles (it is ${JSON.stringify(pv.size)})`);
  t.must(pv.over === 'paint-crypt-over' && pv.above, `the crypt's over picture (paint-crypt-over) is drawn above the hero (over ${JSON.stringify(pv.over)}, above ${pv.above})`);
  t.must(pv.tiles === 0, `the crypt's tiles are hidden under the painting (${pv.tiles} tile layer(s) still shown)`);
  // the Gravecaller, with the keys
  await path_(t, TO_THRONE);
  w = await at(t); t.must(w === 'crypt 5,5', `from the stair to the throne: crypt 5,5 (the hero is on ${w})`);
  await t.arrow('up', 120);
  let r = await press(t), q = await quest(t);
  t.must(r.fought && q.stage === 5, `A on the Gravecaller in front of his throne: a fight, then stage 5 (fought ${r.fought}, stage ${q.stage}); it said ${JSON.stringify(r.pages[0] || '')}`);
  // back to the stair and up it, out into Thornwood
  await path_(t, THRONE_TO_STAIR);
  w = await at(t); t.must(w === 'crypt 11,3', `from the throne back to the foot of the stair: crypt 11,3 (the hero is on ${w})`);
  await walk(t, 'up');
  w = await at(t); t.must(w === 'forest 27,14', `up the stair: out of the crypt into Thornwood at 27,14 (the hero is on ${w})`);
  // the bell to Maren
  const g0 = (await t.state()).gold;
  r = await talkTo(t, 'giver'); q = await quest(t);
  t.must(q.status === 'done' || q.stage > 5, `the bell taken back to Elder Maren ends the Restless Crypt (stage ${q.stage}, status ${q.status}); she said ${JSON.stringify(r.pages[0] || '')}`);
  t.must((await t.state()).gold > g0, 'the Restless Crypt paid no gold');
  t.must(!(await t.ev(`window.__game.inventory.includes("Gravecaller's Bell")`)), "Elder Maren took the Gravecaller's Bell");
});
