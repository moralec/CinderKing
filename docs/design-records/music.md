---
design: music
status: approved
review: docs/designs/music/review-1.md
opened-on: 2026-12-02
approved-by: operator
approved-on: 2026-12-02
approval-quote: This is approved
needs-design-because: 2. a new data shape something else reads (audio.json `music`/`title`/`musicVolume`, the staging list `sounds`); 1. new third-party assets under their own licences
---

# Music

Tunes by place for the Prologue, on the branch `music`. The draft is docs/designs/music/DESIGN.md (draft 2, after review 1):
tunes come from a sound table (staging `sounds`, shaped like `lights`: map, condition, tune, loop), applied when Rowan can walk;
tunes as data in audio.json (`music`, `title`, `musicVolume`); `audio.music` fades with the screen and does not restart the same
tune; sounds and loops load at boot (they never loaded before); no `music` script command. One tune per place and one for the
cover, picked by the author on the picks page (board/designs/music/index.html).

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | "see question 3" points to a removed section | fixed | rewritten: fights in "What a player hears" and answer 4 |
| 2 | "The cellar: quieter, or none" contradicts the table | fixed | the cellar has its tune |
| 3 | "Scene 4" is the wrong scene for the storm night | fixed | named by scripts p5-storm, p6-night and the span storm-night |
| 4 | "five tunes, 10 MB" is stale | fixed | nine tunes, mono 64 kbps, about 12 MB; measured once converted |
| 5 | references a reader cannot follow (item 4, the test, "As recommended") | fixed | the opening and the tunes section say where each comes from |
| 6 | "record engine-v2, finding 39" is not a path; CK-38 open | fixed | paths given; the design closes CK-38 |
| 7 | cutting and looping never described | fixed | a Loops column; full versions; changes = conversion only |
| 8 | Orwyn's tune title and musician differ from the picks page | fixed | the page (node/18466) says Classical/Medieval Song, professorlamp; the picks page is corrected |
| 9 | CC-BY-SA rests on a page comment | fixed | CREDITS.md keeps the comment's words, URL and date |
| 10 | r40 calls ready; its header is stale | fixed | "nothing in the game"; r40 header corrected and covers tunes |
| 11 | load-on-first-use keeps one-shot sounds silent | fixed | sounds and loops load at boot; only tunes load when needed |
| 12 | the map reader drops a `music` property | fixed | no map property: the sound table replaces it |
| 13 | re-exporting maps needs run folders not in the worktree | fixed | no map change needed (sound table) |
| 14 | a new command needs schema, handler, compiler, data-check | fixed | no `music` command (YAGNI); the compiler reads `sounds` like `lights` |
| 15 | audio.js JSDoc out of date; volume semantics | fixed | JSDoc fixed with the change; musicVolume multiplies the global volume |
| 16 | "a fight leaves it playing" tests nothing | fixed | test dropped; a lost fight giving Rowan's-house tune is tested |
| 17 | audio loads bypass the screen's load queue | fixed | built 3 Dec: screen.loadAudio decodes outside Phaser's loader (the queue plan still made the title's art and talk faces wait about a second behind a tune; found by the reviews r53 and the play-through) |
| 18 | the storm night is not one script | fixed | the sound table: rowan-house during storm-night: no tune, rain |
| 19 | a map entered in a script overrides the script's tune | fixed | applied only when Rowan can walk; no script tune |
| 20 | the morning tune is not the village tune | fixed | the morning: birdsong in the village, each place its own tune |
| 21 | birdsong is never stopped | fixed | birdsong moves to the table (village, morning); the script line goes |
| 22 | rain and music together | fixed | independent channels; the table gives both per place |
| 23 | save and Continue lose a script tune | fixed | the tune is a function of map and state; no save change |
| 24 | New game: the village tune under the cover | fixed | the title tune carries over the cover and chronicle |
| 25 | decoded tunes take ~60 MB each on a 973 MB handheld | fixed | at most two decoded; old removed after its fade; mono |
| 26 | autoplay lock with the pad; Vorbis untried on the handheld | fixed | first build step is the handheld check; the pad unlocks audio; m4a fallback |
| 27 | a tune replaced before it loaded | fixed | never starts; tested |
| 28 | the tune fade and the screen fade | fixed | the old tune fades out with the screen (300 ms) |
| 29 | preloading at the title needs the start or saved map | fixed | no preload; the tune may start up to a second late |
| 30 | test stand-ins have no engine.audio | fixed | every call guarded; tests read the playing id |
| 31 | in-game credits: 38 columns, throws on longer rows | fixed | the rows' shape given; data-check checks texts.credits |
| 32 | CREDITS and tunes ship; source files | fixed | stated; originals not committed |
| 33 | data-check does not check audio files | fixed | one audio section: sounds, loops, tunes, table ids, credits |
| 34 | audio.json is versioned | fixed | new keys optional; version stays 1 |
| 35 | the play-through relies on no input hold | fixed | music never holds a key or a script; stated |
