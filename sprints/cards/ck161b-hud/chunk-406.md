# Step 406: js/outfit.js: Rowan in battle is drawn from his own sheet, facing the foe

Feature: **screen** (code)

**The change.** The author on the battle screen (27 Nov): "in the battles we need his updated character". Rowan is drawn from the sheet he walks with, standing and facing right, at twice the size, in place of the old small placeholder. (A battle pose drawn for this size comes later, card CK-157.)

**Files.** `js/outfit.js` only.

**Do.**

1. In `js/outfit.js`, this:

```
    for (let s of [G.scene && G.scene.player, typeof BattleView !== 'undefined' && BattleView.me]) {
```

   becomes

```
    for (let s of [G.scene && G.scene.player]) {
```

2. In `js/outfit.js`, this:

```
SETUP.push(function outfit()
```

   becomes

```
// card CK-161B: in a battle Rowan is drawn from his own sheet (the one he walks with), facing the foe, twice the size
Outfit.battle = function () {
  const me = typeof BattleView !== 'undefined' && BattleView.me, look = 'rowan-' + Outfit.frame(), id = People.has(look) ? look : 'rowan'
  if (!me || !me.active || !People.has(id)) return
  if (me.texture.key !== People.key(id) || +me.frame.name !== People.stand('right')) me.setTexture(People.key(id), People.stand('right')).setScale(2)
}
SETUP.push(function outfitBattle() { window.game.events.on('poststep', Outfit.battle) })
SETUP.push(function outfit()
```

**Contract.** In a battle `BattleView.me` shows Rowan's own sheet (`People.key(...)`, the frame `People.stand("right")`) at scale 2; on the map he is drawn as before.

**Acceptance test.** `node plans/ck161b-hud/tests/chunk-406.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/outfit.js`.
