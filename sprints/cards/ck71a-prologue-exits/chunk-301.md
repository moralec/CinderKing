# Step 301: has the story reached a flag?

Feature: **world** (a new file, about 12 lines)

**The change.** Exits are closed "until" a story flag (step 300: `"until": "chapter-1"`). This step answers whether a flag is reached.

**Files.** `js/closed.js` (new), `index.html` (its tag **just before** the tag of `js/title.js`).

**Provides (exact names).** `const Closed = { reached(flag) }`.

**Do.** `js/closed.js`, exactly this shape:

```
// js/closed.js - card CK-71: exits closed until a chapter begins, from data/world.json "closed"
const Closed = {
  reached(flag) {
    if ((G.quest.flags || []).includes(flag)) return true                        // any flag a story event has set
    const m = /^chapter-(\d+)$/.exec(String(flag)); if (!m) return false
    const q = DB.world.quests.main.find(q => q.chapter === Number(m[1])); if (!q) return false
    return Tales.stage(q) > 0                                                   // chapter N has begun: its main quest is past stage 0
  }
}
```

Nothing else: no wrap, no SETUP. Rowan still walks out of town after this step.

**Contract.** A new game: `Closed.reached('chapter-1')`, `('chapter-2')`, `('chapter-9')` (no such chapter) and `('the-bell')` are false.
After Elder Maren gives her quest (`G.quest.stage` 1): `reached('chapter-1')` is true, `('chapter-2')` false. A flag pushed into
`G.quest.flags` ('the-bell', 'chapter-2') is reached.

**Traps.** `Tales.stage(q)` already knows that chapter 1's stage is `G.quest.stage` and the others' `G.quests[id]`: use it, do not read
those yourself. `DB.world.quests.main[k].chapter` is a number.

**Acceptance test.** `node plans/ck71a-prologue-exits/tests/chunk-301.mjs` (about 3 min).
