# Step 379: a long page fits the screen

Feature: **talk** (one file)

**The change.** A long answer with four replies made the box taller than the view (it began above the top of the screen). The rows beside
the face stay narrow, but once the words are below the face they use the whole width of the box; a page that still does not fit is drawn
without the face.

**File.** `js/talkbox.js` only.

**Do.** Add this block at the **end** of `js/talkbox.js` (it replaces `Talk.rows` and `Talk.draw` with longer versions):

```
// a long page: the rows beside the face are narrow; once past the face the words use the whole box; a page that still will not fit
// above the bottom of the view is drawn without the face (card CK-148: long answers with four replies ran off the top of the screen)
Object.assign(Talk, {
  rows(said, width, wide, n) {
    wide = wide || width; n = n == null ? 1e9 : n
    const out = [], lim = (first) => Math.floor((out.length < n ? width : wide) / Talk.CW) - (first ? 0 : Talk.IND / Talk.CW)
    const parts = String(said).match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) || [String(said)]
    const sentences = []
    for (const p of parts) { const s = p.trim(); if (!s) continue
      if (sentences.length && /^[a-z]/.test(s)) sentences[sentences.length - 1] += ' ' + s
      else sentences.push(s) }
    for (const sen of sentences) {
      let line = '', first = true
      for (const w of sen.split(/\s+/)) {
        if (line && (line + ' ' + w).length > lim(first)) { out.push({ text: line, indent: !first }); line = w; first = false }
        else line = line ? line + ' ' + w : w
      }
      out.push({ text: line, indent: !first })
    }
    return out
  },
  draw(ui, noFace) {
    Talk.clear()
    if ((typeof inBattle === 'function' && inBattle()) || G.ending) return
    const page = ui.pages[ui.page], w = Talk.who(page), mood = (Talk.moods && Talk.moods[ui.page]) || 'calm'
    const key = w.npc && !noFace ? Talk.face(w.npc, mood) : null
    const FX = 9, F = Talk.FACE, TX = key ? FX + F + 7 : 12, beside = key ? Math.ceil((F - 1) / Talk.LH) : 1e9   // rows that start beside the face; the next row starts below it
    const said = Talk.rows(w.said, 244 - TX, 232, beside - (w.name ? 1 : 0))
    const rows = (w.name ? [{ text: w.name, indent: false }] : []).concat(said)
    const R = ui.page === ui.pages.length - 1 && Talk.replies ? Talk.replies : []
    const head = Math.max(key ? F : 0, rows.length * Talk.LH), top = 6 + head + 8
    const h = R.length ? top + R.length * Talk.GAP + 2 : Math.max(44, 6 + head + 8), y0 = Talk.BOTTOM - h
    if (y0 < 2 && key) return Talk.draw(ui, true)
    const ink = 0x203020, F8 = { ...FONT, color: '#203020' }, add = o => { Talk.objs.push(o); return o }
    const g = add(ui.add.graphics().setDepth(10))
    g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, 248, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4)
    if (key) {
      g.fillStyle(0x3a3430).fillRect(FX, y0 + 6, F, F); g.lineStyle(1, ink).strokeRect(FX - 0.5, y0 + 5.5, F + 1, F + 1)
      add(ui.add.image(FX - 8, y0 + 4, key).setOrigin(0, 0).setCrop(8, 2, F, F).setDepth(11))
    }
    rows.forEach((r, i) => add(ui.add.text((i < beside ? TX : 12) + (r.indent ? Talk.IND : 0), y0 + 7 + i * Talk.LH, r.text, F8).setDepth(11)))
    if (R.length) {
      g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, 244, y0 + 6 + head + 3)
      R.forEach((x, i) => add(ui.add.text(16, y0 + top + i * Talk.GAP, x, F8).setDepth(11)))
      Talk.top = y0 + top; Talk.arrow = add(ui.add.graphics().setDepth(12)); Talk.point()
      ui.tri.setVisible(false)
    }
    ui.box.setVisible(false); ui.msg.setVisible(false)
  }
})
```

**Contract.** During Orwyn's mission Pella's answer about the rats with four replies: her face shows, the box starts at y >= 2, nothing is
off the screen, the rows below her face start at x 12 and do not overlap it.

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-379.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/talkbox.js`.
