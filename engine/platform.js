// platform.js: what the engine does for the place it runs in (engine audit H8: moved out of main.js, which keeps only the wiring):
// the page's loading screen (#boot), the first press that lets the audio run, and the handheld's Quit. Reads the page and globalThis
// only here.

// The page's loading screen, if it has one (#boot): its data-stage follows the start (screen, content, ready) for the page to show.
export function bootStage(stage) {
  const el = typeof document !== 'undefined' && document.getElementById('boot');
  if (el) el.dataset.stage = stage;
}

// With a loading screen, wait for the first tap, key or pad press, then let the audio run and take the screen away. Nothing is
// pushed on the input yet, so that press reaches no mode.
export function startGate(screen, input) {
  const el = typeof document !== 'undefined' && document.getElementById('boot');
  if (!el) return Promise.resolve();
  bootStage('ready');
  return new Promise((resolve) => {
    const padWas = input.onPad;
    const go = () => {
      window.removeEventListener('keydown', go, true);
      window.removeEventListener('pointerdown', go, true);
      input.onPad = padWas;
      const sm = screen.scene && screen.scene.sound;
      if (sm && sm.context && sm.context.state === 'suspended') sm.context.resume().catch(() => {});
      el.remove();
      resolve();
    };
    window.addEventListener('keydown', go, true);
    window.addEventListener('pointerdown', go, true);
    input.onPad = () => { if (padWas) padWas(); go(); };
  });
}

// Quit (the author, 30 Nov: "Most games have an exit and we do not have that"): on the handheld (Powerboat, which gives the page
// window.close) the Start menu ends with Quit; it asks first (B is "Not now"), then closes the game back to the handheld's menu. A
// browser tab cannot close itself, so there the entry is not shown. Words: texts.quit, texts.menu.quit, texts.menu_help.quit.
export function installQuit(engine) {
  if (globalThis.__powerboat && engine.content.texts.quit) {
    const M = engine.content.layouts.menu, grow = M.gap;
    if (!M.entries.includes('quit')) {
      M.entries = [...M.entries, 'quit'];
      M.panel = [M.panel[0], M.panel[1], M.panel[2], M.panel[3] + grow];
      M.list = [M.list[0], M.list[1], M.list[2], M.list[3] + grow];
    }
    engine.pages.openQuit = async (e) => {
      const q = e.content.texts.quit;
      if ((await e.talk.choose(q.ask, [q.yes, q.no])) === 0) globalThis.close();
    };
  }
}
