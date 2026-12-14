// systems/gains.js — the gain pop-ups (step 908; approved 30 Nov): when Rowan gains HP, XP, gold or a thing, the number shows next to him
// for a moment (XP on his right, HP on his left at the same height, gold under the XP; a thing's icon over him) and specks of the
// effect's colour rise around his body (green for healing, gold for experience, many white-gold ones for magic). No box, no key: play
// goes on. Everything follows him (the camera moves) and is gone after its time. Words and places are data: layouts.gains, texts.gains.

import { colour } from '../core/colour.js';
/** Replace {k} placeholders in s with String(v). */
function fill(s, v) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
}

/**
 * createGains(engine) -> {show(list), update(), clear(), count()}
 * show(list, opts): list of {kind: 'hp' | 'xp' | 'gold', n} | {kind: 'item', id} | {kind: 'magic'}; an n of 0 or less shows nothing.
 * opts (addendum D, the arena's win; each may be left out): at {x, y}, the screen spot to show them at instead of Rowan's place on
 * the map, kept while what it showed is up; layer, the layer to draw them on (else layouts.gains.layer); stack false: not lifted
 * over what still shows.
 * update(): every frame (main.js): moves what is shown with Rowan and takes away what has had its time.
 */
export function createGains(engine) {
  const L = engine.content.layouts.gains;
  const T = engine.content.texts.gains;
  const TILE = engine.config.TILE;
  const ink = (h) => colour(h);
  let pops = [];     // {kind, handle, img?, t0, dx, dy, right, from}
  let specks = [];   // {handle, t0, life, ox, oy}
  let pin = null;    // addendum D: {x, y, layer}: show()'s own spot and layer, while what it showed is up
  const layer = () => (pin ? pin.layer : L.layer);

  /** The hero's cell's top middle on the screen, or null when he is not on a map (step 920: the hero by the cast's id). */
  function anchor() {
    if (pin) return { x: pin.x, y: pin.y };
    const p = engine.actors && engine.actors.where(engine.content.cast.hero.id);
    if (!p) return null;
    return engine.map.toScreen(p.x * TILE + TILE / 2, p.y * TILE);
  }

  // where a speck goes is a look: it draws from the looks dice (main.js, step 955), never from the world's dice
  function rnd() {
    return engine.looks && typeof engine.looks.next === 'function' ? engine.looks.next() : Math.random();
  }

  function addSpecks(look, at) {
    const S = L.specks;
    const [ax0, ay0, aw, ah] = S.area;
    for (let i = 0; i < look.n; i++) {
      const ox = ax0 + Math.floor(rnd() * aw), oy = ay0 + Math.floor(rnd() * ah);
      const handle = engine.draw.rect(layer(), at.x + ox, at.y + oy, 1, 1, ink(look.ink), 1);
      // staggered: each speck starts a little later than the one before (up to half the specks' life)
      specks.push({handle, t0: engine.clock.now() + Math.floor(i * S.life / (2 * Math.max(1, look.n))), life: S.life, ox, oy});
      handle.show(false);
    }
  }

  function addNumber(kind, n, at, lift) {
    const P = L[kind];
    const text = fill(T[kind], {n});
    const dy = P.dy - lift;
    const handle = engine.text.write(layer(), at.x + P.dx, at.y + dy, text, {ink: ink(P.ink), right: !!P.right});
    const pop = {kind, handle, img: null, t0: engine.clock.now(), dx: P.dx, dy, right: !!P.right};
    if (kind === 'gold' && P.icon) {
      pop.textDx = P.dx + P.icon_w + P.gap;
      handle.move(at.x + pop.textDx, at.y + P.dy);
      loadIcon(P.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(layer(), key, at.x + P.dx, at.y + dy - 1); place(pop, anchor()); } });
    }
    pops.push(pop);
  }

  async function loadIcon(icon) {
    const colon = icon.indexOf(':');
    if (colon < 0) return null;
    const url = 'assets/' + icon.slice(0, colon) + '/' + icon.slice(colon + 1) + '.png';
    try { await engine.screen.loadImage(icon, url); return icon; } catch (e) { return null; }
  }

  function addItem(id, at, lift) {
    const item = engine.content.items[id];
    if (!item || typeof item.icon !== 'string') return;
    const P = L.item;
    const dy = P.dy - lift;
    const pop = {kind: 'item', handle: null, img: null, t0: engine.clock.now(), dx: P.dx, dy, right: false};
    pops.push(pop);
    loadIcon(item.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(layer(), key, at.x + P.dx, at.y + dy); place(pop, anchor()); } });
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

  function show(list, opts) {
    const o = opts || {};
    pin = o.at ? { x: o.at.x, y: o.at.y, layer: o.layer || L.layer } : null;
    const at = anchor();
    if (!at || !Array.isArray(list)) return;
    // step 912: what still shows from an earlier gain lifts this one, per column, so nothing is drawn on top of it: the left (HP)
    // by L.stack a row; the right (XP, gold) by L.stack for each of its rows; the things over him by L.item.stack an icon
    const live = (kinds) => (o.stack === false ? 0 : pops.filter((p) => kinds.includes(p.kind)).length);
    const lift = {hp: live(['hp']) * L.stack, xp: live(['xp', 'gold']) * L.stack, gold: live(['xp', 'gold']) * L.stack,
      item: live(['item']) * L.item.stack};
    for (const g of list) {
      if (!g) continue;
      if (g.kind === 'hp' || g.kind === 'xp' || g.kind === 'gold') {
        if (!(g.n > 0)) continue;
        addNumber(g.kind, g.n, at, lift[g.kind]);
        if (g.kind === 'hp') addSpecks(L.specks.hp, at);
        if (g.kind === 'xp') addSpecks(L.specks.xp, at);
      } else if (g.kind === 'item') {
        addItem(g.id, at, lift.item);
      } else if (g.kind === 'magic') {
        for (const look of L.specks.magic) addSpecks(look, at);
      }
    }
  }

  function update() {
    if (!pops.length && !specks.length) return;   // nothing showing: nothing to do (engine audit F9)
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
    if (pin && pops.length === 0 && specks.length === 0) pin = null;
  }

  function clear() {
    for (const p of pops) { if (p.handle) p.handle.destroy(); if (p.img) p.img.destroy(); }
    for (const s of specks) s.handle.destroy();
    pops = []; specks = [];
  }

  return {show, update, clear, count: () => pops.length + specks.length};
}
