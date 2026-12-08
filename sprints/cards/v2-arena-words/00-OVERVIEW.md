# Card V2FW: the win's rewards big and over Rowan's head; the roll's beats as data (step 978)

A fix to card V2FE (action battle, addendum D, change 5). Queue after V2FE.

**Why.** The author watched a real wolf fight recorded next to the approved mock-up (7 Dec) and asked: "Let's fix the text position
and size. That is the most obvious fix". The XP and gold used the map's small pop-ups, off to Rowan's side. The big Hit!/Miss! word
was lowered in the game's data alone (layouts.json arena.word.at and roll.at; no engine change).

| step | files | what |
|---|---|---|
| 978 | `systems/arena.js`, `core/content.js` | with `arena.win.rewards`: each gain a big edged line over Rowan, one a gap with its sound, rising over the hold; `arena.roll.beats`: when the die lands, the bonus, the total and the word come; their checks |

**The roll's timing.** Then: "The rolling is a bit too quick? Let's measure side to side to match it". Measured from the two
recordings (from the dice sound): the mock-up lands at 0.40 s, shows the total at 0.57 s, the word at 1.03 s and clears at 1.55 s;
the game (hold 1.1 s, fixed parts 35/50/65/80%) gave the word at 0.87 s and cleared at 1.1 s. The data now sets arena.hold 1.55 and
roll.beats {land 0.26, bonus 0.26, total 0.37, word 0.67}; re-recorded on the reference: the word at 1.03 s, as in the mock-up.

**Test:** `tests/step-978.mjs` (on V2FE's stage: the lines, their inks, places, timing, rise and close; an item's name; without the
field engine.gains as before; the beats with and without roll.beats; the checks on the engine's sample game). Fails on the engine at V2FE (26 failures), passes on the
reference. V2FE's step 975-977 tests still pass on the reference; older tests 268 pass, the same 10 known failures.

**Checked in the browser:** the CinderKing arena build on the reference engine, a wolf fight recorded in real time: "+50 XP" and
"+5 gold" big over Rowan's head, rising; no errors.
