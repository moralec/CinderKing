# Step 362: "done:<quest>" is a flag the story can reach

Feature: **world** (code)

**The change.** `Closed.reached(flag)` (js/closed.js) knows "chapter-N" and any flag in `G.quest.flags`. A flag of the form
`done:<quest id>` must be reached once that quest is done, e.g. `Closed.reached('done:lost-things')` is true when Orwyn's mission is
done.

**File.** `js/closed.js` only.

**Do.** In `Closed.reached(flag)`, **just after** its first line

```
    if ((G.quest.flags || []).includes(flag)) return true                        // any flag a story event has set
```

add this line:

```
    const d = /^done:(.+)$/.exec(String(flag)); if (d) { const q = Tales.all().find(q => q.id === d[1]); return !!q && Tales.status(q) === 'done' }
```

Nothing else changes.

**Contract.** A new game: `Closed.reached('done:lost-things')` is false; once Orwyn's mission is done it is true;
`Closed.reached('done:no-such-quest')` is false. "chapter-1" and plain flags work as before.

**Acceptance test.** `node plans/ck71b-prologue-gates/tests/chunk-362.mjs`.
