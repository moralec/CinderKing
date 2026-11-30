# Step 911: systems/vista.js, the vistas

Make the new file `systems/vista.js`. Change nothing else.

**Why:** the author, 30 Nov: a full-screen picture with no words marks an important moment; it pans slowly (approved mock-up).

**What to make:** a named export `createVista(engine)` returning `{play(id), active()}`.
- `play(id)`: `V = engine.content.vistas.vistas[id]` (shape: `plans/v2-vista/assets/vistas.json`); an unknown id throws an Error
  whose message names it.
- Load the picture: `engine.screen.loadImage('vista:' + id, V.image)`; draw it with `engine.draw.image('over', key, -from[0], -from[1])`.
- Push the mode `{name: 'vista', press}`: A skips (go straight to the fade out). Hide the HUD (`engine.hud.show(false)`).
- Start `engine.fx.fade('in', V.fade_in)` (do not wait for it before panning). Then every 16 ms (`await engine.clock.after(16)`),
  with `t` = ms since the start: move the picture to `-(from + (to - from) * ease(min(1, t / V.pan)))` on each axis, rounded, with
  `ease(k) = k < 0.5 ? 2k² : 1 - (-2k + 2)² / 2`; play each `V.sounds[i]` once when `t >= at` (`engine.audio.sound(id)`); stop
  when `t >= V.len - V.fade_out` or A was pressed.
- Then wait for the fade in, `await engine.fx.fade('out', V.fade_out)`, destroy the picture, `engine.screen.free(key)`, pop the mode;
  show the HUD again only when the mode on top is then 'walk'. Resolve (the screen stays black: the scene goes on from there).
- `active()`: true while a vista shows.

Rules: time only with `engine.clock`; draw only through `engine.draw`; no setTimeout, requestAnimationFrame, Phaser or document;
named exports only.

Test: `node plans/v2-vista/tests/step-911.mjs`

Reference (the whole file):

```js
// systems/vista.js — the vistas (step 911; approved 30 Nov): a full-screen picture with no words that marks an important moment. It is
// wider (or taller) than the screen and pans slowly from `from` to `to`, eased in and out, while its sounds play at their times; the
// scene's overlay (the storm's rain and flashes, on the 'light' layer) falls over it, as it is drawn on 'over'. It fades in from black,
// fades out to black at its end, and A skips straight to that fade. The HUD is hidden while it shows. Data: content.vistas.vistas.

const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

/**
 * createVista(engine) -> {play(id): Promise<void>, active(): boolean}
 * play(id) throws on an unknown id; it resolves when the picture is gone (the screen is then black).
 */
export function createVista(engine) {
  let showing = false;

  async function play(id) {
    const V = engine.content.vistas && engine.content.vistas.vistas && engine.content.vistas.vistas[id];
    if (!V) throw new Error('vista "' + id + '" not found');
    const key = 'vista:' + id;
    await engine.screen.loadImage(key, V.image);
    const [fx, fy] = V.from, [tx, ty] = V.to;
    const img = engine.draw.image('over', key, -fx, -fy);
    showing = true;
    let skip = false;
    const mode = { name: 'vista', press(action) { if (action === 'a') skip = true; } };
    engine.input.push(mode);
    const hudWasShown = !!engine.hud;
    if (engine.hud) engine.hud.show(false);

    const t0 = engine.clock.now();
    const played = new Set();
    const fadeIn = engine.fx.fade('in', V.fade_in);
    while (!skip) {
      const t = engine.clock.now() - t0;
      if (t >= V.len - V.fade_out) break;
      const k = ease(Math.min(1, t / V.pan));
      img.move(-Math.round(fx + (tx - fx) * k), -Math.round(fy + (ty - fy) * k));
      for (let i = 0; i < (V.sounds || []).length; i++) {
        const s = V.sounds[i];
        if (t >= s.at && !played.has(i)) { played.add(i); engine.audio.sound(s.id); }
      }
      await engine.clock.after(16);
    }
    await fadeIn;
    await engine.fx.fade('out', V.fade_out);
    img.destroy();
    engine.screen.free(key);
    engine.input.pop(mode);
    if (hudWasShown && engine.input.top() && engine.input.top().name === 'walk') engine.hud.show(true);
    showing = false;
  }

  return { play, active: () => showing };
}
```
