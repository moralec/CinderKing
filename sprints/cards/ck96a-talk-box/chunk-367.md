# Step 367: js/talkbox.js (new): the rows of a page, and who speaks it

Feature: **talk** (new file)

**The change.** The author (26 Nov, card CK-96): "Its easy to get lost of what is a second line of a sentence, and what is a new
sentence." In the conversation box each sentence starts its own row; a sentence too long for the row goes on in **indented** rows.
`Talk.rows(said, width)` cuts a text that way; `Talk.who(page)` finds who speaks a page "Name: words".

**Files.** `js/talkbox.js` (new), `index.html` (its tag **just before** the tag of `js/title.js`, which stays the last script tag).

**Provides (exact names).** `Talk`, `Talk.rows`, `Talk.who`.

**Do.** Create `js/talkbox.js` with exactly:

```
// js/talkbox.js - card CK-96: one conversation box for everyone: the speaker's portrait, each sentence on its own row, replies with a cursor
const Talk = {
  FACE: 48, LH: 11, GAP: 14, IND: 8, CW: 8, BOTTOM: 140,   // face square, row height, reply spacing, indent of a wrapped row, letter width, box bottom
  MOODS: ['calm', 'happy', 'worried'],
  objs: [], moods: null, replies: null, cur: 0, done: null, arrow: null, top: 0,

  // the rows of a text: each sentence starts a row; a sentence too long for the width goes on in indented rows
  rows(said, width) {
    const max = Math.floor(width / Talk.CW), out = []
    const parts = String(said).match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) || [String(said)]
    const sentences = []
    for (const p of parts) { const s = p.trim(); if (!s) continue
      if (sentences.length && /^[a-z]/.test(s)) sentences[sentences.length - 1] += ' ' + s   // "On the house... this once." stays one sentence
      else sentences.push(s) }
    for (const sen of sentences) {
      let line = '', first = true
      for (const w of sen.split(/\s+/)) {
        const lim = first ? max : max - Talk.IND / Talk.CW
        if (line && (line + ' ' + w).length > lim) { out.push({ text: line, indent: !first }); line = w; first = false }
        else line = line ? line + ' ' + w : w
      }
      out.push({ text: line, indent: !first })
    }
    return out
  },

  // who speaks a page "Name: text": the person of data/world.json with that name, the name to show, the words
  who(page) {
    const m = /^([^:]{1,40}): ([\s\S]*)$/.exec(String(page))
    const npc = m ? DB.world.npcs.find(n => n.name === m[1]) : null
    return npc ? { npc, name: npc.short || npc.name, said: m[2] } : { npc: null, name: null, said: String(page) }
  }
}
```

and add `<script src="js/talkbox.js"></script>` to `index.html` just before `<script src="js/title.js"></script>`.

**Contract.** `Talk.rows('Rats. Big ones, by the sound of it.', 232)` gives two rows, the second not indented;
`Talk.rows("Don't you go down there; I'll deal with it.", 180)` gives a row and indented rows after it; "On the house... this once." stays
one sentence; `Talk.who('Pella Thrushcombe: Hello.')` gives the person, `name` "Pella", `said` "Hello."; a page with no known name gives
`npc` null and the whole page.

**Acceptance test.** `node plans/ck96a-talk-box/tests/chunk-367.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/talkbox.js`.
