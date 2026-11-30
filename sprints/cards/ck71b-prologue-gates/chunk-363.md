# Step 363: a mission that waits cannot start

Feature: **world** (code)

**The change.** A quest with an `until` in the data (step 361) waits: while it has not begun (stage 0) and its `until` is not reached,
nobody can start it. `Tales.current(q)` (the step a person can do now) must then be null, so Pella says her own lines instead of
"Something the size of a dog is in my cellar". Once Orwyn's mission is done, her mission starts as today.

**File.** `js/closed.js` only.

**Provides (exact names).** `Closed.waits(q)`.

**Do.**
1. Add to the object `Closed`, **just before** `announce() {`:

```
  waits(q) { return Tales.stage(q) === 0 && !!q.until && !Closed.reached(q.until) },
```

2. Add at the **end** of the file:

```
wrap(Tales, 'current', old => q => Closed.waits(q) ? null : old(q))
```

Nothing else changes.

**Contract.** A new game: `Closed.waits(q)` is true for the quests `cellar-rats` and `the-restless-crypt`, false for `lost-things`;
`Tales.current(cellar-rats)` is null; A on Pella at her bar says her own lines and her quest stays at stage 0. Once Orwyn's mission is
done, `Closed.waits` is false for both and A on Pella starts "Rats in the Kettle" (stage 1).

**Acceptance test.** `node plans/ck71b-prologue-gates/tests/chunk-363.mjs`.
