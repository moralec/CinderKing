# Step 402: js/hud.js: the top right panel: a pin and the place's name, and under it a coin and the gold

Feature: **screen** (code)

**The change.** The second panel of the HUD, top right, two rows like the first (author, 27 Nov: "move the place name above the gold, so we have two rows, in two corners"): a small pin and the name of the place Rowan is in, and under it a small gold coin and the gold as a number. The panel grows with the longer row.

**Files.** `js/hud.js` only.

**Do.**

1. At the **end** of `js/hud.js`, add exactly this:

```

// the top right panel, two rows: a pin and the place's name, and under it a coin and the gold (step 2 of the HUD)
TopHud.right = function () {
  const g = TopHud.cg;
  TopHud.name.setText(Hud.place()); TopHud.gold.setText(String(Math.floor(G.gold)));
  const w = Math.max(TopHud.name.width, TopHud.gold.width) + 22, x = SCREEN.W - 4 - w;
  g.clear();
  g.fillStyle(0x203020, 0.85).fillRoundedRect(x, 4, w, 34, 3); g.lineStyle(1, 0x587058).strokeRoundedRect(x + 0.5, 4.5, w - 1, 33, 3);
  TopHud.icon(g, 'pin', x + 5, 9); TopHud.icon(g, 'coin', x + 5, 23);
  TopHud.name.setPosition(x + 16, 8); TopHud.gold.setPosition(x + 16, 22);
};
UI_BUILD.push(ui => {
  TopHud.cg = ui.add.graphics().setDepth(5);
  TopHud.name = txt(ui, 0, 8, '', '#f8f8e8').setDepth(5);
  TopHud.gold = txt(ui, 0, 22, '', '#f8e070').setDepth(5);
  let drawn = '';
  ui.events.on('update', () => {
    const on = Hud.on();
    for (const o of [TopHud.cg, TopHud.name, TopHud.gold]) o.setVisible(on);
    const key = Hud.place() + '/' + Math.floor(G.gold);
    if (on && key !== drawn) { drawn = key; TopHud.right(); }
  });
});
```

**Contract.** On the map the top right panel shows `Hud.place()` and, under it, a coin and the gold as a bare number (no "gp"); both follow when they change; the panel hides with the rest of the HUD.

**Acceptance test.** `node plans/ck161b-hud/tests/chunk-402.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/hud.js`.
