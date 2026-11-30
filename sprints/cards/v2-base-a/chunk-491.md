# Step 491: input.js part 3: game pads

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D35: "Keys and the Gamepad
API both feed press"). Every file is an ES module with **named exports only**. Comments say why, briefly. Already here:
`config.js` (`PAD: {buttons: {0: 'a', 1: 'b', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right'}, stick: 0.5}`), `gfx/`,
`core/`, `input.js` parts 1 and 2 (the stack; keys; a held direction repeats every `REPEAT_MS` from `poll()`).

**File.** `input.js` only. Keep parts 1 and 2 as they are.

**Do.**

`poll()` also reads the game pads (part 3 of 3):

- Each `poll()`, if `navigator.getGamepads` is a function, read `navigator.getGamepads()` (a list; entries may be `null`). For each
  pad, an action is **down** when one of its buttons in `config.PAD.buttons` is `pressed` (`pad.buttons[n].pressed`), or for the
  stick: `pad.axes[0] > PAD.stick` is `right`, `< -PAD.stick` is `left`; `pad.axes[1] > PAD.stick` is `down`, `< -PAD.stick` is
  `up`. Never write button numbers in this file: they come from `config.PAD`.
- An action that is down now and was not down at the last `poll()` is pressed once, like its key: `a`, `b`, `start` give one press
  however long they are held; a direction becomes the held direction and repeats every `REPEAT_MS` like a held arrow key. When it
  is no longer down, it stops (as when the key goes up).
- No pad, `null` entries, or no Gamepad API at all: nothing happens and nothing throws. Keys keep working.

**Acceptance test.** `node plans/v2-base-a/tests/step-491.mjs` (headless Chromium, about 10 s). Syntax first: `node --check input.js`.
