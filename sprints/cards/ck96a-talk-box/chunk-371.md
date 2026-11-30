# Step 371: Rowan's replies, with a cursor

Feature: **talk** (one file)

**The change.** `Talk.ask(pages, replies, done, moods)`: the pages, and on the last one Rowan's replies under a thin rule, a small dark
arrow at the left of the one picked. Up and down move the arrow (round), A picks it, B picks the last reply (the way to leave); then
`done(i)` runs with the reply's index. While the replies are up the arrows do not move Rowan.

**Files.** `js/talkbox.js` only.

**Provides (exact names).** `Talk.ask`, `Talk.choosing`, `Talk.pick`.

**Do.** Add this block at the **end** of `js/talkbox.js`:

```
// step 371: Rowan's replies: pages, then on the last page the replies with a cursor; up/down moves it, A picks, B picks the last one
Object.assign(Talk, {
  // pages, then on the last page Rowan's replies; done(i) runs with the reply picked (B picks the last one, the way to leave)
  ask(pages, replies, done, moods) {
    Talk.replies = replies; Talk.cur = 0; Talk.done = done; Talk.moods = moods || null
    say(pages)
  },
  choosing() { const ui = uiScene(); return !!(G.dialogueOpen && Talk.replies && ui && ui.page === ui.pages.length - 1) },
  pick(i) {
    const fn = Talk.done; Talk.replies = null; Talk.done = null
    uiScene().closeDialogue()
    if (fn) fn(i)
  }
})

wrap(Ctl, 'step', old => dir => {
  if (!Talk.choosing()) return old(dir)
  if ((dir === 'up' || dir === 'down') && Modes.tick()) {
    const n = Talk.replies.length; Talk.cur = (Talk.cur + (dir === 'up' ? n - 1 : 1)) % n; Talk.point()
  }
  return Promise.resolve(false)
})
wrap(Ctl, 'pressA', old => () => Talk.choosing() ? Talk.pick(Talk.cur) : old())
wrap(Ctl, 'pressB', old => () => Talk.choosing() ? Talk.pick(Talk.replies.length - 1) : old())
```

**Contract.** `Talk.ask(['Elder Maren: Well?'], ['Yes', 'No', 'Bye'], fn)`: the replies show on that page; down, down, A calls `fn(2)`;
again, A at once calls `fn(0)`; again, B calls `fn(2)`; up from the first goes to the last; Rowan does not move.

**Acceptance test.** `node plans/ck96a-talk-box/tests/chunk-371.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/talkbox.js`.
