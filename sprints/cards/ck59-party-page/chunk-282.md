# Step 282: choose a line, read what makes it

Feature: **party sheet** (a new file, about 20 lines)

**The change** (mock-up v4, frames 2 to 4). The sheet opens with no cursor and the foot `A: details    B: back`. **A (or an arrow) puts
the cursor `>` on STR** and the foot shows `PartySheet.why('str')` in ink. Up and down move in a column and go round (left: the six
abilities; right: Attack, Damage, Armor Class, Speed); left and right change column (line r on the left goes to line min(r, 3) on the
right; line j on the right to line j on the left). The foot follows the cursor. **B takes the cursor away** (the hint again); B again
goes back to the menu.

**Files.** `js/partypick.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/partywhy.js`).

**Do.** `js/partypick.js`, exactly this shape:

```
wrap(PartySheet, 'foot', old => () => PartySheet.i >= 0 ? PartySheet.why(PartySheet.KEYS[PartySheet.i]) : old());

PartySheet.move = function (d) {
  const [dx, dy] = DIRS[d];
  let i = PartySheet.i;
  if (i < 0) i = 0;
  else if (dx) i = i < 6 ? 6 + Math.min(i, 3) : i - 6;
  else if (dy) i = i < 6 ? (i + dy + 6) % 6 : 6 + (i - 6 + dy + 4) % 4;
  PartySheet.i = i;
  PartySheet.draw();
};

const partyMode = Modes.list.find(m => m.name === 'party');
wrap(partyMode, 'dir', old => d => PartySheet.move(d));
wrap(partyMode, 'a', old => () => { if (PartySheet.i < 0) { PartySheet.i = 0; PartySheet.draw(); } });
wrap(partyMode, 'b', old => () => {
  if (PartySheet.i >= 0) { PartySheet.i = -1; PartySheet.draw(); return; }
  old();
});
```

**Contract.** `PartySheet.move(d)`; the mode `party`'s `dir`, `a`, `b` wrapped in place. From STR: down, down = CON; up x3 = CHA; right =
Speed; up = Armor Class, Damage, Attack, then Speed again; left = INT; left = Speed. B: no cursor, `A: details    B: back`; an arrow
then: STR. B, B: the Start menu on Party. A on Party again: no cursor.

**Traps.**
1. The cursor is the first letter of the line (`PartySheet.draw` already writes `>` on line `PartySheet.i`): no separate `>` text.
2. `PartySheet.draw` already colours the foot (soft for the hint, ink for a sentence) and wraps it at 232 px.
3. Wrap the mode in place (`Modes.list.find(m => m.name === 'party')`); the mode's `dir` is already paced by `Modes.tick()`.

**Acceptance test.** `node plans/ck59-party-page/tests/chunk-282.mjs` (about 3 min): the cursor's walk, the foot's sentence at every
line, B, B; then the suite's `ui.menu.pages` (must pass), `ui.items.worn`, `ui.status.values` and the core.
