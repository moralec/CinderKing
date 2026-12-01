// engine-assets.mjs - the engine's own pictures (config.js fonts; pages/hud.js icons): served and shipped from the engine folder, so a
// game folder need not hold them. A game may replace one by shipping the same path. Read by build.mjs and by the suite's harness.
export const ENGINE_ASSETS = ['assets/fonts', 'assets/ui/pin.png', 'assets/ui/coin.png', 'assets/ui/heart.png', 'assets/ui/star.png'];
