// stand-in for pages/title.js (card V2PA), used only by this card's browser test of main.js: the title mode; A or START picks
// "new" (or "continue" when engine.standInPick says so). It writes one line so the screen is not empty. Never game code.
export function openTitle(engine) {
  return new Promise((resolve) => {
    const t = engine.text.write('page', 8, 8, 'TITLE (stand-in)', {});
    const mode = { name: 'title', press(a) { if (a !== 'a' && a !== 'start') return; t.destroy(); engine.input.pop(mode); resolve(engine.standInPick || 'new'); } };
    engine.input.push(mode); if (engine.hud) engine.hud.show(false);
  });
}
export async function openCredits() {}
