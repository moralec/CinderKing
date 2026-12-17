// engine.mjs - the engine still draws: the start screen's map is not blank.
//
//   engine.drawn      after New game the playfield is drawn (not one flat colour).
//
// The rounds 1-3 replay (engine.replay.*), the biome check (engine.zones) and the R4 checker (engine.r4) were retired with the
// old v0.7 build (game/, retired 15 Dec 2026): they measured the local-model benchmark's contract and the 36 generated zones.
import { blankWhy, AREA } from './lib/gate.mjs';

export default function (suite) {
  const calm = (t) => t.ev('window.__game.actions.setEncounters && window.__game.actions.setEncounters(false)');

  suite.test('engine.drawn', 'the start screen is drawn: the map is not blank', async (t) => {
    await t.play(); await calm(t); await new Promise((r) => setTimeout(r, 500));
    const s = await t.signature(...AREA), why = blankWhy(s);
    t.must(!why, `the map is not drawn on the start screen: ${why} in the playfield`);
    return `${s.bins} colours, spread ${s.sd.toFixed(0)}`;
  });
}
