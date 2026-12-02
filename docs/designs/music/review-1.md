# Music: review 1

A review of docs/designs/music/DESIGN.md (the working copy of 2 Dec, with its uncommitted edits) against the code on the branch
`music`. Line numbers are as of this review. DESIGN = docs/designs/music/DESIGN.md.

## A. Words that only make sense inside the conversation that wrote the draft

1. **"see question 3" points to a section that no longer exists.** The uncommitted edit replaced "Questions for the author" (which
   had a numbered question 3 about fights) with "Answers taken from the picks", which has no numbers.
   Evidence: DESIGN:11; `git diff docs/designs/music/DESIGN.md` (the removed lines "## Questions for the author ... 3. Fights").
   Fix: write "see Answers taken from the picks, Fights" or just say "(no fight tune yet)".

2. **"The cellar: quieter, or none" is left over from the first draft and contradicts the table.** The table gives the cellar a
   tune (Dowland). The old draft had the cellar as "none (the rats and the dark)".
   Evidence: DESIGN:10 vs DESIGN:27; the removed "Kettle cellar | none" row in the diff.
   Fix: "The cellar: a slow lute song (Dowland)".

3. **"The storm night (Scene 4)" uses the wrong scene number.** In the Prologue script the storm is Scene 5 and the night is
   Scene 6 (the scripts are `p5-storm` and `p6-night`). Scene 4 is the chest.
   Evidence: DESIGN:36; story/PROLOGUE-SCRIPT.md:132 (Scene 4. The chest), :151 (Scene 5), :177 (Scene 6); story/sheets/P.json:1313,
   :1360.
   Fix: name the scripts (`p5-storm`, `p6-night`) and the span (`storm-night`), not a scene number.

4. **"the Prologue's five tunes about 10 MB" is from the first draft.** The table now has nine tunes (eight places and the cover).
   Evidence: DESIGN:53 vs DESIGN:22-32.
   Fix: about 9 x 2-3 MB, so 18-25 MB. Measure it once the files are converted (finding 25).

5. **References a reader cannot follow:** "item 4 of the Prologue polish" (no list in the repo has this item; `grep -rn "Prologue
   polish"` finds nothing outside the record), "after the handheld test" (which test, and has it happened?), "As recommended"
   (recommended where? The answer was given on the picks page, and the recommendation lived in the removed first-draft text).
   Evidence: DESIGN:3-4, :16; docs/design-records/music.md:10.
   Fix: name where the polish list lives, or drop it. Write the recommendation that was accepted in a line, e.g. "the first option
   on the picks page for every place".

6. **"record engine-v2, finding 39" is not a file path.** The finding is in docs/designs/engine-v2/review-1.md:204 and was resolved
   in docs/designs/engine-v2/resolution-1.md:50 ("Cut: the `music` command ...").
   Fix: give the path. The engine-v2 design also still lists "CK-38 | music and sound, Game Boy style: not decided"
   (docs/designs/engine-v2/DESIGN.md:159). Say that this design closes CK-38.

7. **"the tune files we cut": the cutting is never described.** The first draft said the Shards of Luddu tunes are "seamless loops,
   WAV", with variants (No Drums, Soft Intro, no solo). The new draft drops this. It does not say which variant is used, whether
   every tune loops, or what "cut" means (trimmed? looped? an intro removed?). Kevin MacLeod's pieces, the Dowland render and
   professorlamp's piece are not stated to be loops at all.
   Evidence: DESIGN:35; board/designs/music/index.html:63 ("seamless loops, WAV"), :98-103 (the variants).
   Fix: add a column for the source file and variant, and one for "loops seamlessly: yes/no (cut at m:ss)". Say that every tune
   plays with `loop: true`, or what happens when a tune ends.

8. **Orwyn's house: the title and musician do not match the picks page.** The picks page offered "Classical Medieval Guitar"
   (OpenGameArt node/18466, CC-BY 3.0, no musician named). The design says "Classical/Medieval Song" by professorlamp.
   Evidence: DESIGN:30; board/designs/music/index.html:89 (`guitar: 'https://opengameart.org/node/18466'`), :111.
   Fix: check node/18466 and write its exact title, author and URL in the table. A credit with the wrong title does not satisfy
   CC-BY.

9. **The CC-BY-SA licence of four of the nine tunes rests on a page comment.** The only evidence for Shards of Luddu is a comment
   by its author on itch.io, and the game file has no copy of it.
   Evidence: DESIGN:34-35.
   Fix: save the comment's URL, date and text (or a screenshot) beside CREDITS.md, so the licence can still be shown if the page
   changes.

## B. Claims about the code that are wrong, half-true or missing

10. **"Nothing calls `audio.ready`" is true for the game, but one test calls it.** The only caller is
    engine/test/review/r40-audio-missing.mjs:22-24. Its header (lines 1-4) says "none of those files exists yet", which is stale:
    all five files are in cinderking/assets/sfx/ (8-60 KB each). So the files exist and are never loaded. r40 passes because a
    missing or unloaded file is silent.
    Evidence: engine/audio.js:57-99 (`ready`); `grep -rn "ready(" engine` (main.js never calls `engine.audio.ready`);
    engine/main.js:176-182 (the `sound`/`loop` handlers call `sound()`/`loop()`, which return at once when the file is not
    cached: audio.js:21, :42).
    Fix: say "nothing in the game calls it (only review r40)". Update r40's header, and make r40 check that the sounds are cached
    after the boot or map load that the fix adds.

11. **"sounds and loops do the same" (load on first use) would keep the one-shot sounds silent.** `sound()` returns when the file
    is not cached (audio.js:21), so loading on the first call means the first call is silent. In the Prologue, thunder plays once
    (P.json:1327) and the bell plays three times inside one 7-second vista (cinderking/data/vistas.json:20-30). Thunder would never
    be heard. The bell's first toll would be lost, and maybe all three, if decoding takes longer than the 900 ms between tolls.
    Loops work only because `ready`'s `onComplete` starts the waiting loop (audio.js:84-88). Nothing like that exists for sounds.
    Fix: load the sounds and loops (160 KB in all) at boot, through `ready` in main.js after `createAudio` (main.js:279), or on
    map enter for the ids the map's scripts name. Keep load-on-first-use only for music.

12. **The map property `music` would be dropped by the map reader.** `parseMap` reads every map property into `props` but returns
    only `id` and `name`. Any other property is thrown away. The export writes only `id`, `name` and `made`.
    Evidence: engine/core/tiled.js:15-22 and its return shape (:8); tools/maps/export_tmj.py:258.
    Fix: name both changes in the design. `parseMap` returns `music` (undefined / id / `'none'`). export_tmj.py copies
    `places.music` into `properties`, and the places-file part of its docstring (:24-33) says so.

13. **Re-exporting the eight maps needs run folders that are not in this worktree.** export_tmj.py takes a run folder. Each map's
    `made` property names one (e.g. art/machine/out/brindlemere/p01-painted). None of them is in the `music` worktree; all are in
    the main checkout, untracked. Re-exporting also copies the map PNGs again (export_tmj.py:265-268), and Brindlemere's run was
    changed on 2 Dec (commit 39242f0, walk marks).
    Fix: say how the property gets in. Either re-export from the main checkout's runs, then check that the PNGs and the walk grid
    did not change. Or add the property by a one-off edit of the eight .tmj files, with export_tmj.py changed for next time.

14. **A new script command needs four places changed, and the design names none of them.**
    (a) core/schema.json `commands` (`sound` and `loop` are at :23-24). The engine's loader runs the schema check in `'error'`
    mode (core/schema-check.js:16), so a pack with an unknown `music` verb will not load at all.
    (b) main.js `buildHandlers` (next to `sound`/`loop`, main.js:176-182).
    (c) The story compiler: emit_engine.py checks every verb against the schema file (:2529). It checks `sound`/`loop` ids
    against audio.json (:2592-2595, from sources.py:45-46 and emit_engine.py:2933). `music` needs the same id check, accepting
    `null` and the word `map`.
    (d) data-check.mjs:262-263. It only *notes* (does not fail) a sound id missing from audio.json, and its regex `[a-z-]+` would
    miss tune ids with digits.
    Fix: list (a)-(d) under the engine pieces. Answer whether `map` is a reserved word or could collide with a tune id named
    `map`. Better: use a separate form, e.g. `{music: null, back: true}` or `{music: "map"}` reserved in the schema note.

15. **audio.js's own documentation is out of date, and the design copies "as sounds and loops already are".** The JSDoc types
    `screen` as `{load, cache, sound}`, but the code uses `screen.scene` (audio.js:5, :11). The header says "part 1 of 2", and
    there is no part 2. The return type omits `ready` (:7 vs :104).
    Fix: when `music` is added, fix the JSDoc and the header. Nothing calls `audio.volume` (no caller under engine/), so global
    volume is always 1. Say whether `musicVolume` is absolute or multiplied by `_volume`.

16. **A fight does not touch audio, so "a fight leaves it playing" is a test of nothing.** systems/battle.js and systems/defeat.js
    have no `audio` reference. Defeat sends Rowan home through `walk.enter` (defeat.js:59), so the map's tune changes there.
    Fix: drop the battle test, or keep it as a guard. Add a test that a lost fight ends with Rowan's-house music.

## C. What the design forgets

17. **Phaser's loader runs one batch at a time, and audio.js does not use the screen's queue.** gfx/screen.js puts every picture
    load through a queue, for exactly this reason (screen.js:81-104). audio.js's `ready` calls `scene.load.audio` /
    `scene.load.start()` directly and waits on `once('complete')` (audio.js:91-97). A file added while a batch is running joins that
    batch, and every `once('complete')` waiting on it fires only when the whole batch ends. Preloading a 2-3 MB tune at the title
    (DESIGN:54) or on map enter would make the next map's pictures (`map.load`, the people's sheets) wait for the tune. That is the
    opposite of "the first step into Brindlemere does not wait". In the other order, a tune load can resolve on a picture batch's
    `complete`.
    Fix: add `screen.loadAudio(key, url)` on the same queue (or a second queue that never shares a batch with pictures). Have
    `ready` and `music` use it. Never let a map enter wait on a tune.

18. **The storm night is not one script, so "its script stops the music and gives it back to the map after" cannot work.** The
    storm is `p5-storm`, an `enter` trigger on brindlemere from brass-kettle (P.json:1199-1211). It runs in the village while the
    village tune plays, then ends with `travel: rowan-house#door` (P.json:1356). That travel enters Rowan's house, which would
    start Rowan's-house tune. The storm night is then *free play* in the house (span `storm-night` until `morning`, P.json:1194-1196;
    PROLOGUE-SCRIPT.md:157-170: hearth, bookshelf, bed) with no script running. `p6-night` runs only from the bed. Inside it, rain
    plays only while Rowan is asleep: `loop: rain` at P.json:1365, `loop: null` at :1385, before he sits up.
    Fix: give the map's tune a condition, copying the pack's `lights`. The overlay of each map is already chosen by `map` + `when`
    in `walk.refresh` (walk.js:95-105, core/story.js:250-259; staging lights for `storm-night` on brindlemere and rowan-house).
    Something like `music: [{map: 'rowan-house', when: ['storm-night', 'not:morning'], tune: 'none'}]`, falling back to the map
    property. Then the storm, the night and a Continue during the storm all come out right without a script holding the music.

19. **A map entered during a script overrides the script's tune.** `travel` calls `walk.enter` (main.js:161-169), and so does every
    door. If `enter` applies the map's tune, a scene that said `music: null` or `music: <id>` loses it at its next `travel`.
    Nothing in the design says which wins. `enter` also queues `enter` triggers and drains them only when no script is running
    (walk.js:216-223), so the tune would change before a trigger's script on that map can stop it. The storm (finding 18) is such
    a trigger: the village tune fades in, then the storm starts over it.
    Fix: state the rule. Either (a) a script's tune holds until `music: map` or the script ends, and `enter` leaves the tune alone
    while the runner holds one; or (b) the conditional map tune of finding 18, worked out after the triggers have run.

20. **The morning tune is not "the village tune".** The morning starts in Rowan's house (P.json:1430-1445: `rowan-house#bedside`,
    `loop: birdsong`), so `music: map` gives Rowan's-house tune, not Brindlemere's.
    Evidence: DESIGN:12.
    Fix: say which is meant. If the village tune should play in the house that morning, it needs the conditional rule of finding 18.

21. **Birdsong is never stopped, so with sound fixed it plays everywhere for the rest of the game.** `loop: birdsong` (P.json:1442)
    has no `loop: null` after it. Nobody has noticed because loops are never loaded (finding 10). Once they are, birdsong plays over
    every tune: the tavern, the cellar, the chapel. A save and Continue drops it, because the loop is not saved, so the two cases
    sound different.
    Fix: decide where birdsong belongs, e.g. Brindlemere in the morning, through the same `map` + `when` table as the music. Or stop
    it in the first script after the morning. Add a test that no loop survives into the cellar.

22. **Rain and music together.** The design gives music its own volume. It does not say what happens to a loop when the tune
    changes (`audio.music` and `audio.loop` are independent), or whether the rain loop ducks the music. During `p6-night` the plan
    is "rain only", which needs a `music: null` before the `loop: rain` at P.json:1365 *and* the Rowan's-house tune to stay off
    afterwards (finding 18).
    Fix: say that music and loops are independent channels, and that each scene that wants silence says so. List the edits to
    P.json (the sheet, then compiled) that the design implies.

23. **Save and Continue.** Continue enters the saved map (main.js:415), so the map's tune plays. That is right only while the tune
    is a function of map + state. A script's override (`music: <id>`) is not in the save. A save during the storm night is
    possible (free play, Start menu), and gives Rowan's-house tune instead of rain-only silence.
    Fix: with finding 18's conditional tune, Continue is right with no save change. Otherwise put the script tune in `state` and
    bump SAVE_VERSION (core/store.js).

24. **New game: the village tune starts under the Prologue's cover.** `newGame` enters the start map *before* the start script
    opens the cover and the chronicle, behind a black sheet (main.js:356-364). If `enter` plays the map's tune, Town Streets starts
    under the cover page and cuts off the title tune at once.
    Fix: say what plays over the cover and chronicle (the title tune carrying on, or silence). Have `newGame` hold the map's tune
    until the walking mode is pushed (main.js:385), or let the cover's script set it.

25. **Memory on the handheld: Web Audio decodes each tune to raw samples.** Phaser's WebAudio sound manager keeps a decoded
    `AudioBuffer` per cached key. A 3-minute stereo 44.1 kHz tune is about 3 x 60 x 44,100 x 2 x 4 bytes, roughly 63 MB as float32.
    Nine tunes cached together come to about 500 MB. The RG40XXV has 973 MB, and the game uses about 80 MB today (memory note
    rg40xxv-device). The file size (2 MB) is not what counts. Decoding a 3-minute Vorbis file on the handheld's ARM cores also
    takes time: measure it.
    Fix: keep at most two tunes decoded (the playing one and the one fading in). Remove the old one when its fade ends
    (`scene.sound.removeByKey` + `scene.cache.audio.remove`), and reload it next time. Alternatively, stream music through an
    HTML5 `<audio>` element. That needs a decision, because audio.js says "No browser globals", and Phaser's
    `audio.disableWebAudio` is global. Consider mono and 64 kbps: the speaker is mono.

26. **The autoplay lock, and "the title's first key starts it (on the handheld too)".**
    (a) Phaser 3.90 (engine/vendor/phaser.min.js, `VERSION:"3.90.0"`) already resumes the AudioContext on the first
    `keydown`/`mousedown`/`touchstart` on `document.body`. No title code is needed for a keyboard. But the title's first key usually
    *is* the pick (New game or Continue: title.js:116-130, :165-167). The player would hear the cover tune for a moment, or not at
    all, before the map's tune takes over.
    (b) On the handheld the game reads the pad through `navigator.getGamepads` (engine/input.js; memory note rg40xxv-device:
    gptokeyb sends only Select+Start). Gamepad input does not fire `keydown`, and in Chromium it does not count as a user gesture.
    If Powerboat's browser enforces an autoplay policy, nothing would ever unlock audio on the handheld. No sound has ever played
    on the device (finding 10), so neither the lock nor Ogg Vorbis decoding in Powerboat has been tried there.
    Fix: before building, run the five existing sfx on the handheld with a two-line `ready` call. If audio is locked there, unlock
    from the input's pad poll (resume the context on the first pad press), or with a "Press A" line on the title. Decide whether the
    cover tune should be heard before the first key (it cannot be in a desktop browser). If Vorbis fails in Powerboat, give Phaser
    `[ogg, m4a]` URLs.

27. **A tune still loading when the player moves on.** Loading on first use (DESIGN:53-54) means `music('a')` can be followed by
    `music('b')` before `a` has loaded. When `a`'s load completes, it must not start, and must not fade `b` out. The loop code
    handles the same case only by checking `_loopId` in `onComplete` (audio.js:84). A failed load must be silence plus one log line,
    as for sounds (audio.js:66-74; D36 quoted in r40:2).
    Fix: say this in "Play it", and add it to the engine review tests (enter A, then B at once: only B plays).

28. **The fade and the screen's fade.** A door fades the screen out and in at 300 ms each (config.js:16 `FADE_MS`; walk.js:183-185,
    :226-228). The design says "about a second" for the tune.
    Fix: say whether the old tune fades out over the screen fade-out and the new one starts at the fade-in, so a door does not
    leave the old tune playing over the new room. Copy Pokémon's timing: the old tune is mostly gone by the time the new room
    shows. Two tunes overlap only during the fade (finding 25).

29. **The title's tune needs the start map's tune too, and Continue needs another.** "the title loads the village tune while it
    shows" (DESIGN:54) assumes New game. For the engine to stay game-neutral, it would read the music of `game.start.at`'s map. On
    Continue the saved map's tune is needed instead (`state.at`). Loading either while the title's own tune is still loading puts
    two tunes in one loader batch (finding 17).
    Fix: preload nothing at the title. Load the next map's tune during the enter fade, with the queue of finding 17, and accept a
    late start of up to a second.

30. **The test stand-ins have no `engine.audio`.** The walk reviews build small stand-in engines: r17-walk-feel.mjs:26 has
    `fx: {fade, overlay, isBlack}`, r41-counter-talk.mjs:46, and r21. The title review uses plans/v2-pages-b/tests/engine.mjs
    (r28-sheet-title-menu.mjs:8). None has `audio`. If `walk.enter` or `openTitle` calls `engine.audio.music(...)`
    unconditionally, they all throw.
    Fix: guard with `if (engine.audio && engine.audio.music)`, as emote.js:25 does for sounds. Or add a no-op audio to the shared
    stand-ins, and list which test files change. The real-game reviews run Chromium with `--mute-audio`
    (tests/lib/driver.mjs:69) and no `--autoplay-policy`, so a test must check the engine's current tune id (e.g. a
    `music.current()` accessor or the hook), not whether sound is heard.

31. **The in-game credits have a 38-column limit, and the page throws on a longer row.** `openCredits` throws on any row longer
    than `layouts.credits.cols` (38) (title.js:15-20; cinderking/data/layouts.json `credits`). A CC-BY credit needs title, author,
    source and licence. Kevin MacLeod's standard line is "Title, Kevin MacLeod (incompetech.com), CC BY 4.0" (the picks page,
    index.html:64). That is more than one row, so nine tunes come to about 30 more rows of `texts.credits`.
    Fix: write the rows in the design. Make data-check check `texts.credits` as well as CREDITS.md, because the in-game credits are
    what a player sees. Give CREDITS.md a fixed format that data-check can parse (one `## <file>` section per tune, with Title,
    Author, Source URL, Licence, Changes). CC-BY-SA and CC-BY both ask for changes to be indicated.

32. **CREDITS.md and the converted files ship inside the game.** build.mjs copies the whole of the game's assets/ into the ship
    (engine/build.mjs:92), so assets/music/CREDITS.md and every tune go to the handheld. That is fine, and arguably needed for
    CC-BY-SA, but it should be stated. Keep the source WAVs out of assets/, or they ship too.
    Fix: say where the source files (WAV, MP3) are kept, e.g. art/music-src/, and that only the converted ogg files are in
    assets/music/.

33. **data-check does not check that audio files exist.** It checks pictures (data-check.mjs:173-191, :420-427), but for audio only
    notes a pack id missing from audio.json (:262-263). It never checks that a sound or loop *file* exists. The design's
    "every file exists" is new work, and it should cover sounds and loops as well as music.
    Fix: add one audio section to data-check covering sounds, loops and music. Also check: every map's `music` property, read
    from the .tmj (not the pack), is a tune id or `none`; and `audio.json` `title` is a tune id.

34. **audio.json is a versioned file.** It carries `"audio": 1`, and the loader and data-check check that key (core/content.js:26;
    data-check.mjs:38). The design adds `music`, `title` and `musicVolume` without saying whether the version changes, or whether
    an older game folder without `music` still loads (the sample game in engine/test/sample-game).
    Fix: say "`music`, `title` and `musicVolume` are optional; a game without them is silent; version stays 1". Add them to the
    schema note if the schema file describes audio.json.

35. **What "the Prologue play-through runs unchanged" relies on.** The play-through drives New game from the title by pressing
    Space (engine/test/review/_game.mjs:20-27). If a press-to-unlock screen or a wait-for-tune is added (findings 26, 29), every
    real-game review changes.
    Fix: state that music never holds input or a script: `audio.music` returns at once, as `sound`/`loop` do (audio.js:17-45).
    r40's guard ("a missing sound file never holds a script") should cover `music` too.
