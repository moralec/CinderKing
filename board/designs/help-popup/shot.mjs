// shot.mjs: the real game showing Rowan's gear thought on the village map (base for the (i) help popup mockup).
// Run from game-v2/: node ../board/designs/help-popup/shot.mjs <out.png> [say|walk]
import { openReal } from '../../../game-v2/test/review/_game.mjs';
const [out, mode = 'say'] = process.argv.slice(2);
const g = await openReal({ width: 960, height: 720 });
await g.ev(`const e = __main.engine; e.walk.encounters(false); await e.walk.enter('brindlemere#rowan', null); return true;`);
await g.idle(4000); await g.press('ArrowDown'); await g.wait(400); await g.idle(4000);
if (mode === 'say') {
  g.ev(`__main.engine.runner.run([{say: ["Father's rapier, and I'm carrying it like a loaf of bread. I should wear it properly."], who: 'rowan', mood: 'calm'}]); return true;`);
  await g.wait(1500);
}
await g.D.screenshot(g.page, out); await g.close(); console.log('ok', out);
