# Step 368: the portraits load with the game

Feature: **talk** (one file)

**The change.** The game loads every portrait listed in `data/portraits.json` "people" (step 365) as the texture `pt-<id>-<mood>`, and
`Talk.face(npc, mood)` gives that texture, or null when the person has none.

**Files.** `js/talkbox.js` only.

**Provides (exact names).** `Talk.face`.

**Do.** Add this block at the **end** of `js/talkbox.js`:

```
// step 368: the portraits (data/portraits.json "people": assets/portraits/<id>-<mood>.png) are loaded with the game
Object.assign(Talk, {
  // the texture of a person's portrait in a mood, or null when it is not loaded
  face(npc, mood) {
    const k = 'pt-' + npc.id + '-' + (mood || 'calm')
    return uiScene().textures.exists(k) ? k : null
  }
})

wrap(BootScene.prototype, 'preload', old => function () {
  old.call(this)
  this.load.on('filecomplete-json-portraits', (key, type, data) => {
    for (const id of (data && data.people) || []) for (const m of Talk.MOODS) this.load.image('pt-' + id + '-' + m, 'assets/portraits/' + id + '-' + m + '.png')
  })
})
```

**Contract.** After the game starts, the 15 textures `pt-rowan-calm` ... `pt-pella-thrushcombe-worried` exist; `Talk.face(Orwyn, 'happy')`
is `'pt-orwyn-happy'`; `Talk.face(Brother Tobin, 'calm')` is null (no portrait yet).

**Acceptance test.** `node plans/ck96a-talk-box/tests/chunk-368.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/talkbox.js`.
