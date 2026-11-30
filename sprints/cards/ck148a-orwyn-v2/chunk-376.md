# Step 376: two more story flags: "active:<quest>" and "stage:<quest>:<a>-<b>"

Feature: **story** (code)

**The change.** `Closed.reached(flag)` knows `chapter-N`, `done:<quest>` and plain flags. The talks of step 374 also need:
`active:<quest>` (the quest has begun and is not done) and `stage:<quest>:<a>-<b>` (the quest is active and its stage is from a to b;
`stage:<quest>:<n>` is exactly n).

**File.** `js/closed.js` only.

**Do.** In `Closed.reached(flag)`, **just after** the line that starts `    const d = /^done:(.+)$/`, add these two lines:

```
    const a = /^active:(.+)$/.exec(String(flag)); if (a) { const q = Tales.all().find(q => q.id === a[1]); return !!q && Tales.status(q) === 'active' }
    const s = /^stage:(.+):(\d+)(?:-(\d+))?$/.exec(String(flag)); if (s) { const q = Tales.all().find(q => q.id === s[1]); if (!q || Tales.status(q) !== 'active') return false; const k = Tales.stage(q); return k >= +s[2] && k <= +(s[3] || s[2]) }
```

**Contract.** A new game: `active:lost-things` false. After Orwyn's first talk (stage 1): `active:lost-things`, `stage:lost-things:1-3`
true, `stage:lost-things:4` false. With all three found (stage 4): `stage:lost-things:4` true, `stage:lost-things:1-3` false. Done:
`active:...` and `stage:...` false, `done:lost-things` true.

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-376.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/closed.js`.
