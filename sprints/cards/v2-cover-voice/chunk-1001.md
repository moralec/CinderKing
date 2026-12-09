# Step 1001: the chapter covers' narrator

Change `pages/reader.js` and `core/content.js` only. Cards V2DN, V2DB and V2SE are in.

**The test's set-up (not to change):** node only. It builds the reader on the chronicle cards' fakes (plans/v2-chronicle) over
CinderKing's game folder: a fake `audio` records each `voice(ids)`, `music(id)` and `playing()` call; covers.json is changed in a
temp copy for the ContentError parts.

**Why:** the author, 9 Dec (play notes #1): a narrator reads each chapter's opening chronicle, the wise woman's voice with music
and a touch of room ("wise woman", "Music, a touch of room"). On paging: "A stops and skips that narration. The next page then
starts with narration until A is hit again."

**What to do** (the reference diff is the whole answer):
* `pages/reader.js`, `openCover`: `narrate()` plays the shown chronicle page's sentences through `audio.voice(...)` (each id from
  `audio.voiceFor(cover.voice, sentence)`, the missing ones left out; nothing when the cover has no `voice`). It runs when the first
  chronicle page shows and on each A that turns a page (a new `voice` call cuts the one playing). On the first A, when the cover
  has `music`, it keeps `audio.playing().music` and plays the cover's tune; `close()` stops the voice (`audio.voice(null)`) and puts
  the kept tune back.
* `core/content.js`: `_checkCovers`: a cover's `voice`, when given, is a non-empty string; its `music`, when given, a tune of
  audio.json's `music`; otherwise a ContentError naming `covers[i].voice` or `covers[i].music`.

## Reference diff

```diff
--- i/core/content.js
+++ w/core/content.js
@@ -84,6 +84,8 @@
   _checkArenaLayout(got.layouts, f.layouts, got.audio, got.texts);
   // the overlays' flashes (design storm-light): old flashes and strikes, each field when it is there
   _checkOverlays(got.overlays, f.overlays, got.audio);
+  // the chapter covers' narrator (play notes 9 Dec #1): voice a voice name, music a tune of audio.json, each when given
+  _checkCovers(got.covers, f.covers, got.audio);
 
   // 4b. The schema check (step 931): each pack before the merge, so a warning names its pack file
   let warnings = null;
@@ -401,6 +403,18 @@
   }
 }
 
+function _checkCovers(covers, file, audio) {
+  const list = (covers && covers.covers) || [];
+  list.forEach((c, i) => {
+    if (c.voice !== undefined && !(typeof c.voice === 'string' && c.voice.length > 0)) {
+      throw ContentError(`${file}: covers[${i}].voice is ${JSON.stringify(c.voice)}, must be a voice name (a string)`, file, `covers[${i}].voice`);
+    }
+    if (c.music !== undefined && !(typeof c.music === 'string' && audio && audio.music && c.music in audio.music)) {
+      throw ContentError(`${file}: covers[${i}].music is ${JSON.stringify(c.music)}, must be a tune of audio.json music`, file, `covers[${i}].music`);
+    }
+  });
+}
+
 function _checkArena(game, battle, battlePath, backdrops, backdropsPath) {
   const mode = game.battle === undefined ? 'menu' : game.battle;
   if (mode !== 'menu' && mode !== 'arena') {
--- i/pages/reader.js
+++ w/pages/reader.js
@@ -464,6 +464,18 @@
   let pageIndex = 0;
   coverDrawn = true;
 
+  // The narrator (play notes 9 Dec #1; the author: "A stops and skips that narration. The next page then starts with narration
+  // until A is hit again"): with cover.voice, each chronicle page speaks its sentences one after another (one file a sentence,
+  // audio.voiceFor(cover.voice, sentence); a sentence with no file is skipped); A cuts it and the next page speaks its own. With
+  // cover.music, that tune plays from the first chronicle page until the cover closes, then the tune that was playing comes back.
+  const audio = engine.audio || null;
+  let before;                 // the tune playing when the chronicle opened (undefined: cover.music not started)
+  function narrate() {
+    if (!audio || !cover.voice || typeof audio.voice !== 'function') return;
+    const ids = chroniclePages[pageIndex].map((s) => audio.voiceFor(cover.voice, s)).filter(Boolean);
+    audio.voice(ids.length ? ids : null);
+  }
+
   function showChroniclePage() {
     if (chronicleGroup) chronicleGroup.destroy();
     chronicleGroup = group();
@@ -513,11 +525,17 @@
         // First 'a': destroy cover group AND black (the map shows through), show first chronicle page.
         coverGroup.destroy();
         black.destroy();
+        if (audio && cover.music && typeof audio.music === 'function') {
+          before = audio.playing ? (audio.playing().music || null) : null;
+          audio.music(cover.music);
+        }
         showChroniclePage();
+        narrate();
       } else if (pageIndex < chroniclePages.length - 1) {
         // Next chronicle page.
         pageIndex++;
         showChroniclePage();
+        narrate();
       } else {
         // Last chronicle page: close.
         close();
@@ -534,6 +552,8 @@
   });
 
   function close() {
+    if (audio && cover.voice && typeof audio.voice === 'function') audio.voice(null);
+    if (audio && before !== undefined) audio.music(before);
     pageGroup.destroy();
     engine.input.pop(mode);
     if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
```
