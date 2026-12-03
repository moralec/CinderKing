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
// rooms (the old tune fades out with the screen, the new one fades in). At most two tunes are decoded at a time (Web Audio keeps a
// decoded tune as raw samples, about 60 MB for 3 minutes of stereo): the old one is taken out of the cache once its fade has ended.

const FADE_MS = 300;   // as the screen's fade (config.js FADE_MS): the old tune is gone by the time the new room shows

/**
 * @param {{scene:object, loadAudio?:(key:string, url:string|string[])=>Promise<void>}} screen – the screen (gfx/screen.js)
 * @param {{sounds?:Record<string,string>, loops?:Record<string,string>, music?:Record<string,string|string[]>, title?:string,
 *          musicVolume?:number}} audioData – data/audio.json; music, title and musicVolume are optional (a game without them is silent)
 * @returns {{sound:(id:string)=>void, loop:(id:string|null)=>void, music:(id:string|null)=>void, volume:(v:number)=>void,
 *            ready:(ids:string[])=>Promise<void>, playing:()=>{music:string|null, loop:string|null}}}
 */
export function createAudio(screen, audioData) {
  const scene = screen.scene;
  const A = { sounds: {}, loops: {}, music: {}, ...(audioData || {}) };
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

  /** The old tune fades out and leaves the cache (unless it is asked for again meanwhile). */
  function letGo(s, id) {
    fadeTo(s, 0, FADE_MS, () => {
      s.stop();
      s.destroy();
      if (id !== _musicId && scene.cache.audio.exists(tuneKey(id))) {
        if (scene.sound.removeByKey) scene.sound.removeByKey(tuneKey(id));
        scene.cache.audio.remove(tuneKey(id));
        _loaded.delete(id);
      }
    });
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
      fadeTo(s, _volume * musicVolume, FADE_MS);
      _musicSound = s;
    };
    if (scene.cache.audio.exists(key)) { start(); return; }
    if (_failed.has(id)) return;
    fetchOne(id, key, A.music[id]).then(() => {
      if (ask === _musicAsk) start();
      else if (id !== _musicId && scene.cache.audio.exists(key)) { scene.cache.audio.remove(key); _loaded.delete(id); }   // came too late
    });
  }

  /** Set the global volume (0–1); a tune plays at musicVolume of it. */
  function volume(v) {
    if (typeof v !== 'number' || v < 0 || v > 1) throw new Error('bad volume: ' + v);
    _volume = v;
    if (_loopSound) _loopSound.setVolume(v);
    if (_musicSound) _musicSound.setVolume(v * musicVolume);
  }

  /** Load a set of sound/loop files. Resolves when every one has loaded or failed; rejects on an unknown id. */
  function ready(ids) {
    for (const id of ids) {
      if (!(id in A.sounds) && !(id in A.loops)) return Promise.reject(new Error('unknown sound: "' + id + '"'));
    }
    const toLoad = [...new Set(ids)].filter((id) => !_loaded.has(id) && !_failed.has(id));
    return Promise.all(toLoad.map((id) => fetchOne(id, sfxKey(id), A.sounds[id] || A.loops[id]))).then(() => { startLoop(); });
  }

  /** What plays now: the tune and the loop asked for (ids, or null). */
  function playing() {
    return { music: _musicId, loop: _loopId };
  }

  return { sound, loop, music, volume, ready, playing };
}
