# Step 804: input.js part 3: down(action), whether an action is held now (keys and the pad)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). `input.js` (D35) has no imports
(config is passed in) and works in Node with no window. Named exports only. Errors are thrown as `Error` with a message naming the
value. Comments say why, briefly. Every file of the game exists and is reviewed: change only `input.js`, and keep everything else in it.

**Why.** Running (step 806) asks "is B held now?", and running on asks "is the arrow still held?". `input.js` hands out presses only.

**The file today** (`input.js`, parts 1-2): `createInput(config)` returns `{push, pop, top, press, poll}`. `ACTIONS` is `['up',
'down', 'left', 'right', 'a', 'b', 'start']`. In a browser (`typeof window !== 'undefined'`) it listens to `keydown` (game keys by
`config.KEYS[event.code]`; `preventDefault`; the browser's own repeat, `event.repeat`, is ignored; it presses the action and holds an
arrow for repeat), `keyup` (lets go of that arrow), `blur` and `visibilitychange` (hidden: lets go of every key). `poll()` reads the
game pads (`navigator.getGamepads()`; `config.PAD.buttons` maps button numbers to actions, the stick past `config.PAD.stick` gives the
directions) into the set `padDown` of actions down this poll, pressing each one that went down.

**File.** `input.js` only.

**Do.** Add `down(action)` to the returned object (keep the five others):

1. `down(action)` returns `true` while a game key of that action (any key `config.KEYS` maps to it: B is `KeyX` and `Escape`) is down,
   or while the pad holds it (in `padDown` since the last `poll()`: button 1 for B, the stick or the d-pad for an arrow); else `false`.
2. Keep the codes of the game keys down now: add `event.code` on `keydown` (the browser's repeat changes nothing), remove it on
   `keyup`; `blur` and `visibilitychange` (hidden) forget them all. Two keys of one action: it stays held until both are let go; a key
   and the pad: until both let go.
3. An action not in `ACTIONS` throws `Error('unknown action: "<action>"')`. In Node with no window and no pad, every action is `false`.

Presses do not change: a keydown still presses once.

**Acceptance test.** `node plans/v2-small-fixes-a/tests/step-804.mjs` (seconds: a stand-in window and pad). Syntax first:
`node --check input.js`.
