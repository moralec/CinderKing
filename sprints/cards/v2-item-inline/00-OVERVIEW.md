# Card V2IN: the item screen, all inline (one step, pages/itemscreen.js)

The author, 29 Nov: "we're mixing two different design styles with the floating elements and the inline elements ... commit to
either one", then "Let's draw all inline" and "Yes expect for he menu" (board/designs/inline-all: NOTES.md, draw.js). Card V2IS
(step 881) built pages/itemscreen.js with a floating options box. Step 884 removes it:

- the spec's `actions(thing)` becomes `action(thing)`: one `{verb, run(ui), ask?, label?}` or null; the button's `actions()` becomes
  `action()` the same way;
- the strip's keys line is built by the part: "A <verb>   START look closer   B <back>" (spec.back, default "back"); no A part when
  there is no action; no START part on the button or when the screen is empty;
- A runs the action at once; an action with `ask` first shows the question in the strip's two lines with "A yes   B no" (A runs it,
  B drops it; nothing else does anything meanwhile);
- START opens the look-only item card (step 880) for the thing under the cursor and returns to it;
- everything else as before: grid, side lines, scrolling, the cursor kept after an action, 'close' closes, B closes.

**Data (install BEFORE queuing, from game-v2/):** `python3 ../sprints/cards/v2-item-inline/data-proposal/install.py` adds
texts.itemscreen keys_a, keys_look, keys_b, keys_gap, back, yes_no and layouts.itemscreen ask_cols (only adds keys; keeps the
files' 2-space indent; data-check stays clean). The old keys (keys, keys_box, look, cancel, menu*) stay; nothing reads them after 884.

**Superseded:** step-881 (card V2IS): its checks of the options box (A opens a box with the actions, Look closer and Cancel; keys
"A choose   B close"; an option that is off; B closes only the box; Cancel; Look closer from the box; the button's box) no longer
apply. Step 884 checks what replaces them; the grid, scrolling and empty-screen behaviour step 881 checked are unchanged.

Screens from the reference: shot-barrel.png, shot-sell-ask.png.
