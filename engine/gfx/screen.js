// gfx/screen.js: the one place the game's canvas is made (page D31).
// A SCREEN.W x SCREEN.H picture shown as large as fits in whole steps only (so every game pixel is the same size on screen),
// with the eight layers of config.LAYERS to draw on. It imports nothing: config is passed in and Phaser is the page's global.

// config.RENDERER names, mapped lazily so a bad name is reported before Phaser is touched.
const RENDERERS = {auto: 'AUTO', canvas: 'CANVAS', webgl: 'WEBGL'};

// The largest whole step (at least 1) at which the picture fits the window, counted in the display's own pixels: on a screen with
// devicePixelRatio 1.25 (a laptop at 125 %) a whole step in CSS pixels would be 2.5 or 3.75 real pixels, and the game's pixels would
// come out in two widths. With a ratio of 1 (the handheld, Powerboat, the tests) this is the same as counting CSS pixels.
function wholeStep(W, H, dpr) {
  return Math.max(1, Math.min(Math.floor(window.innerWidth * dpr / W), Math.floor(window.innerHeight * dpr / H)));
}

export function boot(config, onFrame) {
  return new Promise((resolve, reject) => {
    const {W, H} = config.SCREEN;
    const name = config.RENDERER;
    if (!Object.prototype.hasOwnProperty.call(RENDERERS, name)) {
      reject(new Error(`unknown renderer: "${name}"`));
      return;
    }

    let game = null;
    let scale = 1;

    // The canvas keeps its W x H pixels; only its shown size changes, so drawing code never sees the scale.
    // On a phone (touch.js marks the page with data-touch) the picture is placed for the controls: upright it sits at the top, full
    // width, as an emulator's portrait skin, and leaves the lower part to the controls; held sideways it is centred between them.
    // There config.TOUCH.FILL may let the step be a fraction (the pixels come out in two widths, hard to see at a phone's 3x).
    function fit() {
      if (!game || !game.canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const touch = document.documentElement.hasAttribute('data-touch');
      const upright = touch && window.innerHeight > window.innerWidth;
      const T = config.TOUCH;
      // the box the picture may fill, in real pixels, and its top edge
      const top = upright ? safeTop() * dpr : 0;
      const boxW = window.innerWidth * dpr;
      const boxH = upright ? (window.innerHeight * T.UPRIGHT_SHARE) * dpr - top : window.innerHeight * dpr;
      scale = touch && T.FILL ? Math.max(1, Math.min(boxW / W, boxH / H)) : Math.max(1, Math.min(Math.floor(boxW / W), Math.floor(boxH / H)));
      const style = game.canvas.style;
      style.position = 'absolute';
      // Sizes and the corner are worked out in real pixels, then given in CSS pixels, so every game pixel is `scale` real pixels.
      const w = Math.floor(W * scale), h = Math.floor(H * scale);
      style.width = `${w / dpr}px`;
      style.height = `${h / dpr}px`;
      style.imageRendering = 'pixelated';
      style.left = `${Math.floor((window.innerWidth * dpr - w) / 2) / dpr}px`;
      const y = upright ? top : Math.floor((window.innerHeight * dpr - h) / 2);
      style.top = `${y / dpr}px`;
      // where the picture ends, for the controls below it (touch.js)
      document.documentElement.style.setProperty('--game-bottom', `${(y + h) / dpr}px`);
      // and the room left under it, which caps the controls' size there (engine audit G3)
      document.documentElement.style.setProperty('--game-room', `${Math.max(0, window.innerHeight - (y + h) / dpr)}px`);
    }

    // The notch's height at the top (iPhone upright), read from the probe touch.js adds; 0 without one.
    function safeTop() {
      const probe = document.getElementById('tc-safe-top');
      return probe ? probe.offsetHeight : 0;
    }

    const scene = {
      key: 'screen',
      create() {
        const layers = new Map();
        config.LAYERS.forEach((layerName, i) => {
          const layer = this.add.layer();
          layer.setDepth(i);   // the place in the list is the depth, so a later layer draws in front
          layers.set(layerName, layer);
        });
        fit();
        // Phaser may restyle the canvas when it sees the window change, so fit again after it does.
        game.scale.on('resize', fit);
        window.addEventListener('resize', fit);

        const screen = makeScreen(this, W, H, () => scale, layers);
        loadFont(this, screen, config.FONT).then(() => resolve(screen), reject);
      },
      update(time, delta) {
        onFrame(time, delta);
      },
    };

    game = new Phaser.Game({
      type: Phaser[RENDERERS[name]],
      width: W,
      height: H,
      pixelArt: true,
      roundPixels: true,
      backgroundColor: '#000000',
      parent: document.body,
      scale: {mode: Phaser.Scale.NONE},
      banner: false,
      scene,
    });
  });
}

// The Screen the other gfx/ files draw through.
function makeScreen(scene, W, H, getScale, layers) {
  // Phaser's loader runs one batch at a time. Loads asked for while no batch runs go into one batch together, and those asked for
  // during a batch wait for the next (engine audit F7, 14 Dec: one batch a file, so entering a map on a phone fetched some 15 files
  // in a row). Each promise resolves or rejects for its own file; a file asked for again while it loads shares the first promise.
  let pending = [];           // {key, url, add, exists, what, resolve, reject}
  const inFlight = new Map(); // key -> promise, while queued or loading
  let running = false;

  function load(key, url, add, exists = () => scene.textures.exists(key), what = 'picture') {
    if (exists()) return Promise.resolve();
    if (inFlight.has(key)) return inFlight.get(key);
    const job = new Promise((resolve, reject) => pending.push({key, url, add, exists, what, resolve, reject}));
    inFlight.set(key, job);
    job.catch(() => {}).finally(() => { if (inFlight.get(key) === job) inFlight.delete(key); });
    if (!running) Promise.resolve().then(runBatch);   // after this turn's other asks, so they join the batch
    return job;
  }

  function runBatch() {
    if (running || !pending.length) return;
    running = true;
    const batch = pending;
    pending = [];
    const failed = new Set();
    const onError = (file) => { if (file && file.key) failed.add(file.key); };
    scene.load.on('loaderror', onError);
    scene.load.once('complete', () => {
      scene.load.off('loaderror', onError);
      for (const j of batch) {
        if (failed.has(j.key) || !j.exists()) j.reject(new Error(`could not load ${j.what}: "${j.url}"`));
        else j.resolve();
      }
      running = false;
      if (pending.length) runBatch();
    });
    for (const j of batch) {
      try { j.add(); } catch (e) { failed.add(j.key); }
    }
    scene.load.start();
  }

  return {
    w: W,
    h: H,
    get scale() { return getScale(); },   // a getter, so it is right after a resize
    scene,
    layer(name) {
      const layer = layers.get(name);
      if (!layer) throw new Error(`unknown layer: "${name}"`);
      return layer;
    },
    loadImage(key, url) {
      return load(key, url, () => scene.load.image(key, url));
    },
    // a sound or a tune (docs/designs/music): fetched and decoded straight into Phaser's audio cache, as Phaser's own AudioFile does,
    // but outside its loader, which runs one batch at a time: a 3-minute tune takes about a second to decode, and on the loader's
    // queue every picture asked for meanwhile (the title's art, a face in a talk) waited for it. Without Web Audio (Phaser's HTML5
    // audio), through the loader's queue as before. url may be a list (the first is fetched; the loader picks by format).
    loadAudio(key, url) {
      if (scene.cache.audio.exists(key)) return Promise.resolve();
      const ctx = scene.sound && scene.sound.context;
      if (!ctx || typeof ctx.decodeAudioData !== 'function') {
        return load(key, String(url), () => scene.load.audio(key, url), () => scene.cache.audio.exists(key), 'sound');
      }
      const path = Array.isArray(url) ? url[0] : url;
      return fetch(path)
        .then((res) => { if (!res.ok) throw new Error(`could not load sound: "${path}" (${res.status})`); return res.arrayBuffer(); })
        .then((buf) => ctx.decodeAudioData(buf))
        .then((audio) => { if (!scene.cache.audio.exists(key)) scene.cache.audio.add(key, audio); });
    },
    loadSheet(key, url, fw, fh) {
      return load(key, url, () => scene.load.spritesheet(key, url, {frameWidth: fw, frameHeight: fh}));
    },
    has(key) {
      return scene.textures.exists(key);
    },
    free(key) {
      if (scene.textures.exists(key)) scene.textures.remove(key);
    },
    async getJson(path) {
      const res = await fetch(path);
      if (!res.ok) throw new Error(`could not load JSON: "${path}" (${res.status})`);
      return res.json();
    },
  };
}

// The bitmap font must be ready before anyone writes, so boot waits for it.
async function loadFont(scene, screen, FONT) {
  const [, json] = await Promise.all([screen.loadImage(FONT.key, FONT.image), screen.getJson(FONT.data)]);
  scene.cache.bitmapFont.add(FONT.key, Phaser.GameObjects.RetroFont.Parse(scene, {...json, image: FONT.key}));
}
