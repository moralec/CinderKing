# Step 369: every page is drawn in the conversation box

Feature: **talk** (one file)

**The change.** The design the author approved (card CK-96, "same everywhere"): every page of the dialogue box is drawn in one box that
grows upward from the bottom of the view (y 140): when a person with a portrait speaks, their face in a framed 48 x 48 square at the top
left (the face of the 64 x 64 portrait, at its own size), their short name on the first row, then their words one sentence a row. A page
with no person (narration, Rowan's thoughts) has no face and no name. The battle and the ending keep their own box.

**Files.** `js/talkbox.js` only.

**Provides (exact names).** `Talk.draw`, `Talk.clear`, `Talk.point`.

**Do.** Add this block at the **end** of `js/talkbox.js`:

```
// step 369: every page of the dialogue box is drawn in the conversation box (the portrait when the speaker has one)
Object.assign(Talk, {
  clear() { Talk.objs.forEach(o => o.destroy()); Talk.objs = []; Talk.arrow = null },

  // draw the page the dialogue box shows now, in the conversation box
  draw(ui) {
    Talk.clear()
    if ((typeof inBattle === 'function' && inBattle()) || G.ending) return     // the battle and the ending keep their own text box
    const page = ui.pages[ui.page], w = Talk.who(page), mood = (Talk.moods && Talk.moods[ui.page]) || 'calm'
    const key = w.npc ? Talk.face(w.npc, mood) : null
    const FX = 9, F = Talk.FACE, TX = key ? FX + F + 7 : 12, TW = 244 - TX
    const rows = (w.name ? [{ text: w.name, indent: false }] : []).concat(Talk.rows(w.said, TW))
    const R = ui.page === ui.pages.length - 1 && Talk.replies ? Talk.replies : []
    const head = Math.max(key ? F : 0, rows.length * Talk.LH), top = 6 + head + 8
    const h = R.length ? top + R.length * Talk.GAP + 2 : Math.max(44, 6 + head + 8), y0 = Talk.BOTTOM - h
    const ink = 0x203020, F8 = { ...FONT, color: '#203020' }, add = o => { Talk.objs.push(o); return o }
    const g = add(ui.add.graphics().setDepth(10))
    g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, 248, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4)
    if (key) {
      g.fillStyle(0x3a3430).fillRect(FX, y0 + 6, F, F); g.lineStyle(1, ink).strokeRect(FX - 0.5, y0 + 5.5, F + 1, F + 1)
      add(ui.add.image(FX - 8, y0 + 4, key).setOrigin(0, 0).setCrop(8, 2, F, F).setDepth(11))
    }
    rows.forEach((r, i) => add(ui.add.text(TX + (r.indent ? Talk.IND : 0), y0 + 7 + i * Talk.LH, r.text, F8).setDepth(11)))
    if (R.length) {
      g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, 244, y0 + 6 + head + 3)
      R.forEach((x, i) => add(ui.add.text(16, y0 + top + i * Talk.GAP, x, F8).setDepth(11)))
      Talk.top = y0 + top; Talk.arrow = add(ui.add.graphics().setDepth(12)); Talk.point()
      ui.tri.setVisible(false)
    }
    ui.box.setVisible(false); ui.msg.setVisible(false)
  },

  // the cursor beside the reply it points at
  point() {
    if (!Talk.arrow) return
    const y = Talk.top + Talk.cur * Talk.GAP
    Talk.arrow.clear().fillStyle(0x203020).fillTriangle(8, y, 8, y + 8, 13, y + 4)
  }
})

UI_BUILD.push(ui => {
  wrap(ui, 'showPage', old => function () { old.call(ui); Talk.draw(ui) })
  wrap(ui, 'closeDialogue', old => function () { old.call(ui); Talk.clear(); if (!Talk.replies) Talk.moods = null })
})
```

**Contract.** A on Elder Maren: the box shows her portrait (`pt-elder-maren-calm`), "Elder Maren" on the first row and her sentence in rows
beside the face; the old box and its text are hidden; the box ends at y 140; when the dialogue closes the box is gone. A narration page
has no picture.

**Acceptance test.** `node plans/ck96a-talk-box/tests/chunk-369.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/talkbox.js`.
