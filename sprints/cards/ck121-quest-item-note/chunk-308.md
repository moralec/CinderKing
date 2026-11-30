# Step 308: the line for the box

Feature: **item card** (one file)

**The change.** `ItemNote.note(id)` gives the line the card will show under ROWAN for a quest thing.

**Files.** `js/itemnote.js`.

**Provides (exact names).** `ItemNote.KEEP`, `ItemNote.note(id)`, beside `ItemNote.used(id)` (step 307, unchanged).

**Do.** Add to the object `ItemNote`:

```
  KEEP: 'I should keep this safe.',                  // a quest thing whose data has no use_note
  note(id) {
    const t = (DB.world.quest_items || []).find(i => i.id === id)
    if (!t) return null                              // no quest thing: the card keeps its own words
    if (t.used_note && ItemNote.used(id)) return t.used_note
    return t.use_note || ItemNote.KEEP
  },
```

**Contract.** `ItemNote.KEEP` is 'I should keep this safe.'. A new game: `note('brass-key')` is "It should open Father's old chest by my
bed."; `note('gravecallers-bell')` is its use_note; `note('rapier')` and `note('potion-of-healing')` are null; a quest thing with no
use_note gives `ItemNote.KEEP`. Once the chest by the bed is open: `note('brass-key')` is "It opened Father's chest. His gear is mine
now."; `note('crypt-key')` is still its use_note.

**Acceptance test.** `node plans/ck121-quest-item-note/tests/chunk-308.mjs` (about 4 min).
