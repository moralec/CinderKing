# Step 270: the time played

Feature: **save** (a new file, about 15 lines)

**The change** (card CK-81: the Save page shows the time played; step 271 draws it). The game does not count the time played yet.
From this step `G.played` holds the seconds played: it starts at 0, counts while the game runs (not while the title is up), is kept in
the save as `played` (whole seconds) and comes back with Continue. Nothing new is drawn.

**Files.** `js/playtime.js` (new), `index.html` (its tag just before the tag of `js/title.js`).

**Do.** `js/playtime.js`, exactly this shape:

```
G.played = G.played || 0;
UI_BUILD.push(ui => {
  ui.events.on('update', (time, delta) => {
    if (Title.on || !G.scene) return;
    G.played += Math.min(delta, 250) / 1000;     // a long pause (a hidden tab) counts at most a quarter second a frame
  });
});
wrap(Save, 'save', old => () => {
  const ok = old();
  const s = SaveVersion.raw();
  if (ok && s) { s.played = Math.floor(G.played); localStorage.setItem('brindlemere', JSON.stringify(s)); }
  return ok;
});
```

**Contract.** On the title `G.played` stays 0. In play it grows by about 2 in 2 s. `G.played = 2530.6`, then a save: the save holds
`played: 2530` and still its `version`. A reload and Continue: `G.played` is about 2530. The status bar and the Start menu as before.

**Traps.**
1. `Title` is defined in js/title.js, after this file: read `Title.on` only inside the `update` handler (it runs after every script
   has loaded), never at the top of the file.
2. Read the save back with `SaveVersion.raw()` and write it whole: the save's `version` (saveversion.js) must stay.
3. Nothing to do for Continue: `Save.load()` already copies every field of the save into `G`.

**Acceptance test.** `node plans/ck81-save-page/tests/chunk-270.mjs` (about 3 min): the clock on the title and in play, the save, Continue;
then the suite's `ui.title.continue`, `ui.status.values` (must pass), `ui.menu.pages`, `ui.title.new`, `ui.title.nostatus` and the core.
