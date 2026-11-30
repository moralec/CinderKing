# Step 305: the roads open when the chapter begins

Feature: **world** (one file)

**The change.** Card CK-71: "The block lifts when the chapter that needs the area begins, with a line." When the dialogue that begins
Chapter 1 closes (Elder Maren's talk), one more page says the entry's `opens` line, "The roads out of Brindlemere lie open to you now.",
**once** (a flag `open:<zone>` in `G.quest.flags`, saved with the game, remembers it).

**Files.** `js/closed.js`.

**Provides (exact names).** `Closed.announce()`.

**Do.**
1. Add to the object `Closed`:

```
  announce() {
    for (const e of DB.world.closed || []) {
      if (!e.opens || !Closed.reached(e.until)) continue
      if (!Quest.flag('open:' + e.zone)) continue    // said already
      say([e.opens]); return true
    }
    return false
  }
```

2. Call it when the player closes a dialogue (A on its last page, or B), and only then:

```
UI_BUILD.push(ui => wrap(ui, 'advance', old => function (...a) {
  const was = G.dialogueOpen, r = old.apply(this, a)
  if (was && !G.dialogueOpen) Closed.announce()
  return r
}))
wrap(Ctl, 'pressB', old => (...a) => {
  const was = G.dialogueOpen, r = old(...a)
  if (was && !G.dialogueOpen) Closed.announce()
  return r
})
```

**Contract.** In the Prologue, a closed exit's line closes with no page after it. A on Elder Maren by keys: her own pages, then
"The roads out of Brindlemere lie open to you now." as the last page, once; talking to her again does not say it again;
`G.quest.flags` holds `'open:brindlemere'`; the east road then leads out of town.

**Traps.**
1. Never call `announce` from `closeDialogue`: `hook.actions.travel` closes the box too, and a page opened in the middle of a journey
   breaks it. Only the player's A (through `advance`) and B.
2. `Quest.flag` adds the flag **before** the page is shown, so the next close does not say it again.

**Acceptance test.** `node plans/ck71a-prologue-exits/tests/chunk-305.mjs` (about 8 min): the exit in the Prologue, Elder Maren by keys,
again, the road east; then the suite's chapter 1 by keys (`story.main.1`).
