// Review 97 (engine audit F6, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): tunes kept between a fight and the map.
// audio.js took the old tune out of the cache when its fade ended, so every fight fetched and decoded the battle tune, then the
// place's tune again (some 10 MB decoded each; grinding pays it 50-60 times). Now the last few tunes stay decoded (at most 4) and the
// battle tune (audio.json `battle`) is never let go. The real game, muted. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r97-tunes-kept');
const g = await openReal();
try {
  const r = await g.ev(`const e = __main.engine, a = e.audio, c = e.screen.scene.cache.audio, battle = e.content.audio.battle;
    const tunes = () => c.getKeys().filter((k) => k.startsWith('music:'));
    const wait = async (id) => { for (let i = 0; i < 200 && !c.exists('music:' + id); i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 600)); };
    let fetched = [];
    const f0 = window.fetch;
    window.fetch = (u, ...x) => { if (/music|audio/.test(String(u)) && /\\.(ogg|mp3|m4a|opus|wav)/.test(String(u))) fetched.push(String(u).split('/').pop()); return f0(u, ...x); };
    const place = a.playing().music;
    await wait(place);
    // a fight and back, twice
    for (let k = 0; k < 2; k++) { a.music(battle); await wait(battle); a.music(place); await wait(place); }
    const afterFights = fetched.slice();
    // three other tunes, then the battle tune again
    const others = Object.keys(e.content.audio.music).filter((t) => t !== place && t !== battle).slice(0, 4);
    for (const t of others) { a.music(t); await wait(t); }
    const held = tunes();
    fetched = []; a.music(battle); await wait(battle);
    const battleAgain = fetched.slice();
    window.fetch = f0;
    return {place, battle, afterFights, held, battleAgain, n: held.length};`);
  T.must(r.afterFights.length <= 1, `two fights and back fetch the battle tune once and the place's never again (${JSON.stringify(r.afterFights)})`);
  T.must(r.n <= 5, `few tunes held at once (${r.n}: ${JSON.stringify(r.held)})`);
  T.must(r.held.includes('music:' + r.battle), `the battle tune stays after four other tunes (${JSON.stringify(r.held)})`);
  T.must(r.battleAgain.length === 0, `and the next fight does not fetch it again (${JSON.stringify(r.battleAgain)})`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
