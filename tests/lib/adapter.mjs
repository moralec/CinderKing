// adapter.mjs - the ONLY place where the suite touches the game's internals (names that are not on window.__game).
//
// Everything else in tests/ reads the game through window.__game (the hook), through what is drawn (the visible Phaser texts)
// and drives it with real keys. A round that renames one of the names below changes this file and nothing else.
//
// What is used, and why the hook is not enough:
//   G.scene / G.busy / DB.ready   "the game runs and is not in the middle of a step or a scene change". The hook has no such
//                                 field, and in v0.5 reading window.__game hides the title, which the title tests must not do.
//   Defeat.force                  choose which defeat outcome the next lost battle takes, so each can be tested (ui.defeat.home).
//   Prologue.open, Cover.open     "the story's opening (a chapter cover, the prologue) is up": play() reads it through with A before a test starts (the
//                                 prologue is drawn over the map and is not a dialogue: ui.title.new wants no dialogue after START).
//   G.hero (fallback only)        set the hero's HP or ability scores for a set-up. The suite first writes through the live
//                                 object the hook returns (window.__game.party[0]); G.hero is used only if that did not take.
// Nothing here is ever the thing under test: these are set-ups (a hurt hero, a sturdy hero, a fixed hero for the simulation).

/** true in the page once the game has booted and takes input (evaluated before anything else is injected) */
export const BOOTED = `typeof G !== 'undefined' && !!G.scene && !G.busy && typeof DB !== 'undefined' && DB.ready === true`;

/** in-page: window.TA */
export const ADAPTER = `window.TA = {
  idle: () => typeof G !== 'undefined' && !!G.scene && !G.busy,
  intro: () => (typeof Prologue !== 'undefined' && !!Prologue.open) || (typeof Cover !== 'undefined' && !!Cover.open),
  hero: () => window.__game.party[0],
  setHp(n) { const h = window.__game.party[0]; h.hp = n; if (window.__game.party[0].hp !== n && typeof G !== 'undefined') G.hero.hp = n; return window.__game.party[0].hp === n; },
  // which of the defeat outcomes of data/defeat.json the next lost battle takes (null = by the dice again); false if the game has no such switch
  forceDefeat(o) { if (typeof Defeat === 'undefined') return false; Defeat.force = o; return true; },
  // ability scores of a fresh hero; max HP follows the CON modifier, AC and attack are recomputed by the game (grantXp(0) refreshes them)
  setStats(s) { const live = window.__game.party[0], h = live.stats ? live : G.hero, m = v => Math.floor((v - 10) / 2), was = m(h.stats.con);
    Object.assign(h.stats, s); h.maxHp = Math.max(1, h.maxHp + (m(h.stats.con) - was) * h.level); h.hp = h.maxHp;
    window.__game.actions.grantXp(0); return true; },
};`;

// ---- engine v2 (game-v2/, job T-01) ----------------------------------------------------------------------------------------
// A v2 build names NO internal here: everything the suite reads comes through window.__game (hook.js, APPENDIX-A A10). These are
// the same TA functions answered from the hook, so the in-page helpers work on both builds. A set-up the hook does not offer yet
// returns false (the test that needs it then says so); it never reaches inside the engine.

/** true in the page once a v2 game has loaded its content and drawn its first screen (hook part 1: `ready`) */
export const BOOTED_V2 = `!!window.__game && window.__game.ready === true`;

/** in-page: window.TA on a v2 build, from the hook only */
export const ADAPTER_V2 = `window.TA = {
  idle: () => !!window.__game && window.__game.idle === true,
  // a chapter cover or the reader is up (a page mode of its own, pages/reader.js): play() turns its pages with A
  intro: () => !!window.__game && /^page:(cover|reader|intro|book)/.test(String(window.__game.mode || '')),
  hero: () => { const g = window.__game; return (g.party && g.party[0]) || g.hero || null; },
  setHp(n) { const a = window.__game.actions || {}; if (typeof a.setHp === 'function') { a.setHp(n); return true; }
    const h = TA.hero(); if (!h) return false; h.hp = n; const k = TA.hero(); return !!k && k.hp === n; },
  forceDefeat(o) { const a = window.__game.actions || {}; if (typeof a.forceDefeat !== 'function') return false; a.forceDefeat(o); return true; },
  setStats(s) { const a = window.__game.actions || {}; if (typeof a.setStats !== 'function') return false; a.setStats(s); return true; },
};`;
