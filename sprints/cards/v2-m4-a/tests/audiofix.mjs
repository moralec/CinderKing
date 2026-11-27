// audiofix.mjs - a stand-in for the bits of a Phaser scene that audio.js uses (screen.scene.load, .cache.audio, .sound), recording
// every call, so the audio steps can be tested in Node. Files listed in `missing` fail to load (a 'loaderror' for their key).
// Used by the step tests of this card; never by game code.
export function fakeAudioScreen(missing = []) {
  const log = [], loaded = new Set(), queued = [], on = {}, once = {};
  const emit = (ev, ...a) => { for (const f of [...(on[ev] || [])]) f(...a); const o = once[ev] || []; once[ev] = []; for (const f of o) f(...a); };
  const sounds = [];
  const scene = {
    load: {
      audio(key, url) { log.push(`load ${key} ${url}`); queued.push({ key, url }); return scene.load; },
      on(ev, f) { (on[ev] = on[ev] || []).push(f); return scene.load; },
      off(ev, f) { on[ev] = (on[ev] || []).filter((g) => g !== f); return scene.load; },
      once(ev, f) { (once[ev] = once[ev] || []).push(f); return scene.load; },
      start() { log.push('start'); const files = queued.splice(0);
        setTimeout(() => { for (const f of files) { if (missing.includes(f.url)) emit('loaderror', { key: f.key, url: f.url }); else loaded.add(f.key); } emit('complete'); }, 1); return scene.load; } },
    cache: { audio: { exists: (key) => loaded.has(key) } },
    sound: { add(key, cfg) { const s = { key, cfg: { ...(cfg || {}) }, playing: false, destroyed: false, volume: cfg && cfg.volume };
        s.play = () => { s.playing = true; log.push(`play ${key}${s.cfg.loop ? ' loop' : ''} ${s.volume}`); return true; };
        s.stop = () => { s.playing = false; log.push(`stop ${key}`); return s; };
        s.setVolume = (v) => { s.volume = v; log.push(`volume ${key} ${v}`); return s; };
        s.destroy = () => { s.destroyed = true; s.playing = false; };
        s.once = (ev, f) => { s.onceComplete = f; return s; };
        sounds.push(s); log.push(`add ${key}`); return s; } } };
  return { scene, log, loaded, sounds, w: 320, h: 240, preload: (...keys) => keys.forEach((k) => loaded.add(k)) };
}
