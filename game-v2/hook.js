// hook.js part 1: window.__game — the test suite reads the game only through here.
// part 2 (step 607): player, dialogueOpen, flags, quests, start, blocked, actions.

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

  // `player` — {x, y, map, facing} from engine.state.at (new copy each time).
  Object.defineProperty(window.__game, 'player', {
    get: function () {
      var a = engine.state.at;
      return { x: a.x, y: a.y, map: a.map, facing: a.facing };
    },
    configurable: true,
  });

  // `dialogueOpen` — true while the conversation box is open.
  Object.defineProperty(window.__game, 'dialogueOpen', {
    get: function () {
      if (!engine.talk) return false;
      return engine.talk.open();
    },
    configurable: true,
  });

  // `flags` — a new copy of engine.state.flags.
  Object.defineProperty(window.__game, 'flags', {
    get: function () {
      return engine.state.flags ? engine.state.flags.slice() : [];
    },
    configurable: true,
  });

  // `quests` — a deep copy of engine.state.quests.
  Object.defineProperty(window.__game, 'quests', {
    get: function () {
      if (!engine.state.quests) return {};
      var out = {};
      for (var k in engine.state.quests) {
        if (Object.prototype.hasOwnProperty.call(engine.state.quests, k)) {
          out[k] = { stage: engine.state.quests[k].stage, done: engine.state.quests[k].done };
        }
      }
      return out;
    },
    configurable: true,
  });

  // `start` — a deep copy of engine.content.game.start.
  Object.defineProperty(window.__game, 'start', {
    get: function () {
      return JSON.parse(JSON.stringify(engine.content.game.start));
    },
    configurable: true,
  });

  // `blocked(x, y)` — true when Rowan cannot step onto that cell.
  window.__game.blocked = function (x, y) {
    if (engine.map && engine.map.solid(x, y)) return true;
    if (engine.actors) {
      var actor = engine.actors.at(x, y);
      if (actor && actor.solid && actor.id !== 'rowan') return true;
    }
    return false;
  };

  // `actions` — set-ups for tests.
  window.__game.actions = {
    setFlag: function (flag) {
      if (!engine.state.flags.includes(flag)) {
        engine.state.flags.push(flag);
      }
      return engine.walk.refresh();
    },
    setQuest: function (id, stage) {
      if (stage === 'done') {
        if (!engine.state.quests[id]) {
          engine.state.quests[id] = { stage: 0, done: true };
        } else {
          engine.state.quests[id].done = true;
        }
      } else if (stage === 'off') {
        delete engine.state.quests[id];
      } else if (typeof stage === 'number') {
        engine.state.quests[id] = { stage: stage, done: false };
      } else {
        throw new Error('unknown quest stage: "' + stage + '"');
      }
      return engine.walk.refresh();
    },
  };
}
