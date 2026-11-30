# Engine v2, card CH (the chronicle): the real red ribbon, the dark panel over the map, paragraphs, "(A) Continue..." (steps 781-783)

The author, 27 Nov: "Cover & chronicle is sent back to get the real red ribbon" (his screenshot of the old chronicle,
`assets/chronicle-style-lost.png`). The design is approved in the old game (board card CK-84, "Chapter title cards": the cover, then
the chronicle: a dark see-through panel over the map, a small red ribbon with a notch and the chapter's name, a thin rule down the
left, the sentences as paragraphs, two or three a page, and "(A) Continue..."; the picture `assets/ck84-green-cover-and-page.png`,
right half, the old 256x192 screen at 2x). The cover itself is right in engine v2 and is not changed. Numbers: the old
`js/prologue.js` x1.25 for the 320x240 screen; one font size now, so the chapter's name is 8 px (it was 12).

Step 781 is data (each cover's `heading`, `texts.cover.continue`, `layouts.cover.chronicle`). Step 782 changes what A does on the
cover in `pages/reader.js` (D30): the black goes, the chronicle pages are packed from the sentences and drawn in the approved style.
Step 783 changes `newGame` in `main.js` (D37) so the start place is entered before the start script: the chronicle then lies over
Brindlemere, as in the picture (the map fades in for a moment before the cover, as the old game showed its cover over the village).

Step 781 is tested in Node; 782 in Node with stand-ins and in headless Chromium on the real game (`test/review/_game.mjs`) while
Rowan walks, compared with the approved picture at eleven points (ribbon, notch, rule, veil, prompt) and checked that the map shows
through; 783 in the real game from its title with real keys.
