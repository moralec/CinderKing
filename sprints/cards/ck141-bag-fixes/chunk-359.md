# Step 359: the Gear page shows the new Rowan

Feature: **items** (code)

**The change.** In `js/gearpage.js` the page builds `const hero = ui.add.sprite(128, 48, 'dun', 88).setScale(3);` (about line 164): the old
dungeon figure, never changed. Rowan's real look is his outfit sheet `ppl-rowan-<n>` (`People.key('rowan-' + Outfit.frame())`), frame 1 =
standing facing down, 48 x 48, drawn at scale 1.

**File.** `js/gearpage.js` only.

**Do.**
1. In the line that sets `GearPage.t = { g: g, ...` (about line 213), add `hero: hero, ` as the first entry.
2. As the first two lines inside `GearPage.draw = function() {` (about line 69), add:

```
  const look = this.t && 'rowan-' + Outfit.frame();
  if (look && People.has(look)) this.t.hero.setTexture(People.key(look), 1).setScale(1);
```

Nothing else changes.

**Contract.** START, the cursor to Gear, A: the page's hero picture is drawn from `ppl-rowan-<Outfit.frame()>`, frame 1, scale 1; when Rowan
puts on armour or a shield, the picture follows the next time the page draws.

**Acceptance test.** `node plans/ck141-bag-fixes/tests/chunk-359.mjs`.
