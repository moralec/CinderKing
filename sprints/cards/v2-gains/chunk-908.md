# Step 908: systems/gains.js, the gain pop-ups

Make the new file `systems/gains.js`. Change nothing else.

**Why:** the author, 30 Nov (approved mock-up): gains show next to Rowan for a moment, not in a text box.

**What to make:** a named export `createGains(engine)` returning `{show(list), update(), clear(), count()}`.
- Read `L = engine.content.layouts.gains` and `T = engine.content.texts.gains` (their shape: `plans/v2-gains/assets/gains.json`).
- Rowan's anchor: his cell's top middle on the screen, `engine.map.toScreen(p.x * TILE + TILE / 2, p.y * TILE)` with
  `p = engine.actors.where('rowan')` and `TILE = engine.config.TILE`; nothing is shown when he is not on a map.
- `show(list)`, each entry:
  - `{kind: 'hp' | 'xp' | 'gold', n}` (only when `n > 0`): `engine.text.write(L.layer, ...)` the text `T[kind]` with `{n}` filled, ink
    `L[kind].ink`, at anchor + `(L[kind].dx, L[kind].dy)`; `hp` is right-aligned (`right: true`: its right edge at that x). `gold`
    draws its icon `L.gold.icon` (an image `assets/<folder>/<name>.png`, loaded with `engine.screen.loadImage(key, url)` like
    pages/itemcard.js) at anchor + `(dx, dy - 1)` and its text `icon_w + gap` further right. `hp` adds the specks `L.specks.hp`,
    `xp` the specks `L.specks.xp`.
  - `{kind: 'item', id}`: the thing's icon (`engine.content.items[id].icon`) at anchor + `(L.item.dx, L.item.dy)`.
  - `{kind: 'magic'}`: every specks look of `L.specks.magic`.
- A specks look `{ink, n}`: n rects of 1 x 1 on `L.layer` at random offsets inside `L.specks.area` `[x, y, w, h]` from the anchor
  (`engine.rng.next()`), each starting a little later than the one before (up to half of `L.specks.life`), rising `L.specks.rise`
  pixels over its life, gone after `L.specks.life` ms.
- A number or icon slides in from the side over `L.slide` ms (`L.slide_px` pixels, from the outside in), holds, rises `L.rise_px`
  over its last 300 ms, and is destroyed after `L.life` ms.
- `update()` (main.js calls it every frame): move everything with Rowan's anchor (the camera moves); destroy what has had its time;
  when Rowan is not on a map, destroy everything.
- `clear()` destroys everything at once; `count()` is the number of pop-ups and specks still alive.

Rules: draw only through `engine.text` and `engine.draw`; time only with `engine.clock.now()` (no setTimeout, setInterval,
requestAnimationFrame); no Phaser, window or document; named exports only.

Test: `node plans/v2-gains/tests/step-908.mjs`

Reference (the whole file):

```js
// systems/gains.js — the gain pop-ups (step 908; approved 30 Nov): when Rowan gains HP, XP, gold or a thing, the number shows next to him
// for a moment (XP on his right, HP on his left at the same height, gold under the XP; a thing's icon over him) and specks of the
// effect's colour rise around his body (green for healing, gold for experience, many white-gold ones for magic). No box, no key: play
// goes on. Everything follows him (the camera moves) and is gone after its time. Words and places are data: layouts.gains, texts.gains.

/** Replace {k} placeholders in s with String(v). */
function fill(s, v) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
}

/**
 * createGains(engine) -> {show(list), update(), clear(), count()}
 * show(list): list of {kind: 'hp' | 'xp' | 'gold', n} | {kind: 'item', id} | {kind: 'magic'}; an n of 0 or less shows nothing.
 * update(): every frame (main.js): moves what is shown with Rowan and takes away what has had its time.
 */
export function createGains(engine) {
  const L = engine.content.layouts.gains;
  const T = engine.content.texts.gains;
  const TILE = engine.config.TILE;
  const ink = (h) => parseInt(String(h).slice(1), 16);
  let pops = [];     // {kind, handle, img?, t0, dx, dy, right, from}
  let specks = [];   // {handle, t0, life, ox, oy}

  /** Rowan's cell's top middle on the screen, or null when he is not on a map. */
  function anchor() {
    const p = engine.actors && engine.actors.where('rowan');
    if (!p) return null;
    return engine.map.toScreen(p.x * TILE + TILE / 2, p.y * TILE);
  }

  function rnd() {
    return engine.rng && typeof engine.rng.next === 'function' ? engine.rng.next() : Math.random();
  }

  function addSpecks(look, at) {
    const S = L.specks;
    const [ax0, ay0, aw, ah] = S.area;
    for (let i = 0; i < look.n; i++) {
      const ox = ax0 + Math.floor(rnd() * aw), oy = ay0 + Math.floor(rnd() * ah);
      const handle = engine.draw.rect(L.layer, at.x + ox, at.y + oy, 1, 1, ink(look.ink), 1);
      // staggered: each speck starts a little later than the one before (up to half the specks' life)
      specks.push({handle, t0: engine.clock.now() + Math.floor(i * S.life / (2 * Math.max(1, look.n))), life: S.life, ox, oy});
      handle.show(false);
    }
  }

  function addNumber(kind, n, at) {
    const P = L[kind];
    const text = fill(T[kind], {n});
    const handle = engine.text.write(L.layer, at.x + P.dx, at.y + P.dy, text, {ink: ink(P.ink), right: !!P.right});
    const pop = {kind, handle, img: null, t0: engine.clock.now(), dx: P.dx, dy: P.dy, right: !!P.right};
    if (kind === 'gold' && P.icon) {
      pop.textDx = P.dx + P.icon_w + P.gap;
      handle.move(at.x + pop.textDx, at.y + P.dy);
      loadIcon(P.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(L.layer, key, at.x + P.dx, at.y + P.dy - 1); place(pop, anchor()); } });
    }
    pops.push(pop);
  }

  async function loadIcon(icon) {
    const colon = icon.indexOf(':');
    if (colon < 0) return null;
    const url = 'assets/' + icon.slice(0, colon) + '/' + icon.slice(colon + 1) + '.png';
    try { await engine.screen.loadImage(icon, url); return icon; } catch (e) { return null; }
  }

  function addItem(id, at) {
    const item = engine.content.items[id];
    if (!item || typeof item.icon !== 'string') return;
    const P = L.item;
    const pop = {kind: 'item', handle: null, img: null, t0: engine.clock.now(), dx: P.dx, dy: P.dy, right: false};
    pops.push(pop);
    loadIcon(item.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(L.layer, key, at.x + P.dx, at.y + P.dy); place(pop, anchor()); } });
  }

  // where a pop stands now: slides in from the side over `slide` ms, holds, rises `rise_px` over its last 300 ms
  function place(pop, at) {
    if (!at) return;
    const age = engine.clock.now() - pop.t0;
    const k = Math.min(1, age / L.slide);
    const sx = Math.round((1 - k) * L.slide_px * (pop.right ? 1 : -1));
    const sy = -Math.round(Math.max(0, Math.min(1, (age - (L.life - 300)) / 300)) * L.rise_px);
    const tx = pop.textDx !== undefined ? pop.textDx : pop.dx;
    if (pop.handle) pop.handle.move(at.x + tx + sx, at.y + pop.dy + sy);
    if (pop.img) pop.img.move(at.x + pop.dx + sx, at.y + pop.dy + sy - (pop.kind === 'gold' ? 1 : 0));
  }

  function show(list) {
    const at = anchor();
    if (!at || !Array.isArray(list)) return;
    for (const g of list) {
      if (!g) continue;
      if (g.kind === 'hp' || g.kind === 'xp' || g.kind === 'gold') {
        if (!(g.n > 0)) continue;
        addNumber(g.kind, g.n, at);
        if (g.kind === 'hp') addSpecks(L.specks.hp, at);
        if (g.kind === 'xp') addSpecks(L.specks.xp, at);
      } else if (g.kind === 'item') {
        addItem(g.id, at);
      } else if (g.kind === 'magic') {
        for (const look of L.specks.magic) addSpecks(look, at);
      }
    }
  }

  function update() {
    const now = engine.clock.now();
    const at = anchor();
    pops = pops.filter((p) => {
      if (now - p.t0 >= L.life || !at) { if (p.handle) p.handle.destroy(); if (p.img) p.img.destroy(); return false; }
      place(p, at);
      return true;
    });
    specks = specks.filter((s) => {
      const age = now - s.t0;
      if (age >= s.life || !at) { s.handle.destroy(); return false; }
      if (age < 0) { s.handle.show(false); return true; }
      s.handle.show(true);
      s.handle.move(at.x + s.ox, at.y + s.oy - Math.round(age / s.life * L.specks.rise));
      return true;
    });
  }

  function clear() {
    for (const p of pops) { if (p.handle) p.handle.destroy(); if (p.img) p.img.destroy(); }
    for (const s of specks) s.handle.destroy();
    pops = []; specks = [];
  }

  return {show, update, clear, count: () => pops.length + specks.length};
}
```
