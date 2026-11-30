# Step 309: the card of a quest thing says what it is for

Feature: **item card** (one file)

**The fault.** The Brass Key's card: "ROWAN / No use from the bag. / Find the little brass key" and, below, "Quest things stay in the
bag." The author: that box should say what to do with it, in Rowan's voice; the quest step is stale; the last line must go.

**Files.** `js/itemtable.js` (inside `ItemFacts.of`, the branch under the comment `// ── no slot (quest items, gear without slot)`).
**Never wrap or replace `ItemFacts.of`.**

**Do.** In that branch, right after `out.head = hero;`:

```
  const note = DB.item[f.id] ? null : ItemNote.note(f.id);     // a quest thing: its line, in Rowan's voice
  if (note) {
    const r = Fit.rows(note, 29).slice(0, 3);
    out.rows = [r[0] || '', r[1] || '', r[2] || ''];
    out.sentence = '';                                         // no "Quest things stay in the bag."
  } else {
    // the old lines for a thing with no slot that is no quest thing, as they are:
    out.rows[0] = 'No use from the bag.'; out.rows[1] = ''; out.rows[2] = ''; out.sentence = 'Nothing to wear or drink.';
  }
```

and remove the old quest part of the branch (the search for a quest step, `out.rows[1] = s.log`, `'Quest things stay in the bag.'`).
The money and keys part below it ("Not for sale: a quest item.", "B back", "A close  B back" on a find) stays exactly as it is.

**Contract.** START, Items, A on the Brass Key: the card shows ROWAN and below it "It should open Father's old chest by my bed." in rows
of at most 29 letters; no "No use from the bag.", no "Find the little brass key...", no "Quest things stay in the bag."; still "Not for
sale: a quest item." and "B back". Once the chest by the bed is open, the box says "It opened Father's chest. His gear is mine now." The
Crypt Key says its own use_note. A rope (no quest thing, no slot) still says "No use from the bag." and "Nothing to wear or drink.".

**Acceptance test.** `node plans/ck121-quest-item-note/tests/chunk-309.mjs` (about 6 min): the Items page by keys, the chest by the bed
by keys, the Crypt Key, a rope; then the suite's Items, chests and shop tests.
