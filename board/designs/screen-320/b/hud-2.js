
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
