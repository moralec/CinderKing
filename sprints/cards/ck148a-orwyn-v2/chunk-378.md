# Step 378: a person can have several talks, and replies that show only at times

Feature: **talk** (one file)

**The change.** `Talk.which(npc)`: the first of the person's talks (a list, or one) whose `"when"` is reached; `Talk.tree(npc, t)` offers only
the replies whose `"when"` is reached; a "leave" reply with no pages just ends the talk. A quest's "wait" lines still come first.

**File.** `js/talkbox.js` only.

**Provides (exact names).** `Talk.which`.

**Do.**
1. Replace the line

```
TALK.splice(TALK.indexOf(FolkLines.talk), 0, npc => !!npc.talk && !FolkLines.wait(npc) && Talk.tree(npc))
```

by

```
TALK.splice(TALK.indexOf(FolkLines.talk), 0, npc => Talk.tree(npc))
```

2. Add this block at the **end** of `js/talkbox.js`:

```
// a person may have several talks ("talk" a list): the first whose "when" is reached is used (no "when": always); a reply with a
// "when" shows only then; a quest's "wait" lines still come first; a "leave" reply with no pages just ends the talk
Object.assign(Talk, {
  which(npc) {
    if (!npc.talk || FolkLines.wait(npc)) return null
    return [].concat(npc.talk).find(t => !t.when || Closed.reached(t.when)) || null
  },
  tree(npc, t) {
    t = t || Talk.which(npc); if (!t) return false
    const P = s => typeof s === 'string' ? npc.name + ': ' + s : s.text
    const R = t.replies.filter(r => !r.when || Closed.reached(r.when))
    const offer = (pages, moods) => Talk.ask(pages, R.map(r => r.say), i => {
      const r = R[i], ps = r.pages.map(P), ms = r.pages.map(() => r.mood || 'calm')
      if (r.leave) { if (ps.length) { Talk.moods = ms; say(ps) } } else offer(ps, ms)
    }, moods)
    offer(t.greet.map(P), t.greet.map(() => t.mood || 'calm'))
    return true
  }
})
```

**Contract.** In the Prologue Pella offers three replies; during Orwyn's mission four ("Seen anything of Orwyn's?" answers with the hint);
once all three are found that reply answers "Found them all? Go on then, he's waiting."; after the mission her greeting is "A key? To
what? ...Go on, then, don't keep a girl guessing."

**Not this step.** Some of Pella's longer pages still run off the top of the screen after this step: making a long page fit is step 379. Leave that alone here.

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-378.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/talkbox.js`.
