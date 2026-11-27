# Review 3: engine v2 base (cards v2-base-a and v2-base-b, steps 480-494)

Date 27 Nov 2026. Scratch copy: `~/Work/cinder-review/base-2/` (a fresh copy of `game-v2/`, with the cards v2-base-a,
v2-base-b and v2-core-a to f in `plans/`). Nothing in `game-v2/`, `localAI/` or git was touched. The whole diff of the fixes is in
`test/review/fixes.diff`. It covers six files and `.gitignore`.

**Tests.** Before the fixes, every step test of v2-base-a/b and v2-core-a to e passed, and so did the review tests r1 to r8 (step-411
skipped). I added six review tests, `test/review/r9-draw.mjs` to `r14-text-ink.mjs`, plus a small helper, `_browser.mjs`, that
reuses the card's test page and pixel reader. All six fail on the original code (45 failed checks in all) and pass on the fixed copy.
After the fixes, 72 of 73 pass. The one failure is `v2-core-f/step-571` (gold to the hundredth in `core/bag.js`). That card has not
been built yet: it fails the same way on the original code and is not part of this review. To run the new tests from the folder:
`for t in test/review/r*.mjs; do node $t; done`.

**Real checks beyond the tests.** I ran the bundle in Powerboat (`~/Work/powerboat-test/target-x86/debug/powerboat`, headless,
640x480) from a copy of the folder that `npm run ship` makes, with one probe line added to that copy only. Result: `ready` true, mode
`walk`, `idle` true, `scale` 2, and no errors. A box and inked text came out pixel-clean in its screenshot. Pointed at `game-v2/`
itself, Powerboat fails with `inline script failed: SyntaxError: Cannot use import statement outside a module` (F7).

## Verdicts

| File | Writer | Verdict |
|---|---|---|
| `config.js` | Opus fallback | **keep** |
| `gfx/screen.js` | Opus fallback | **fix** (F3) |
| `gfx/text.js` | Opus fallback | **fix** (F4) |
| `gfx/draw.js` | Qwen3.6-35B | **fix**: the largest change, rewritten in place, same exports (F1, F2) |
| `gfx/fx.js` part 1 | Qwen3.6-35B | **fix** (F5) |
| `input.js` | Qwen3.6-35B | **fix** (F6) |
| `hook.js` part 1 | Qwen3.6-35B | **keep**: reads only, no hidden writes, getters without setters, copies out |
| `main.js` part 1 | Qwen3.6-35B | **keep** |
| `index.html` | Qwen3.6-35B | **keep** |
| `index-bundle.html` | Qwen3.6-35B | **keep** (works from a static server at the folder root; the Powerboat layout is F7) |
| `package.json` | Qwen3.6-35B | **fix** (F7: add `ship`) |

No file needs a redo. D0 holds: only `gfx/` and `input.js` name Phaser, nothing imports it, every export is named, there is no
default export, and `config.js` holds every number. The card tests missed most of these faults for the same few reasons. They checked
pixels at corners and on top edges only, and only under WebGL. They set alpha only through the handle. They never tried a ratio
other than 1, a blur, or a bad value.

## Findings

**F1. High: `draw.box` draws its edge one pixel out on two sides, and blurred under the Canvas renderer.** `strokeRect(x, y, w, h)`
with a 1 px line runs along the pixel boundary. Under WebGL the left and bottom edges land outside the box (pixel 99 instead of 100,
row 120 instead of 119), so the box is 41x21 with no edge inside on those sides. Under Canvas (DESIGN 7.1's fall-back on the
handheld) every edge is two half-yellow pixels. Step 486 sampled only the corner and the top edge. *Fix:* stroke along the middle of
the outer ring (`x + 0.5, y + 0.5, w - 1, h - 1`) and fill from `x + 1`, so the fill and the edge never overlap. If they overlapped,
the edge would show through a see-through panel. *Test:* r9, the outer ring, the outside and the inside, in both renderers.

**F2. Medium: other faults in `draw.js`.**
- (a) `rect(..., colour, alpha)` applied the alpha twice (`fillStyle(c, a)` and `setAlpha(a)`). At 0.5 a rect showed 0.25, then
  0.5 after `move()`. Step 486 only used `handle.alpha()`.
- (b) The list of drawn parts was one per module, not one per drawer, and destroyed parts never left it. It would grow for the whole
  session (DESIGN 7.5), and a second drawer saw the first one's parts.
- (c) An unknown layer threw only after the Phaser object was made. The orphan stayed in the scene and drew outside every layer.
- (d) No error named a bad value. A colour like `'red'` drew black. A sprite frame the sheet does not have showed the whole sheet,
  reported as 16x16.

*Fix:* the alpha is set once in one `paint()`. There is one list per drawer, and `destroy` removes the part from it. The layer is
looked up first. Colours, alphas and frames are checked and throw `unknown colour: "red"`, `unknown frame: 99 of "sh"` and so on.
*Test:* r9.

**F3. Medium: whole steps were counted in CSS pixels, so on a display with devicePixelRatio 1.25 or 1.5 the pixels came out in two
widths.** At 1024x768 with ratio 1.25 the canvas was shown 3x in CSS, which is 3.75 real pixels per game pixel, in columns of 3 and
4 real pixels (measured in the screenshot). Firefox and Chrome on a laptop at 125 % do exactly this. *Fix:* `wholeStep` and `fit`
work in real pixels (`innerWidth * devicePixelRatio`), then give the size and the corner in CSS pixels. At ratio 1 (the handheld,
Powerboat, the suite) nothing changes: D31's 640x480, 1280x960 and 1000x700 examples still give 2x, 4x and 2x. `screen.scale` is now
the step in real pixels. This sharpens D31's wording ("fits the window"); the D31 page should say "in the display's pixels".
*Test:* r11, the geometry at ratios 1, 1.25 and 1.5, plus column widths in the screenshot.

**F4. Medium: ink is lost under the Canvas renderer.** Phaser's Canvas renderer ignores the tint of bitmap text, so every inked text
came out white. That would hit the moment `RENDERER` is switched to `'canvas'`, the planned fall-back. *Fix:* under Canvas only,
`text.js` makes one coloured copy of the font picture per ink (multiply, then the font's own alpha) and registers it as a font. WebGL
keeps `setTint` as before. *Test:* r14, red, green after `set()`, and white, in both renderers.

**F5. Medium: `fx.fade`.** (a) `isBlack()` stayed true for the whole fade in. Step 488 says it is true "until the next fade starts".
(b) A negative, NaN or infinite time never ended. The promise never resolved, and `fading()` stayed true, so `__game.idle` was false
for good and every suite test would hang. *Fix:* reset `isBlack` when a fade starts. A time that is not a number of 0 or more throws
`unknown fade time: "-5"`. A 0 ms fade ends at once instead of dividing 0 by 0. I also removed the unused `fadeId`. *Test:* r10.

**F6. Medium: `input.js`.**
- (a) **A held arrow repeated for ever after the window lost focus.** After alt-tab, a click outside or a system dialog, no keyup
  ever comes, and the arrow kept repeating. *Fix:* on `blur` and on `visibilitychange` (hidden), let go of the held keys. Each held
  direction now records whether a key or the pad pressed it, so the pad (read fresh every frame) is not let go by this.
- (b) `poll()` read `navigator` with no guard. That throws where there is no `navigator` at all (Node before 21). Step 491 says no
  Gamepad API means nothing happens.
- (c) A pad without the standard mapping gave no sign. *Fix:* one `console.warn` per pad, naming its id and mapping.

*Test:* r12. **The gamepad itself checks out:**
- Standard buttons 0 (A), 1 (B), 9 (Start) and 12 to 15 (the d-pad) come from `config.PAD`.
- The stick works on axes 0 and 1, past 0.5.
- A held d-pad or stick direction repeats every `REPEAT_MS`. A, B and Start never repeat.
- Pads are read from `navigator.getGamepads()` every frame, so a Bluetooth pad that connects or wakes after load works without a
  `gamepadconnected` listener. A pad that drops out while a direction is held lets go of it.

These were tested with a fake `getGamepads` (step 491 and r12). No real pad was available here. Worth one minute with the author's
pad on `index.html`: if the log shows the r12 warning, that pad's buttons are not in the standard places. In that case add its
layout to `config.PAD`. Do not guess axes 6 and 7 as a d-pad: on many such pads those are triggers resting at -1, and reading them
would press up and left for ever.

**F7. Medium: Powerboat opens `index.html`, which is the module page.** Pointed at `game-v2/`, Powerboat fails on the `import`.
`index-bundle.html` works from a static server at the folder root (step 494), but nothing made the folder Powerboat needs. On top of
that, `dist/` is not in git, so a fresh checkout has no bundle until `npm install && npm run bundle`. *Fix:* `npm run ship` bundles,
then writes `ship/` (in `.gitignore`):
- `index-bundle.html` as `ship/index.html`
- `vendor/`, `assets/` and `data/`
- `dist/game.js`

That folder is what goes on the web and in Powerboat. I checked it in Powerboat, as described above. *Test:* r13 runs `npm run ship`,
checks that nothing else is shipped, and boots `ship/` from a plain static server rooted there, to the walking mode at 2x with no
errors. The card's `package.json` line stays exact. `ship` is an added script.

## Lower, not fixed (for the next cards)

- **L1.** `screen.loadImage(key, url)` resolves at once when the key exists, even for a different url. `free(key)` while a picture
  still uses the key breaks the renderer. Both are for the cards that load and free maps.
- **L2.** The stick has no dead band between pressed and let go. A stick resting near 0.5 can chatter (several presses). If the
  author sees this, add a let-go threshold (for example 0.4) to `config.PAD`.
- **L3.** When a key and the pad hold the same direction, the later press owns it. Letting go of that one stops the repeat even
  though the other still holds it. This is rare and harmless.
- **L4.** The `push` errors do not name the value (`mode must have a string name`). `text.write` does not check `x` and `y`.
- **L5.** The hook uses `Object.defineProperty` (configurable getters), not the object literal of step 492. It behaves the same:
  reads only, no setters.
- **L6.** `main.js` keeps the engine in variables of the module, so `start()` called twice makes two games. The page calls it once.
- **L7.** The design says the shipped game "opens from a plain folder" (DESIGN 7.2). From `file://` it cannot: Chromium blocks
  `fetch` and the loader's requests for the font. It works from a static server and in Powerboat (which has its own `fetch`).
  DESIGN 7.2 should say that.
- **L8.** With F2(d) in place, `draw` now throws on values it used to draw wrongly without a word, such as a colour string or a
  missing frame. Later cards that pass `'#rrggbb'` to `draw` will see the error. That is the intent (D0). `text` already took both
  forms.
