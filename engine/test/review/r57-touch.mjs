// The touch controls on a phone (the author, 10 Dec: "make the web version work on mobile in landscape mode and control overlays"):
// input.js's third source and touch.js's pad. A touch press reaches the top mode once, a held direction repeats like a held key,
// down() is true while held (Y held runs), letting go stops it; the pad reads the axis pushed furthest, none in the dead middle;
// the overlay is not wanted where the main pointer is not a finger. Run from the build folder: node test/review/r57-touch.mjs
import {harness, load} from './_lib.mjs';
import * as C from '../../config.js';
const T = harness('review-r57-touch');
const I = await load('input.js'); const TC = await load('touch.js');
const inp = I.createInput(C); const got = []; inp.push({name: 'rec', press: a => got.push(a)});
let pads = 0; inp.onPad = () => pads++;
inp.touchDown('a'); inp.touchDown('a'); inp.touchUp('a'); inp.touchUp('a');
T.must(JSON.stringify(got) === '["a"]', `a touch on A presses once, a second finger on it adds nothing (got ${JSON.stringify(got)})`);
T.must(pads === 1, `each touch press asks the audio to resume, as a pad press does (got ${pads})`);
got.length = 0;
inp.touchDown('y');
T.must(inp.down('y') === true, 'Y held by a finger is down (run)');
inp.touchUp('y');
T.must(inp.down('y') === false, 'and is not once let go');
got.length = 0;
inp.touchDown('right');
await new Promise(r => setTimeout(r, C.REPEAT_MS * 2 + 40)); inp.poll();
const held = got.length; inp.touchUp('right'); got.length = 0;
await new Promise(r => setTimeout(r, C.REPEAT_MS + 40)); inp.poll();
T.must(held >= 2, `a held direction repeats (got ${held} presses)`);
T.must(got.length === 0 && !inp.down('right'), `letting go stops it (got ${JSON.stringify(got)})`);
inp.touchDown('left'); inp.touchClear();
T.must(!inp.down('left'), 'touchClear lets go of everything');
T.must(T.throws(() => inp.touchDown('jump'), /unknown action/), 'an unknown action is refused');
const P = TC.padDirection;
T.must(P(0, 0, 100, 0.25) === null && P(20, 10, 100, 0.25) === null, 'the pad\'s middle is no direction');
T.must(P(60, 10, 100, 0.25) === 'right' && P(-60, 10, 100, 0.25) === 'left' && P(10, 60, 100, 0.25) === 'down' && P(10, -60, 100, 0.25) === 'up',
  'outside it, the axis pushed furthest');
T.must(TC.wantsTouch({matchMedia: () => ({matches: false})}) === false && TC.wantsTouch({matchMedia: () => ({matches: true})}) === true
  && TC.wantsTouch(undefined) === false, 'the overlay is wanted only where the main pointer is coarse');
T.end();
