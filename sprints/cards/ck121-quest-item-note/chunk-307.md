# Step 307: has a quest thing done its work?

Feature: **item card** (a new file, about 12 lines)

**The change.** A key's card will say what it did once it has been used (step 308, 309). This step answers "used?": a thing is used
when a locked chest it opens is open, or when a quest step that `needs` it is behind.

**Files.** `js/itemnote.js` (new), `index.html` (its tag **just before** the tag of `js/title.js`).

**Provides (exact names).** `const ItemNote = { used(id) }`.

**Do.** `js/itemnote.js`, exactly this shape:

```
// js/itemnote.js - card CK-121: what a quest thing is for, in Rowan's words (data/world.json quest_items: use_note, used_note)
const ItemNote = {
  used(id) {
    if (Locks.list.some(c => c.key === id && G.opened.includes(c.k))) return true     // the chest it opens is open
    for (const q of Tales.all()) {
      const k = q.steps.findIndex(s => s.needs === id)
      if (k >= 0 && Tales.stage(q) > k) return true                                   // the step that needs it is behind
    }
    return false
  }
}
```

Nothing else: no wrap.

**Contract.** A new game: `ItemNote.used('brass-key')` and `('crypt-key')` are false; `('gravecallers-bell')`, `('rapier')` and an unknown
id are false. After the chest by the bed is opened with the Brass Key: `used('brass-key')` is true, `used('crypt-key')` still false.
After chapter 1 is played through the crypt gate (`G.quest.stage` 4): `used('crypt-key')` is true; `used('cinder-key')` false.

**Traps.** The chest takes the key out of the bag (`Bag.drop`): "used" never looks at the bag. A step that `takes` a thing (handing
it over) is not a use: only `needs`.

**Acceptance test.** `node plans/ck121-quest-item-note/tests/chunk-307.mjs` (about 4 min).
