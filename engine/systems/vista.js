// systems/vista.js — the vistas (step 911; approved 30 Nov): a full-screen picture with no words that marks an important moment. It is
// wider (or taller) than the screen and pans slowly from `from` to `to`, eased in and out, while its sounds play at their times; the
// scene's overlay (the storm's rain and flashes, on the 'light' layer) falls over it, as it is drawn on 'over'. It fades in from black,
// fades out to black at its end, and A skips straight to that fade. The HUD is hidden while it shows. Data: content.vistas.vistas.

const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

/**
 * createVista(engine) -> {play(id): Promise<void>, active(): boolean}
 * play(id, {during}) throws on an unknown id; it resolves when the picture is gone (the screen is then black). With `during` (an
 * async function: the look's lines, the author 12 Dec: "his reflection has to overlap the painting, not shown after") the picture
 * fades in and is shown alone until A or B, stays still while `during` runs (the talk box is on the 'box' layer, above 'over'),
 * then fades out.
 */
export function createVista(engine) {
  let showing = false;

  async function play(id, { during = null } = {}) {
    const V = engine.content.vistas && engine.content.vistas.vistas && engine.content.vistas.vistas[id];
    if (!V) throw new Error('vista "' + id + '" not found');
    const key = 'vista:' + id;
    await engine.screen.loadImage(key, V.image);
    const [fx, fy] = V.from, [tx, ty] = V.to;
    // a picture with words is what Rowan sees up close (12 Dec): above the room's light map ('light'), on 'hud' (the HUD is hidden
    // while it shows); a wordless vista stays on 'over', under the scene's overlay (the storm's rain)
    const img = engine.draw.image(during ? 'hud' : 'over', key, -fx, -fy);
    showing = true;
    let skip = false;
    const mode = { name: 'vista', press(action) { if (action === 'a') skip = true; } };
    let wait = null;
    engine.input.push(mode);
    const hudWasShown = !!engine.hud;
    if (engine.hud) engine.hud.show(false);
    // engine audit E1: whatever fails (the words over the picture, a sound), the picture goes, its modes are popped and the HUD
    // comes back: before, a failure left the full-screen picture up, or the vista's mode on top with every key dead
    try {
      if (during) {
        // the author, 12 Dec: "you should look with full picture, then A the comment, and A or B to dismiss": the picture alone
        // first, until A (or B); then the words over it, A turning the pages and B closing them; then the fade
        await engine.fx.fade('in', V.fade_in);
        engine.input.pop(mode);
        await new Promise((resolve) => {
          wait = { name: 'vista', press(action) { if (action === 'a' || action === 'b') { engine.input.pop(wait); resolve(); } } };
          engine.input.push(wait);
        });
        await during();
        await engine.fx.fade('out', V.fade_out);
        return;
      }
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
    } finally {
      img.destroy();
      engine.screen.free(key);
      // each only while it is on top (input.pop throws otherwise): the picture's first mode is gone once it was looked at
      for (const m of [wait, mode]) if (m && engine.input.top() === m) engine.input.pop(m);
      if (hudWasShown && engine.input.top() && engine.input.top().name === 'walk') engine.hud.show(true);
      showing = false;
    }
  }

  return { play, active: () => showing };
}
