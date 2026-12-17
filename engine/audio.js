// audio.js — sounds, loops, tunes and volume by id from data/audio.json (docs/designs/music/DESIGN.md, approved 2 Dec).
// Only named exports. No imports. No browser globals.
//
// Three channels, independent of each other: a sound plays once; one loop at a time (rain, birdsong); one tune at a time (music).
// Sounds and loops are small and loaded at boot (`ready` over all of them, from main.js): before 2 Dec nothing called `ready`, so no
// sound was ever heard. A tune is loaded when it is first asked for, through screen.loadAudio, which decodes it outside Phaser's
// loader (a tune never holds up a picture). Nothing here holds the game: every call returns at once; a missing or slow file is silence and one
// log line.
//
// Tunes copy Solarus's sol.audio.play_music (asking for the tune that plays: it carries on, not restarted) and Pokémon's fade between
// rooms (the old tune fades out with the screen, the new one fades in). Web Audio keeps a decoded tune as raw samples (the game's
// tunes are mono and about a minute: some 10 MB each), so few are kept: the one playing, the last KEEP let go, and the battle tune
// (audio.json `battle`), which a fight asks for again and again (engine audit F6, 14 Dec: every fight fetched and decoded it, and
// the place's tune after it, once each; grinding paid that 50-60 times). A tune let go longer ago leaves the cache.
//
// A fourth channel, the voice (docs/designs/narration/DESIGN.md): one spoken file at a time, found by voiceId(voice, text) in
// audio.json's `voices` (tools/voice makes them), loaded when asked like a tune and dropped after it plays (greetings, kept with
// keepVoices, stay). A newer voice() or voice(null) cuts it (a 50 ms fade); one that loads after a newer ask never starts. No Web
// Audio, or audio.json `voice: false`: no voice at all. Only short snippets are spoken (the author, 4 Dec), so the music is not ducked.

const FADE_MS = 300;   // as the screen's fade (config.js FADE_MS): the old tune is gone by the time the new room shows
const CUT_MS = 50;     // a voice cut short fades this fast (no click)

/** FNV-1a 32 of "<voice>|<text, spaces collapsed>", 8 hex digits: the id tools/voice/make.py gives the same text. */
export function voiceId(voice, text) {
  const bytes = new TextEncoder().encode(voice + '|' + String(text).split(/\s+/).filter(Boolean).join(' '));
  let h = 0x811c9dc5;
  for (const b of bytes) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

/**
 * @param {{scene:object, loadAudio?:(key:string, url:string|string[])=>Promise<void>}} screen – the screen (gfx/screen.js)
 * @param {{sounds?:Record<string,string>, loops?:Record<string,string>, music?:Record<string,string|string[]>, title?:string,
 *          musicVolume?:number}} audioData – data/audio.json; music, title and musicVolume are optional (a game without them is silent)
 * @returns {{sound:(id:string)=>void, loop:(id:string|null)=>void, music:(id:string|null)=>void, volume:(v:number)=>void,
 *            ready:(ids:string[])=>Promise<void>, playing:()=>{music:string|null, loop:string|null, voice:string|null},
 *            voiceFor:(voice:string, text:string)=>string|null, voice:(ids:string|string[]|null)=>Promise<boolean>,
 *            keepVoices:(ids:string[])=>Promise<void>}}
 */
export function createAudio(screen, audioData) {
  const scene = screen.scene;
  const A = { sounds: {}, loops: {}, music: {}, voices: {}, ...(audioData || {}) };
  const musicVolume = typeof A.musicVolume === 'number' ? A.musicVolume : 0.6;
  // Per audio object, not per module: a second createAudio (a test, a restart) must not inherit the volume or the loop of the first.
  let _volume = 1;
  let _loopId = null;
  let _loopSound = null;
  let _musicId = null;
  let _musicSound = null;
  let _musicAsk = 0;          // each music() call takes a number; a tune that loads after a newer call never starts
  const _loaded = new Set();  // ids whose files are loaded (or tried)
  const _failed = new Set();  // ids whose files could not load: asked for again, they are silence without a second try or log line
  let _musicFade = { f: 1 };  // the playing tune's own fade-in (0 to 1)
  let _voiceAsk = 0;
  let _voiceId = null;
  let _voiceSound = null;
  const _keep = new Set();    // voice ids kept decoded (the greetings)
  const voiceKey = (id) => 'voice:' + id;
  const setVol = (s, v) => { if (s.setVolume) s.setVolume(v); else s.volume = v; };

  /** The tune and the loop at their volume now: the global volume, and the tune's share and fade-in. */
  function apply() {
    if (_musicSound) setVol(_musicSound, _volume * musicVolume * _musicFade.f);
    if (_loopSound) setVol(_loopSound, _volume);
  }

  const sfxKey = (id) => 'sfx:' + id;
  const tuneKey = (id) => 'music:' + id;

  /** Load one file through the screen's queue; a failure is logged once and remembered. */
  function fetchOne(id, key, path) {
    if (!screen.loadAudio) { _failed.add(id); return Promise.resolve(); }   // a stand-in screen (tests): silence
    return screen.loadAudio(key, path).then(
      () => { _loaded.add(id); },
      () => { if (!_failed.has(id)) console.log('no sound file: "' + path + '"'); _failed.add(id); });
  }

  /** Volume over time; without tweens (a stand-in scene) at once. */
  function fadeTo(s, v, ms, done) {
    if (scene.tweens && ms > 0) scene.tweens.add({ targets: s, volume: v, duration: ms, onComplete: () => done && done() });
    else { s.setVolume ? s.setVolume(v) : (s.volume = v); if (done) done(); }
  }

  /** Play a sound once (silence if its file is not loaded). */
  function sound(id) {
    if (!(id in A.sounds)) throw new Error('unknown sound: "' + id + '"');
    const key = sfxKey(id);
    if (!scene.cache.audio.exists(key)) return;
    const s = scene.sound.add(key, { volume: _volume });
    s.once('complete', () => s.destroy());
    s.play();
  }

  function startLoop() {
    if (!_loopId || _loopSound || !scene.cache.audio.exists(sfxKey(_loopId))) return;
    _loopSound = scene.sound.add(sfxKey(_loopId), { loop: true, volume: _volume });
    _loopSound.play();
  }

  /** Start or stop a loop (null stops it); one at a time. A loop not loaded yet starts when its file is. */
  function loop(id) {
    if (id === null || id === undefined) {
      if (_loopSound) { _loopSound.stop(); _loopSound.destroy(); }
      _loopId = null;
      _loopSound = null;
      return;
    }
    if (!(id in A.loops)) throw new Error('unknown loop: "' + id + '"');
    if (_loopId === id) return; // same loop already playing
    if (_loopSound) { _loopSound.stop(); _loopSound.destroy(); }
    _loopSound = null;
    _loopId = id;
    if (scene.cache.audio.exists(sfxKey(id))) startLoop();
    else if (!_loaded.has(id) && !_failed.has(id)) ready([id]);
  }

  /** The old tune fades out; it stays decoded among the last KEEP let go (keep), the oldest beyond them leaves the cache. */
  function letGo(s, id) {
    fadeTo(s, 0, FADE_MS, () => {
      s.stop();
      s.destroy();
      keep(id);
    });
  }
  const KEEP = 3;
  // the fights' tunes stay decoded: audio.json `battle` and each of `battleBy` (a tune per creature type)
  const fightTune = (t) => t === A.battle || Object.values(A.battleBy || {}).includes(t);
  const _recent = [];         // tunes let go, oldest first, still decoded
  function keep(id) {
    const i = _recent.indexOf(id);
    if (i >= 0) _recent.splice(i, 1);
    if (id !== null && id !== undefined) _recent.push(id);
    while (_recent.filter((t) => t !== _musicId && !fightTune(t)).length > KEEP) {
      const old = _recent.find((t) => t !== _musicId && !fightTune(t));
      _recent.splice(_recent.indexOf(old), 1);
      if (scene.cache.audio.exists(tuneKey(old))) {
        if (scene.sound.removeByKey) scene.sound.removeByKey(tuneKey(old));
        scene.cache.audio.remove(tuneKey(old));
        _loaded.delete(old);
      }
    }
  }

  /**
   * Play a tune (null: none). The tune that plays already carries on. Returns at once; the tune starts when its file is loaded,
   * unless another has been asked for by then.
   */
  function music(id) {
    if (id === undefined) id = null;
    if (id !== null && !(id in A.music)) throw new Error('unknown tune: "' + id + '"');
    if (id === _musicId) return;
    const ask = ++_musicAsk;
    if (_musicSound) letGo(_musicSound, _musicId);
    _musicSound = null;
    _musicId = id;
    if (id === null) return;
    const key = tuneKey(id);
    const start = () => {
      if (ask !== _musicAsk || !scene.cache.audio.exists(key)) return;
      const s = scene.sound.add(key, { loop: true, volume: 0 });
      s.play();
      _musicSound = s;
      const fade = { f: 0 };
      _musicFade = fade;
      if (scene.tweens) scene.tweens.add({ targets: fade, f: 1, duration: FADE_MS, onUpdate: () => { if (_musicFade === fade) apply(); },
        onComplete: () => { if (_musicFade === fade) apply(); } });
      else { fade.f = 1; apply(); }
    };
    if (scene.cache.audio.exists(key)) { start(); return; }
    if (_failed.has(id)) return;
    fetchOne(id, key, A.music[id]).then(() => {
      if (ask === _musicAsk) start();
      else if (id !== _musicId && scene.cache.audio.exists(key)) keep(id);   // came too late: kept like one let go
    });
  }

  /** Set the global volume (0–1); a tune plays at musicVolume of it. */
  function volume(v) {
    if (typeof v !== 'number' || v < 0 || v > 1) throw new Error('bad volume: ' + v);
    _volume = v;
    apply();
  }

  const voiceOn = () => A.voice !== false && !!(scene.sound && scene.sound.context && typeof scene.sound.context.decodeAudioData === 'function') && !!screen.loadAudio;

  /** The id of a spoken text in this voice, or null when there is no file for it (or no voice). */
  function voiceFor(voice, text) {
    if (!voice || !text || !voiceOn()) return null;
    const id = voiceId(voice, text);
    return id in A.voices ? id : null;
  }

  function loadVoice(id) {
    const key = voiceKey(id);
    if (scene.cache.audio.exists(key)) return Promise.resolve(true);
    if (_failed.has('voice:' + id)) return Promise.resolve(false);
    return screen.loadAudio(key, A.voices[id]).then(() => true,
      () => { if (!_failed.has('voice:' + id)) console.log('no voice file: "' + A.voices[id] + '"'); _failed.add('voice:' + id); return false; });
  }

  function dropVoice(id) {
    if (_keep.has(id) || !scene.cache.audio.exists(voiceKey(id))) return;
    if (scene.sound.removeByKey) scene.sound.removeByKey(voiceKey(id));
    scene.cache.audio.remove(voiceKey(id));
  }

  function cutVoice() {
    const s = _voiceSound, id = _voiceId;
    _voiceSound = null;
    _voiceId = null;
    if (!s) return;
    fadeTo(s, 0, CUT_MS, () => { s.stop(); s.destroy(); if (id !== _voiceId) dropVoice(id); });
  }

  /** Load the voices that stay decoded (the greetings: small, heard often). */
  function keepVoices(ids) {
    if (!voiceOn()) return Promise.resolve();
    const known = ids.filter((id) => id in A.voices);
    for (const id of known) _keep.add(id);
    return Promise.all(known.map(loadVoice)).then(() => {});
  }

  /**
   * Speak one file, or several one after another (null: stop). Cuts what is speaking. Resolves true when the last has played
   * through, false when cut or silent. Never waits on the sound's end alone: each file also has a timer of its length.
   */
  async function voice(ids) {
    const ask = ++_voiceAsk;
    cutVoice();
    if (ids === null || ids === undefined || !voiceOn()) return false;
    const list = (Array.isArray(ids) ? ids : [ids]).filter((id) => id && id in A.voices);
    if (!list.length) return false;
    for (const id of list) {
      const ok = await loadVoice(id);
      if (ask !== _voiceAsk) return false;
      if (!ok || !scene.cache.audio.exists(voiceKey(id))) continue;
      const s = scene.sound.add(voiceKey(id), { volume: _volume });
      _voiceSound = s;
      _voiceId = id;
      const ms = (s.duration ? s.duration * 1000 : 3000) + 400;
      await new Promise((resolve) => {
        let done = false;
        const end = () => { if (!done) { done = true; resolve(); } };
        s.once('complete', end);
        s.once('destroy', end);
        setTimeout(end, ms);
        s.play();
      });
      if (ask !== _voiceAsk) return false;
      if (_voiceSound === s) { _voiceSound = null; _voiceId = null; s.stop(); s.destroy(); dropVoice(id); }
    }
    return true;
  }


  /** Load a set of sound/loop files. Resolves when every one has loaded or failed; rejects on an unknown id. */
  function ready(ids) {
    for (const id of ids) {
      if (!(id in A.sounds) && !(id in A.loops)) return Promise.reject(new Error('unknown sound: "' + id + '"'));
    }
    const toLoad = [...new Set(ids)].filter((id) => !_loaded.has(id) && !_failed.has(id));
    return Promise.all(toLoad.map((id) => fetchOne(id, sfxKey(id), A.sounds[id] || A.loops[id]))).then(() => { startLoop(); });
  }

  /** What plays now: the tune and the loop asked for (ids, or null), and the voice speaking. */
  function playing() {
    return { music: _musicId, loop: _loopId, voice: _voiceId };
  }

  return { sound, loop, music, volume, ready, playing, voiceFor, voice, keepVoices };
}
