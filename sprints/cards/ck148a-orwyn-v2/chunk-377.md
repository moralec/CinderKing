# Step 377: a person's lines can follow any story flag

Feature: **story** (code)

**The change.** `FolkLines.lines(npc)` picks the first `after` entry whose quest is done. An entry may now have `"when"` (any flag of
`Closed.reached`) instead of `"done"`: Elder Maren's hint while Orwyn's things are missing (step 374).

**File.** `js/folklines.js` only.

**Do.** Replace the line

```
      if (FolkLines.done(entry.done)) {
```

by

```
      if (entry.when ? Closed.reached(entry.when) : FolkLines.done(entry.done)) {
```

**Contract.** During Orwyn's mission A on Elder Maren: "Brindlemere has stood by its pond for three hundred years." then "Something big
and round went rolling past my door in the night. Down towards the water, I think." Entries with `"done"` work as before.

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-377.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/folklines.js`.
