// hud.mjs - card CK-161B: the share of the HUD's HP bar that is filled (green or red), read from the picture (the bar at x 20-109, y 10-15)
export const hpBar = async (t) => { const g = await t.grab(); let n = 0; for (let x = 20; x < 110; x++) { const [r, gg] = g.at(x, 12); if ((gg > 140 && r < 120) || (r > 170 && gg < 100)) n++; } return n / 90; };
