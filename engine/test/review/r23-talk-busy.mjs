// Review 5 (talk), r23: the talk box is busy until its page is drawn (a portrait loading), so the hook's idle never says "waiting
// for a key" while an A would be dropped; say() refuses pages that are not a list. Node, the card's talk stand-ins.
// Run from the build folder: node test/review/r23-talk-busy.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {harness, load} from './_lib.mjs';
const T = harness('r23-talk-busy');
const {talkEngine, settle} = await import(pathToFileURL(path.resolve('test/fixtures/v2-talk-a/tests/talkfix.mjs')).href);
const Tk = await load('systems/talk.js');
const {engine} = await talkEngine();
const load0 = engine.screen.loadImage.bind(engine.screen); let release = null;
engine.screen.loadImage = (k, u) => new Promise((r) => { release = () => load0(k, u).then(r); });
const talk = Tk.createTalk(engine);
const p = talk.say(['There you are.'], 'orwyn', 'calm'); await settle();
const top = engine.input.top();
T.must(top && top.name === 'talk' && top.busy() === true, `while the portrait loads the talk mode is busy (busy ${top && top.busy()})`);
release(); await settle();
T.must(top.busy() === false, 'once the page is drawn it waits for A (busy false)');
engine.input.press('a'); await settle(); await p;
const q = talk.choose('Well?', ['Yes', 'No'], 'orwyn', 'calm'); await settle();
const top2 = engine.input.top();
T.must(top2 && top2.busy() === true, 'choose is busy while its portrait loads');
release(); await settle();
T.must(top2.busy() === false, 'and waits for a key once drawn');
engine.input.press('b'); await settle();
T.must(await q === 1, 'B picks the last reply');
let msg = ''; try { await talk.say('Hello', null, null); } catch (e) { msg = e.message; }
T.must(/not a list/.test(msg) && talk.open() === false, `say() with a string, not a list of pages, throws naming it (got "${msg}")`);
T.end();
