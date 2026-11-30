
// the map fills the screen (SCREEN.MAP = SCREEN.H): the old status strip is not drawn (step 3 of the HUD)
UI_BUILD.push(ui => {
  ui.events.on('update', () => {
    if (SCREEN.MAP < SCREEN.H) return;
    for (const o of [Hud.zone, Hud.bar, Hud.hint, ui.hpLine, ui.counter]) if (o) o.setVisible(false);
  });
});
