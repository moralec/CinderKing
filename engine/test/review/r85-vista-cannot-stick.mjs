// Review 85 (engine audit E1, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): a picture with words cannot stick.
// systems/vista.js had no try/finally: when the words over a picture failed (a face that does not load, a page that does not fit)
// the full-screen picture stayed on the HUD layer and active() stayed true; in a wordless vista an unknown sound id left the vista's
// mode on top, every key dead. And talk.js aborted a page whose face failed to load, where the journal leaves the face out.
// Node: a stand-in engine for the vista; the card's talk stand-ins for the face. Run from the build folder.
import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {harness, load} from './_lib.mjs';
const T = harness('r85-vista-cannot-stick');
const V = await load('systems/vista.js');
function fakeEngine(vista) {
  const modes = [], live = new Set(), freed = [];
  let t = 0;
  const e = {
    content: { vistas: { vistas: { v: vista } } },
    screen: { loadImage: async () => {}, free: (k) => freed.push(k) },
    draw: { image: () => { const h = { move() {}, destroy() { live.delete(h); } }; live.add(h); return h; } },
    input: { push: (m) => modes.push(m), pop: (m) => { if (modes.at(-1) !== m) throw new Error('not the top mode: "' + (m && m.name) + '"'); modes.pop(); }, top: () => modes[modes.length - 1] },
    fx: { fade: async () => {} }, hud: { shown: true, show(v) { this.shown = v; } },
    clock: { now: () => t, after: async (ms) => { t += ms; } },
    audio: { sound: (id) => { throw new Error('unknown sound: "' + id + '"'); } },
  };
  return { e, modes, live, freed };
}
const base = { image: 'v.png', from: [0, 0], to: [10, 0], pan: 100, len: 400, fade_in: 10, fade_out: 10 };
// (a) the words over the picture fail
{
  const { e, modes, live, freed } = fakeEngine(base);
  modes.push({ name: 'walk' });
  const vista = V.createVista(e);
  const p = vista.play('v', { during: async () => { throw new Error('page does not fit the box'); } });
  for (let i = 0; i < 20 && !(modes.at(-1) && modes.at(-1).name === 'vista' && modes.length === 2 && modes.at(-1).press.toString().includes("'b'")); i++) await new Promise((r) => setTimeout(r, 1));
  modes.at(-1).press('a');
  let msg = ''; try { await p; } catch (x) { msg = x.message; }
  T.must(/does not fit/.test(msg), 'the words\' failure still reaches the caller (' + msg + ')');
  T.must(live.size === 0 && freed.includes('vista:v'), `the picture is gone and freed (${live.size} left, freed ${JSON.stringify(freed)})`);
  T.must(vista.active() === false, 'the vista is no longer active');
  T.must(modes.length === 1 && modes[0].name === 'walk' && e.hud.shown === true, `the walk is on top again with its HUD (${modes.map((m) => m.name)})`);
}
// (b) a wordless vista with an unknown sound
{
  const { e, modes, live } = fakeEngine({ ...base, sounds: [{ at: 0, id: 'no-such-sound' }] });
  modes.push({ name: 'walk' });
  const vista = V.createVista(e);
  let msg = ''; try { await vista.play('v'); } catch (x) { msg = x.message; }
  T.must(/unknown sound/.test(msg), 'the unknown sound is named (' + msg + ')');
  T.must(live.size === 0 && vista.active() === false, 'the picture is gone and the vista is not active');
  T.must(modes.length === 1 && modes[0].name === 'walk', `no vista mode is left on top, keys live (${modes.map((m) => m.name)})`);
}
// (c) talk: a face that fails to load is left out, the page still shown
{
  const {talkEngine, settle} = await import(pathToFileURL(path.resolve('test/fixtures/v2-talk-a/tests/talkfix.mjs')).href);
  const Tk = await load('systems/talk.js');
  const {engine} = await talkEngine();
  const load0 = engine.screen.loadImage.bind(engine.screen);
  engine.screen.loadImage = (k, u) => (String(k).startsWith('face:') ? Promise.reject(new Error('could not load image')) : load0(k, u));
  const talk = Tk.createTalk(engine);
  let failed = null;
  const p = talk.say(['There you are.'], 'orwyn', 'calm').catch((x) => { failed = x; });
  await settle();
  const top = engine.input.top();
  T.must(!failed && top && top.name === 'talk', `the page is shown without its face (${failed ? failed.message : top && top.name})`);
  if (top && top.name === 'talk') { engine.input.press('a'); await settle(); }
  await p;
  T.must(!failed && talk.open() === false, 'and A closes it as any page');
}
T.end();
