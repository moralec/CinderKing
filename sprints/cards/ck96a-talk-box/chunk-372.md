# Step 372: Pella's conversation, played with the keys

Feature: **talk** (one file)

**The change.** A person with `"talk"` in the data (Pella, step 366) talks through it: the greeting with Rowan's replies; a reply plays its
answer (with the reply's mood on the portrait) and the replies come back on its last page; the "leave" reply plays its answer and the
talk ends. Her quest and her inn still come first when they apply (her "wait" lines while her quest is on).

**Files.** `js/talkbox.js` only.

**Provides (exact names).** `Talk.tree`.

**Do.** Add this block at the **end** of `js/talkbox.js`:

```
// step 372: a person's talk from data/world.json "talk": the greeting, then the replies; an answer's last page offers them again,
// a "leave" reply ends it. Pages that are strings are the person's; {"text": ...} is narration (no name, no face)
Object.assign(Talk, {
  tree(npc) {
    const t = npc.talk, P = s => typeof s === 'string' ? npc.name + ': ' + s : s.text
    const offer = (pages, moods) => Talk.ask(pages, t.replies.map(r => r.say), i => {
      const r = t.replies[i], ps = r.pages.map(P), ms = r.pages.map(() => r.mood || 'calm')
      if (r.leave) { Talk.moods = ms; say(ps) } else offer(ps, ms)
    }, moods)
    offer(t.greet.map(P), t.greet.map(() => t.mood || 'calm'))
    return true
  }
})

TALK.splice(TALK.indexOf(FolkLines.talk), 0, npc => !!npc.talk && !FolkLines.wait(npc) && Talk.tree(npc))
```

**Contract.** In the Prologue, A on Pella: "Pella / Morning, Rowan. / Up early, for once." with her calm face and the three replies.
Down, A: "Bread and a heel of cheese. On the house... this once." with her happy face, then the narration "You eat at the bar. It's good."
with the replies again. B: "Orwyn was in early, grumbling about the wind. He'll want you." and A closes the talk.

**Acceptance test.** `node plans/ck96a-talk-box/tests/chunk-372.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/talkbox.js`.
