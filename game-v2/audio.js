// audio.js (part 1 of 2) — sounds, loops, and volume by id from data/audio.json.
// Only named exports. No imports. No browser globals.

/**
 * @param {{load:{audio:(k,u)=>void,on:(e,f)=>void,off:(e,f)=>void,once:(e,f)=>void,start:()=>void},cache:{audio:{exists:(k:string)=>boolean}},sound:{add:(k,cfg:Object)=>Object}}} screen
 * @param {{sounds:Record<string,string>,loops:Record<string,string>}} audioData
 * @returns {{sound:(id:string)=>void,loop:(id:string|null)=>void,volume:(v:number)=>void}}
 */
export function createAudio(screen, audioData) {

  const scene = screen.scene;
  // Per audio object, not per module: a second createAudio (a test, a restart) must not inherit the volume or the loop of the first.
  let _volume = 1;
  let _loopId = null;
  let _loopSound = null;

  /** Play a sound once. */
  function sound(id) {
    if (!(id in audioData.sounds)) throw new Error('unknown sound: "' + id + '"');
    const key = 'sfx:' + id;
    if (!scene.cache.audio.exists(key)) return; // silence if not loaded
    const s = scene.sound.add(key, { volume: _volume });
    s.once('complete', () => s.destroy());
    s.play();
  }

  /** Start or stop a loop. */
  function loop(id) {
    if (id === null) {
      if (_loopSound) { _loopSound.stop(); _loopSound.destroy(); }
      _loopId = null;
      _loopSound = null;
      return;
    }
    if (!(id in audioData.loops)) throw new Error('unknown loop: "' + id + '"');
    if (_loopId === id) return; // same loop already playing
    // stop any previous loop
    if (_loopSound) { _loopSound.stop(); _loopSound.destroy(); }
    _loopSound = null;
    _loopId = id;
    const key = 'sfx:' + id;
    if (!scene.cache.audio.exists(key)) return; // silent until loaded
    _loopSound = scene.sound.add(key, { loop: true, volume: _volume });
    _loopSound.play();
  }

  /** Set global volume (0–1). */
  function volume(v) {
    if (typeof v !== 'number' || v < 0 || v > 1) throw new Error('bad volume: ' + v);
    _volume = v;
    if (_loopSound) _loopSound.setVolume(v);
  }

  /** Load a set of sound/loop files. Resolves when done; rejects on unknown id. */
  const _loaded = new Set();
  const _failed = new Set();
  function ready(ids) {
    for (const id of ids) {
      if (!(id in audioData.sounds) && !(id in audioData.loops))
        return Promise.reject(new Error('unknown sound: "' + id + '"'));
    }
    const toLoad = [...new Set(ids)].filter((id) => !loaded(id));
    if (toLoad.length === 0) return Promise.resolve();
    return new Promise((resolve) => {
      function offError() { scene.load.off('loaderror', onError); }
      function onError(file) {
        const id = file.key.replace('sfx:', '');
        const path = audioData.sounds[id] || audioData.loops[id];
        // every file that fails is logged once and never asked for again; the listener stays on until 'complete' (taking it off
        // here lost the second missing file of the same load)
        if (!toLoad.includes(id) || _failed.has(id)) return;
        console.log('no sound file: "' + path + '"');
        _failed.add(id);
      }
      function onComplete() {
        offError();
        // Mark each successfully loaded file.
        for (const id of toLoad) {
          if (scene.cache.audio.exists('sfx:' + id))
            _loaded.add(id);
        }
        // After loading: if the loop asked for is not playing and its file is now loaded, start it (once: a loop already
        // playing is not started a second time over itself).
        if (_loopId && !_loopSound && scene.cache.audio.exists('sfx:' + _loopId)) {
          const key = 'sfx:' + _loopId;
          _loopSound = scene.sound.add(key, { loop: true, volume: _volume });
          _loopSound.play();
        }
        resolve();
      }
      scene.load.on('loaderror', onError);
      scene.load.once('complete', onComplete);
      for (const id of toLoad) {
        const path = audioData.sounds[id] || audioData.loops[id];
        scene.load.audio('sfx:' + id, path);
      }
      scene.load.start();
    });
  }
  function loaded(id) {
    return _loaded.has(id) || _failed.has(id);
  }

  return { sound, loop, volume, ready };
}
