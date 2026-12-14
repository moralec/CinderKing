// systems/emote.js — a mark over a person's head for a moment (docs/designs/npc-approach/DESIGN.md, approved 2 Dec): the "!" of someone
// who has seen the hero, before they walk up to him. Copies Pokémon's emote_exclamation_mark (the trainer's "!" in a white bubble over
// the head) and Solarus's custom sprite over an entity. A white bubble with a 1 px edge and the mark in it, centred over the person's
// head; the camera does not move while it shows (the hero stands still), so it is drawn once and taken away after its time.
// Looks are data: layouts.emote {layer, ms, dy, pad, fill, edge, ink, sound}; each one missing takes the default below.
// show(who, mark) -> Promise that resolves when the mark is gone (a person not on the map: resolves at once).

import { colour } from '../core/colour.js';
const DEFAULTS = { layer: 'light', ms: 700, dy: -34, pad: 2, fill: '#ffffff', edge: '#202020', ink: '#c02020', sound: null };

export function createEmote(engine) {
  const L = { ...DEFAULTS, ...((engine.content.layouts || {}).emote || {}) };
  const TILE = engine.config.TILE;
  const hex = (h) => (typeof h === 'number' ? h : colour(h));

  async function show(who, mark = '!') {
    const p = engine.actors.where(who);
    if (!p) return;
    const head = engine.map.toScreen(p.x * TILE + TILE / 2, p.y * TILE + TILE);
    const size = engine.config.FONT ? engine.config.FONT.size : 8;
    const w = engine.text.width(mark) + 2 * L.pad + 2;
    const h = size + 2 * L.pad + 2;
    const x = Math.round(head.x - w / 2), y = Math.round(head.y + L.dy - h);
    const bubble = engine.draw.box(L.layer, x, y, w, h, { fill: hex(L.fill), edge: hex(L.edge) });
    const text = engine.text.write(L.layer, x + L.pad + 1, y + L.pad + 1, mark, { ink: hex(L.ink) });
    if (L.sound && engine.audio) engine.audio.sound(L.sound);
    try {
      await engine.clock.after(L.ms);
    } finally {
      text.destroy();
      bubble.destroy();
    }
  }

  return { show };
}
