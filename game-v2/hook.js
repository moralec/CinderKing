// hook.js part 1: window.__game — the test suite reads the game only through here.

/**
 * Install window.__game so the test suite can read engine state without
 * reaching inside the engine itself (engine rule A10).
 */
export function installHook(engine) {
  window.__game = {};

  // `ready` — true once the first screen is drawn.
  Object.defineProperty(window.__game, 'ready', {
    get: function () { return engine.ready === true; },
    configurable: true,
  });

  // `idle` — true when the game waits for a key and nothing is moving.
  Object.defineProperty(window.__game, 'idle', {
    get: function () {
      if (!engine.ready) return false;
      if (engine.fx.fading()) return false;
      var top = engine.input.top();
      if (top && typeof top.busy === 'function' && top.busy()) return false;
      return true;
    },
    configurable: true,
  });

  // `mode` — the top mode's name, or null when no mode is pushed.
  Object.defineProperty(window.__game, 'mode', {
    get: function () {
      var top = engine.input.top();
      return top ? top.name : null;
    },
    configurable: true,
  });

  // `screen` — a fresh copy of {w, h, scale} from engine.screen.
  Object.defineProperty(window.__game, 'screen', {
    get: function () {
      var s = engine.screen;
      return { w: s.w, h: s.h, scale: s.scale };
    },
    configurable: true,
  });

  // `drawn()` — every text on screen, then every picture part.
  window.__game.drawn = function () {
    var texts = engine.text.drawn();
    var parts = engine.draw.drawn();
    var result = [];
    for (var i = 0; i < texts.length; i++) { result.push(texts[i]); }
    for (var j = 0; j < parts.length; j++) { result.push(parts[j]); }
    return result;
  };
}
