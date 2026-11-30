# Step 866: input.js and systems/walk.js, the HUD comes back whenever the walk is on top again

Change `input.js` and `systems/walk.js` only.

The author's playthrough (28 Nov): "HUD is disappearing". Every page hides the HUD and, when it closes, shows it again only if the walk is
the top mode at that moment. A page that closes while another mode is on top (a scripted fight under a talk, for example) leaves it
hidden for good.

1. In `input.js`, `pop(mode)`: after `stack.pop();` add

```js
    const now = stack[stack.length - 1];
    if (now && typeof now.resumed === 'function') now.resumed();
```

2. In `systems/walk.js`, the returned `mode` object becomes

```js
    mode: { name: 'walk', press: press, busy: () => _busy, resumed: () => { if (engine.hud) engine.hud.show(true); } },
```

Nothing else changes.

## Test

`node plans/v2-hud-back/tests/step-866.mjs` (from the build folder; real game in headless Chromium). Exit 0 = pass.
