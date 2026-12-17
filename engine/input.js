// input.js part 1+2: the stack of modes, keys, and held-arrow repeat (page D35).
// No imports; config is passed in. Works in Node with no window.

/** The action names the game recognises: the seven of D35, `map` (design map-screen: the map on X) and `y` (held: run). */
const ACTIONS = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'map', 'y'];

/** Non-direction actions that never repeat when held. */
const NO_REPEAT = new Set(['a', 'b', 'start', 'map', 'y']);

/**
 * createInput(config) — returns the input API object.
 * config is accepted so every part can read KEYS, PAD, REPEAT_MS.
 */
export function createInput(config) {
  const stack = [];

  // Part 2: key event tracking for held-arrow repeat.
  // Maps action (up/down/left/right) -> { downTime, active, src }: src 'key', 'pad' or 'touch', so leaving the window lets go of the keys
  // only (the pad is read fresh every frame), and a key's keyup does not end a direction the pad pressed last.
  const held = {};

  // Part 3: key code tracking for down(action).
  // Maps action -> Set of key codes currently down, so down() can report held state.
  const keyCodes = {};

  // Make `action` the one held direction (the last pressed is the only one that repeats); `seq` keeps the order they went down.
  let holdSeq = 0;
  function hold(action, now, src) {
    for (const k of Object.keys(held)) held[k].active = false;
    held[action] = { downTime: now, active: true, src, seq: ++holdSeq };
  }

  // Forget the directions held by one source. When the repeating one goes, the most recent still held repeats again, a full
  // REPEAT_MS from now (engine audit G1, 14 Dec: hold Down, tap Up, and Down stopped repeating in the menus).
  function release(src, action) {
    let lost = false;
    for (const k of Object.keys(held)) {
      if (held[k].src === src && (action === undefined || k === action)) { if (held[k].active) lost = true; delete held[k]; }
    }
    if (!lost) return;
    let next = null;
    for (const k of Object.keys(held)) if (!next || held[k].seq > held[next].seq) next = k;
    if (next) { held[next].active = true; held[next].downTime = typeof performance !== 'undefined' ? performance.now() : Date.now(); }
  }

  /** push(mode) — put a mode on top of the stack. */
  function push(mode) {
    if (mode && typeof mode === 'object') {
      if (typeof mode.name !== 'string') {
        throw new Error('mode must have a string name');
      }
      if (typeof mode.press !== 'function') {
        throw new Error('mode "' + mode.name + '" must have a press function');
      }
    } else {
      throw new Error('mode must be an object with name and press');
    }
    stack.push(mode);
  }

  /** pop(mode) — remove a mode from the top of the stack. */
  function pop(mode) {
    const top = stack[stack.length - 1];
    if (top !== mode) {
      const name = mode && mode.name;
      throw new Error('not the top mode: "' + (name || '') + '"');
    }
    stack.pop();
    const now = stack[stack.length - 1];
    if (now && typeof now.resumed === 'function') now.resumed();
  }

  /** top() — the top mode, or null when the stack is empty. */
  function top() {
    return stack.length > 0 ? stack[stack.length - 1] : null;
  }

  // A new press from one source (key, pad or touch) of an action another source pressed under 30 ms ago is the same press seen
  // twice (a launcher that maps the pad to keys and leaves the pad visible, Steam Input): dropped (engine audit G2, 14 Dec).
  // Held repeats do not come through here.
  const SAME_PRESS_MS = 30;
  const lastPress = {};
  function pressFrom(action, src) {
    const t = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const l = lastPress[action];
    lastPress[action] = { t, src };
    if (l && l.src !== src && t - l.t < SAME_PRESS_MS) return;
    press(action);
  }

  /** press(action) — hand an action to the top mode's press. */
  function press(action) {
    if (!ACTIONS.includes(action)) {
      throw new Error('unknown action: "' + action + '"');
    }
    const t = stack[stack.length - 1];
    if (t) {
      // a mode's press may be async (the walk's runs scripts): its error is caught and handed to api.onFail (main.js: logged, the
      // screen faded back in), never dropped as an unhandled rejection (engine audit B7, 13 Dec: invisible on the handheld, and a
      // script that had faded out left the screen black)
      const r = t.press(action);
      if (r && typeof r.then === 'function') {
        r.then(null, (e) => {
          if (typeof api.onFail === 'function') api.onFail(e, action);
          else console.error('a key press failed: ' + ((e && e.message) || e));
        });
      }
    }
  }

  // Part 2: wire up window key events when in a browser.
  if (typeof window !== 'undefined') {
    const KEYS = config.KEYS;
    const REPEAT_MS = config.REPEAT_MS;

    window.addEventListener('keydown', (event) => {
      const action = KEYS[event.code];
      if (action === undefined) return; // not a game key, ignore
      event.preventDefault();
      // Ignore browser's own auto-repeat.
      if (event.repeat) return;
      pressFrom(action, 'key');
      // Track key codes for down(action).
      if (!keyCodes[action]) keyCodes[action] = new Set();
      keyCodes[action].add(event.code);
      // Track held direction for repeat.
      // When a second arrow goes down while the first is held, only the second repeats.
      if (!NO_REPEAT.has(action)) hold(action, performance.now(), 'key');
    });

    window.addEventListener('keyup', (event) => {
      const action = KEYS[event.code];
      if (action === undefined) return;
      event.preventDefault();
      // Remove this key code from the action's set.
      if (keyCodes[action]) keyCodes[action].delete(event.code);
      release('key', action);
    });

    // A key let go while the window is not in front sends no keyup (alt-tab, a click elsewhere, a system dialog), and the held
    // arrow would then repeat for ever; so leaving the window lets go of every key.
    window.addEventListener('blur', () => {
      release('key'); touchClear();
      for (const k of Object.keys(keyCodes)) keyCodes[k].clear();
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          release('key'); touchClear();
          for (const k of Object.keys(keyCodes)) keyCodes[k].clear();
        }
      });
    }
  }

  // Track which pad actions are currently down across polls.
  const padDown = new Set();
  // Pads already told about, by id: one log line for a pad without the standard layout, whose buttons may not be where PAD says.
  const padsSeen = new Set();
  // poll()'s actions down this poll, and config.PAD.buttons as [number, action] pairs, kept between frames
  const newDown = new Set();
  const padButtons = {map: null, list: []};

  /** poll() — called every frame; repeats held direction keys and reads game pads. */
  function poll() {
    const now = performance.now();
    const repeatMs = config.REPEAT_MS;
    const buttonsMap = config.PAD.buttons;
    const stickThreshold = config.PAD.stick;

    // Read game pads: build a set of actions currently down (one kept set and the buttons' list made once: engine audit F10).
    newDown.clear();
    if (padButtons.map !== buttonsMap) { padButtons.map = buttonsMap; padButtons.list = Object.entries(buttonsMap).map(([i, a]) => [Number(i), a]); }
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads() || [];
      for (const pad of pads) {
        if (!pad) continue;
        if (!padsSeen.has(pad.id)) {
          padsSeen.add(pad.id);
          if (pad.mapping !== 'standard') console.warn(`game pad "${pad.id}" has no standard mapping ("${pad.mapping}"): its buttons may not match`);
        }
        // Check each button mapped in config.PAD.buttons.
        for (const [n, action] of padButtons.list) {
          if (pad.buttons[n] && pad.buttons[n].pressed) {
            newDown.add(action);
          }
        }
        // Check stick axes: threshold determines when axis counts.
        if (pad.axes[0] > stickThreshold) newDown.add('right');
        if (pad.axes[0] < -stickThreshold) newDown.add('left');
        if (pad.axes[1] > stickThreshold) newDown.add('down');
        if (pad.axes[1] < -stickThreshold) newDown.add('up');
      }
    }

    // Detect new presses: actions that went down this poll.
    for (const action of newDown) {
      if (!padDown.has(action)) {
        // A pad press is not a key to the browser, so it does not unlock sound the way a key does; whoever set `onPad` (main.js:
        // resume the audio) hears of each one (docs/designs/music: the handheld reads only the pad).
        if (typeof api.onPad === 'function') { try { api.onPad(); } catch (e) { /* never stops a press */ } }
        pressFrom(action, 'pad');
        padDown.add(action);
        // Track held direction for repeat (like arrow keys).
        if (!NO_REPEAT.has(action)) hold(action, now, 'pad');
      }
    }

    // Repeat held direction keys.
    for (const action of Object.keys(held)) {
      const h = held[action];
      if (!h || !h.active) continue;
      if (now - h.downTime >= repeatMs) {
        press(action);
        h.downTime = now;
      }
    }

    // Release actions that are no longer down.
    for (const action of padDown) {
      if (!newDown.has(action)) {
        release('pad', action);
        padDown.delete(action);
      }
    }
  }

  /** down(action) — is this action held now? True while a game key of that action is down, a touch control holds it,
   *  or while the pad holds it (in padDown since the last poll()); else false.
   *  Throws for an action not in ACTIONS. */
  function down(action) {
    if (!ACTIONS.includes(action)) {
      throw new Error('unknown action: "' + action + '"');
    }
    if (keyCodes[action] && keyCodes[action].size > 0) return true;
    if (touchSet.has(action)) return true;
    return padDown.has(action);
  }

  // Part 4: the touch controls on a phone (touch.js) press and let go through these, as a third source beside the keys and the pad:
  // a held direction repeats and down('y') is true while the thumb stays on Y.
  const touchSet = new Set();

  /** touchDown(action) — a touch control went down. A touch is a gesture to the browser, but onPad is told too (audio resume). */
  function touchDown(action) {
    if (!ACTIONS.includes(action)) throw new Error('unknown action: "' + action + '"');
    if (touchSet.has(action)) return;
    touchSet.add(action);
    if (typeof api.onPad === 'function') { try { api.onPad(); } catch (e) { /* never stops a press */ } }
    pressFrom(action, 'touch');
    if (!NO_REPEAT.has(action)) hold(action, performance.now(), 'touch');
  }

  /** touchUp(action) — a touch control was let go; letting go of one that is not down does nothing. */
  function touchUp(action) {
    if (!touchSet.delete(action)) return;
    release('touch', action);
  }

  /** touchClear() — let go of every touch control (the page hidden, the touch cancelled). */
  function touchClear() {
    touchSet.clear();
    release('touch');
  }

  const api = {push, pop, top, press, poll, down, touchDown, touchUp, touchClear, onPad: null, onFail: null};
  return api;
}
