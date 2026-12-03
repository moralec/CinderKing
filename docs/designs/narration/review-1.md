# Narration and voices: review 1 (of draft 1, 3 Dec)

Read against the music branch's code at commit 44d0744. Paths are relative to the worktree root, except the memory files, which are
in `~/.claude/projects/-home-moralec-Work-CinderKing/memory/`. Each finding gives the finding, the evidence and a suggested fix.
"Conversation-only" marks an assumption that makes sense only to someone who was in the session that wrote the draft.

## A. The tale and the narrator

1. **The narrator cannot tell Old Hollis's tale: it is Hollis's own first-person telling, and it is wrong on purpose.** The draft
   has "the narrator telling the tale over them" and lists the tale among the narrator's texts. But the tale is spoken by Hollis
   ("My grandmother's grandmother saw him go past this very pond", "I say he's up there still"). TALES.md says Hollis gets the
   champion wrong on purpose, and the careful player is meant to catch it against piece 3. If the game's narrator reads it, the
   wrong facts become the narrator's own, and the clue is gone.
   Evidence: DESIGN.md:21-23, :49; story/sheets/P.json:102-115; story/TALES.md:20, :122-124.
   Fix: Hollis tells the tale over the pictures in his own voice (the greeting's voice, generated at length). Or the narrator
   frames it in the third person ("Old Hollis told it this way...") and Hollis's quoted lines keep his voice. Decide before the
   sampler, because it changes which voices are needed.

2. **Cutting the tale "to about a minute" goes against two rules, and the draft names neither.** The tale is about 300 words, so
   about two minutes spoken. It is in the game "word for word" from TALES.md. It also carries the plot's clues: the name Hollis
   gets wrong, the three pieces of the blade, the Cindergate. Halving it means rewriting canon. That needs the author's words in
   story/drafts, and the compiler's quote coverage has to agree.
   Evidence: DESIGN.md:22, :51-52; story/sheets/P.json:1733 ("story/TALES.md piece 5, word for word"); story/PROLOGUE-SCRIPT.md:39;
   story/TALES.md:122-124; tools/story/quote.py:1-10.
   Fix: say that the cut is a rewrite. List the beats that must stay (the wrong name, Winter's Tooth breaking in three, the
   Cindergate, "The rest I might have improved"). Have the author approve the cut text, then edit TALES.md and the sheet.

3. **"Today's 14 pages" and "sitting on his bench starts it" don't match the code (conversation-only).** The sheet's note says
   12 tale pages. The 14 in the array include two closing lines, and the last one differs by story state ("Orwyn's been
   hollering..." in one talk, "Orwyn's things? ..." in the lost-things one). The tale is in three talks: the first telling, "Tell
   me the story again?", and the lost-things variant. Nothing starts on sitting. Hollis has no sitting picture, and the tale opens
   from the reply "Sit down" after his greeting.
   Evidence: DESIGN.md:22-23; story/sheets/P.json:98-120, :143-147, :314-337, :1722, :1732-1733.
   Fix: state that the scene replaces the `pages` of the three replies ("Sit down", "Tell me the story again?" and the
   lost-things "Sit down"). The closing lines that depend on state stay as text pages after the scene. A bench trigger is not
   part of this design.

4. **The scene loses "the tale counts as heard only when its last page is turned".** Today `hollis-tale` is set only when the
   last page is turned. B on any page leaves without setting it (`skip`). Orwyn's "[Hollis told me about the dragon]" and the
   later talks depend on that flag. `vista.play` resolves the same way whether it was skipped or watched to the end, and returns
   nothing. A reply's `do` runs either way.
   Evidence: story/sheets/P.json:100, :117-119, :1733; story/PROLOGUE-SCRIPT.md:72-73; engine/systems/vista.js:15, :32-34, :43-50;
   engine/systems/converse.js:79-90.
   Fix: `play` resolves with whether the last shot was reached. The `vista` command (engine/main.js:185) then supports a `then` or a
   flag that is set only on a full watch, the scene's counterpart of reply `skip`. Add a review test for both paths.

5. **The narrated scene shows no words, so with the voice Off, or for a player who cannot hear, the tale is gone.** The vista
   was approved as "no words". The draft keeps text everywhere else (point 2: "The text shows as it does now"), but for the
   scene it says only that the narrator tells it. The settings answer offers "Off". The review tests run a muted browser.
   Evidence: cinderking/data/vistas.json:2 ("no words"); engine/systems/vista.js:1-4; DESIGN.md:18-23, :53.
   Fix: each shot shows its line as text, in the talk box's dark game look or a strip at the bottom, as the chronicle does. The
   voice reads it. A shot's text needs layout data (layouts.json) and a fit check, as the chronicle has (engine/test/data-check.mjs:440-442).

## B. The vista extended to several shots

6. **A shot's length can't be a fixed number when a voice line drives it.** The vista runs on `len`, `pan`, `fade_in` and
   `fade_out` in ms, with sounds at fixed times. A narrated shot's length is the length of its voice file, which is known only
   after tools/voice has run and changes whenever a line is regenerated. The draft's "time" per shot doesn't say which of the
   two wins.
   Evidence: engine/systems/vista.js:29-42; cinderking/data/vistas.json:16-19; DESIGN.md:41.
   Fix: a shot lasts its voice plus a tail (or its `len` when it has no voice). tools/voice writes each file's duration into a
   manifest that data-check reads. The engine also reads `duration` from the decoded buffer. Without a decoded voice (voice Off,
   a missing file), it falls back to a reading time worked out from the words.

7. **The draft doesn't say which key does what in a scene of several shots.** Today the vista skips with A and ignores B. The
   cover turns pages with A and ignores B. The draft says "B leaves it at any moment" and "B or the next page cuts it". The
   controls rule is "A always selects, B always back". The research note says pressing A to skip a line also stops its voice.
   Evidence: engine/systems/vista.js:24; engine/pages/reader.js:488-505; DESIGN.md:23, :39; memory a-select-b-back.md;
   docs/research/music-and-narration.md:39.
   Fix: write it as a table. In a scene, A goes to the next shot and cuts the voice, and B leaves the scene, which then counts as
   not heard (finding 4). On a cover page, A turns the page and cuts the voice, and B does nothing (or closes, which would be a
   new rule). Each one needs a review test.

8. **The scene gets whatever overlay the map has at that moment.** The storm-crypt vista works because the storm script sets
   `overlay: storm-vista` just before it. Hollis's talk runs whenever his talk's conditions hold, so the village's current
   overlay would lie over the dragon pictures.
   Evidence: engine/systems/vista.js:2-3; story/sheets/P.json:1378-1382, :1464-1480.
   Fix: give each vista an `overlay` (none by default) that the vista sets and then restores. Or write `overlay: null` in the
   reply's `do` before the vista and restore it after.

9. **The data shape and the engine piece are not written down.** "A list of shots, each a picture, pan, time, narrator line"
   leaves several questions open. Does `storm-crypt` change to a one-shot list, or does the old shape still load? Are the
   pictures loaded one by one with `await loadImage` (a visible pause between shots) or all at the start? Where do the shot
   lines live: in vistas.json, which is game data the story compiler never reads, or in the story sheet with the rest of the
   tale's words? Who changes data-check's `vistas` check?
   Evidence: engine/systems/vista.js:16-21, :44-46; engine/test/data-check.mjs:39; cinderking/data/vistas.json; DESIGN.md:34, :41.
   Fix: in draft 2, give `shots: [...]` as an optional key, with the old one-picture form still valid. Load every shot's picture
   before the fade-in and free them at the end. Keep the lines in the story (staging) so the repeats and quote checks see them,
   compiled into the pack, with vistas.json holding the pictures and timings only.

## C. Greetings

10. **The draft calls a greeting a "sound" and also puts it on a "one voice at a time" channel without saying which.**
    `cast.json greeting: <sound id>` points to a sound in audio.json. But `audio.sound()` lets sounds overlap and doesn't duck,
    while `audio.voice()` is meant to be the single, ducking channel. The research note says don't duck for short blips.
    Evidence: DESIGN.md:38-39; engine/audio.js:4, :55-62; docs/research/music-and-narration.md:89.
    Fix: greetings go through `voice()`, so a greeting can't overlap a narrator line or another greeting, and they get no duck or
    a light one (2-3 dB). Name the table they live in (audio.json gains `voices: {id: file}`), separate from `sounds`, so the
    boot-time `ready` doesn't load the narration too (finding 15).

11. **"Every time" means every A press on a person with plain lines.** For a talk with `turn: true` (one page per press), and for
    a person's `lines` (Hollis's hint once the tale is heard), each A is a new talk. Five presses would play five identical
    greetings. The draft's own sources argue against it: Bastion's "No repeats in the game", and Darkest Dungeon's quips that
    "get a bit tired quickly".
    Evidence: engine/systems/converse.js:42-48; story/sheets/P.json:338-347; docs/research/music-and-narration.md:28, :31;
    DESIGN.md:11, :15-17.
    Fix: no greeting again from the same person within N seconds (or within one visit to the map). Write it in draft 2 as the
    author's "every time we interact" taken as "every talk", not every page.

12. **"Heard, not written, so the no-repeat rule still holds" is a loophole, not an answer.** The rule's reason is immersion: "a
    repeated line breaks immersion". It is enforced by the compiler's `repeats()`, which sees only text pages. A greeting
    heard on every talk is exactly the repetition the rule exists to stop. The author asked for it knowingly, so it can stay,
    but the record should say that this is a deliberate exception the author made, not that the rule "still holds". The
    greeting's words also exist nowhere as text, so nothing checks that two people's greetings differ, or that a greeting isn't
    also one of that person's written pages.
    Evidence: DESIGN.md:16-17; memory no-repeated-lines.md; tools/story/emit_engine.py:1170-1197.
    Fix: write each greeting's words in the story (story/drafts, a `greeting:` per person in the sheet's cast). The compiler then
    checks them against every page (`repeats()` with greetings included) and the build step has text to speak (finding 17).
    Record the exception in the author's own words.

13. **The research note recommended beeps for villagers, and the draft cites it for the opposite.** The draft says "a short
    spoken line or sound as a talk opens is Fire Emblem's and Animal Crossing's pattern". The note says Animal Crossing's
    Animalese is unintelligible syllables, recommends "Text + per-character beep" for villagers precisely to avoid TTS
    uncanniness, and warns that players call synthetic voices "robotic". The author chose spoken greetings anyway, but the draft
    should show it knew it was going against its own research.
    Evidence: DESIGN.md:10, :38; docs/research/music-and-narration.md:15, :56-59, :72.
    Fix: say plainly that the author chose spoken "Hello there" over the note's beeps (3 Dec), and fix "Animal Crossing's
    per-character voice" to "Animal Crossing's per-character sound". Keep beeps as the fallback if the sampler's voices sound
    robotic.

14. **The draft doesn't say where in converse.js the greeting plays, or which talks get one.** `talkTo` has three ways a talk
    can open (plain lines, greet + do, replies). The one shared point is just after `first('person', who)`, before step 3. A
    person with no true talk returns early (silence, or a greeting?). Talks opened by an approach go through the same `talkTo`
    (walk.js:174), so they get the greeting after the "!" and the walk up, but the draft doesn't mention approaches. Lines a
    script says through `runner` (`say` with `who`, the storm night's cutscenes) don't pass through `talkTo`, so they get no
    greeting. There is also a name clash: talks already have a text field called `greet` (the opening pages).
    Evidence: engine/systems/converse.js:30-57; engine/systems/walk.js:164-175, :332; engine/main.js:90-91;
    docs/designs/npc-approach/DESIGN.md:13; story/sheets/P.json:90.
    Fix: one line in draft 2. The greeting plays in `talkTo` after `talkFor` finds a talk (so also on an approach) and never in a
    script's `say`. Call the cast field `hello` or `voice` (not `greeting`) so it isn't confused with a talk's `greet` pages.
    Add review tests for A and for an approach, reading the voice id (finding 22).

## D. The audio engine and the music rules

15. **If narration files go under `sounds`, they would all be loaded and decoded at boot.** main.js runs `ready` over every
    sound and loop. That was approved because sounds are small, about 160 KB. Web Audio keeps decoded audio as raw float
    samples: mono at 48 kHz is about 11.5 MB a minute. The cover, the chronicle, the tale and the Chapter 1 cover add up to
    several minutes, kept for the whole game on a 973 MB handheld where the music design already keeps up to two tunes decoded.
    Evidence: engine/main.js:283-285; engine/audio.js:5-12, :137-144; docs/designs/music/DESIGN.md:51, :89; memory rg40xxv-device.md.
    Fix: narration loads like a tune. Load it when its page or shot is near (the next page's file while this one plays), through
    `screen.loadAudio`, and remove it from the cache once played, as `letGo` does. Only the five greetings, a few KB each, load
    at boot. Measure decoded memory on the handheld.

16. **Ducking isn't something the audio code can do today.** Music volume is set in three places: `start()` fades it in to
    `_volume * musicVolume`, `volume()` sets it outright, and `letGo` fades the old tune out. None of them knows about a duck. A
    tune that starts or changes while a voice plays comes in at full volume, and an unduck tween fights a fade already running.
    The draft also doesn't say whether loops (rain, birdsong) and a scene's sounds duck, or how loud the voice is next to the
    music (fixed at 0.6) and the sounds (1.0).
    Evidence: engine/audio.js:49-52, :114-120, :129-135; docs/designs/music/DESIGN.md:136; docs/research/music-and-narration.md:47-50, :86-88.
    Fix: add one `_duck` factor (1, or about 0.3 while a voice plays) that every music and loop volume is multiplied by, and one
    tween owner. Normalize voice files to one loudness at build time. Duck loops too (Unity's course does), and keep it ducked
    across a cover's pages rather than pumping between them (finding 18). Test it on the handheld's mono speaker first, as the
    note says.

17. **A late voice can start over the wrong page.** `loadAudio` takes time to decode. If A turns the page before the voice
    has loaded, the old voice must never start. `music()` handles exactly this with `_musicAsk`, and the voice channel needs the
    same. Without Web Audio, `loadAudio` goes through Phaser's loader queue, and a voice would then hold up the next picture: the
    cover picture, or a shot.
    Evidence: engine/audio.js:33, :108, :114-126; engine/gfx/screen.js:123-134.
    Fix: copy the ask-number pattern into `voice()`. A `voice(null)` or a newer `voice(id)` cancels a pending load. On the
    no-Web-Audio fallback, have no voice at all rather than queue it with the pictures.

18. **The draft's "a page's `voice:`" doesn't match how chronicle pages are made.** covers.json holds a list of sentences.
    `openCover` packs them into pages at runtime from the layout (`cols`, `row`, `gap`, `bottom`), so a "page" is not data and
    changes when the layout does. The cover page itself (label, title, line) also has three texts. B does nothing on a cover.
    The voice has to stop in `close()` and before each `showChroniclePage()`, and the duck has to end in `close()`.
    Evidence: engine/pages/reader.js:398-413, :417, :462-505, :513-520; cinderking/data/covers.json; DESIGN.md:40.
    Fix: one voice file per sentence (and one for the cover's line), played one after another for the sentences on the page. The
    voice starts in `showChroniclePage` and stops on the next A or in `close()`. The duck is held from the first chronicle page
    to `close()`. A cut gets a 50 ms fade rather than a click.

19. **No-one has heard a sound on the handheld yet.** The approved music design says that neither the pad unlocking audio nor
    Vorbis in the handheld's browser has been tried, and that checking it is the build's first step. The commits since don't
    record that check. The voice design builds on it without saying so.
    Evidence: docs/designs/music/DESIGN.md:111-115; git log 8723dde..44d0744.
    Fix: in draft 2, list the music branch's handheld check as a precondition. If Vorbis fails, the voices ship in the same
    fallback format as the tunes.

## E. Making the voices

20. **How spoken files are regenerated and kept in step with the text is missing.** "Text in, ogg out, by voice id" leaves
    several questions open. Covers are hand-written data (cinderking/data/covers.json, not compiled). The tale is compiled from
    the sheet. The greetings have no text at all (finding 12). Pages have no ids, and the same tale page appears in three talks.
    Running TTS again on unchanged text can give a different reading, so remaking everything is wrong. If someone edits a line
    and doesn't rebuild the voice, nothing notices, and the voice reads old words over new text.
    Evidence: DESIGN.md:28, :42; tools/story/sources.py:44; tools/story/compile.py:11; story/sheets/P.json:102-115, :149-162, :318-331.
    Fix: tools/voice reads a manifest (one row per spoken text: voice, text, hash of the normalized text, file, duration) built
    from the compiled pack and covers.json. It remakes only the rows whose hash changed. data-check fails when a voiced text's
    current hash differs from the manifest's ("stale voice"). Name files by the text's hash so the three copies of a tale page
    share one file. Put the generation settings (model, voice, seed) in the manifest so a file can be made again.

21. **The licence comes after the work; the art pipeline set the opposite order.** The draft picks the model "when the sampler
    is built". On 30 Nov the author dropped the local image models after a licence check: one was research-only, the other's
    full licence was gated. His words were "not worth it". The game's content is CC BY 4.0, and the voice files ship in it.
    Several well-known open TTS models have weights or voices under non-commercial or per-voice dataset licences. A voice cloned
    from a reference recording also needs that speaker's consent. Spoken files need the same credits as the tunes. "On the PC"
    doesn't say which machine (conversation-only), or whether it uses the shared GPU service the art decision stopped depending
    on.
    Evidence: DESIGN.md:28-32; memory art-pipeline.md; docs/designs/music/DESIGN.md:101-109; docs/research/music-and-narration.md:31.
    Fix: before the sampler, list candidate models with each model's and each voice's licence, read from its card. Allow only
    ones that permit commercial use and redistribution of the output, and no cloning of real people. Add an
    assets/voice/CREDITS.md (model, voice, licence, URL, date read) and a Voices part in `texts.credits`. Say which machine runs
    it and that it runs on CPU or needs no lease.

22. **There is no plan for file sizes.** Ship size is fine: speech in mono Vorbis at about 32-48 kbps is about 0.25-0.35 MB a
    minute. But the draft gives no format, rate or loudness target, and no budget for decoded memory (finding 15).
    Evidence: DESIGN.md:28; docs/designs/music/DESIGN.md:103-104.
    Fix: add a Files section like music's: assets/voice/<hash>.ogg, mono, about 40 kbps, at the context's sample rate,
    loudness-normalized. Measure the totals once made.

## F. Settings, tests, scope

23. **The draft has no tests.** The music design wrote its tests for a muted headless browser, reading what the engine plays
    rather than listening. The voice needs the same. Two risks are new. First, with a shot's length taken from its voice, an
    audio context still suspended (no gesture in headless Chromium, which runs with `--mute-audio` and no autoplay flag) could
    stop 'complete' from ever firing, so the scene would never end. Second, a page that reports itself busy while a voice plays
    would slow every test that waits for idle.
    Evidence: engine/test/review/r54-music-real.mjs:1-4, :12; /home/moralec/Work/CinderKing/tests/lib/driver.mjs:69;
    engine/hook.js:27-36; docs/designs/music/DESIGN.md:117-128.
    Fix: give `audio.playing()` `voice` and `duck`. Add review tests:
    - a greeting on A and on an approach;
    - none in a script's `say`, and none again within the cooldown;
    - the cover's voice for each page, cut by A, gone and unducked after close;
    - the scene advancing on A, B leaving without the flag, the last shot setting it;
    - a missing voice file never holding a page or a shot (extend r40).
    data-check: every voice file exists, no stale hashes, every person has a greeting. Timers never wait on 'complete' alone:
    every shot also has a time limit as a fallback. Pages are never busy because of a voice.

24. **The "read all text aloud" setting contradicts "nothing speaks live on the handheld".** Voice for all text means either
    generating every line (thousands of files, all remade on every edit) or live TTS on the device, which the draft rules out.
    There is no settings screen in the engine yet, so until there is one, voice can't be turned off.
    Evidence: DESIGN.md:28-29, :53-54; engine/pages (no settings page).
    Fix: offer "Narrator and greetings / Off" only. Leave "read all text" as a later accessibility idea (the note's TLOU2-style
    screen reader) and don't present it as accepted. Until the settings screen exists, a `voice` default in audio.json lets a
    build turn voice off.

25. **Conversation-only wording a later reader can't follow.** "Like the music picks page" (where is it? board/designs/music),
    "card V2VS", "the graveyard" (the author's word for the crypt vista), "All your recommendations accepted" over answers whose
    recommendations are only implied, "a few key stories" (the answer fixes four), and "two or three greetings... taken in turn"
    with no rule for the turn.
    Evidence: DESIGN.md:5, :30, :41, :44-54.
    Fix: give each a path or a sentence. Write out the recommendation under each answer as music's design does ("Recommended:
    ..."). Say that "the graveyard" is the storm-crypt vista in story/sheets/P.json:1378.

26. **The session estimate leaves out the new art and the canon edit.** The second session has to make four or five new Retro
    Diffusion pictures (trials, picks, the author's choice, PROVENANCE: a paid generation with a price shown first) and rewrite the
    tale, which needs the author's approval. The first session also covers the licence check and the handheld check.
    Evidence: DESIGN.md:51-52, :56-59; memory art-pipeline.md, what-is-where.md.
    Fix: split it into sessions: licence and model, then the sampler and the author's picks, then the engine (voice channel,
    duck, greetings, narrated cover) with tests, then the tale's text and pictures (author's picks), then the multi-shot scene.
